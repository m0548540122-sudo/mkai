// mkai-chat: tiny proxy between the MKAI site chat and NVIDIA's API.
// The API key lives only in the Worker secret NVIDIA_API_KEY; the browser never sees it.
import { SYSTEM_PROMPT } from "./prompt.js";

const API = "https://integrate.api.nvidia.com/v1/chat/completions";
const MAX_TURNS = 16;        // messages kept from the visitor's history
const MAX_CHARS = 700;       // per message
const RATE = { windowMs: 10 * 60 * 1000, max: 40 }; // per IP, best effort per isolate
const hits = new Map();

function cors(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : allowed[0] || "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > RATE.max;
}

function clean(messages) {
  if (!Array.isArray(messages)) return null;
  const out = [];
  for (const m of messages.slice(-MAX_TURNS)) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
    const content = String(m.content || "").slice(0, MAX_CHARS).trim();
    if (content) out.push({ role: m.role, content });
  }
  return out.length && out[out.length - 1].role === "user" ? out : null;
}

function stripThinking(text) {
  return String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/[*#`]/g, "").trim();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") return json({ ok: true }, 200, headers);
    if (request.method !== "POST" || url.pathname !== "/chat") return json({ error: "not_found" }, 404, headers);
    if (headers["Access-Control-Allow-Origin"] !== origin) return json({ error: "origin" }, 403, headers);
    if (!env.NVIDIA_API_KEY) return json({ error: "not_configured" }, 503, headers);

    const ip = request.headers.get("CF-Connecting-IP") || "?";
    if (limited(ip)) return json({ error: "rate" }, 429, headers);

    let body;
    try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400, headers); }
    const messages = clean(body && body.messages);
    if (!messages) return json({ error: "bad_messages" }, 400, headers);

    const payload = {
      model: env.MODEL,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      temperature: 0.5,
      max_tokens: 900,
      reasoning_effort: "low",
      stream: false,
    };
    // Same model only; retry a busy server twice, never switch models.
    for (let attempt = 0; attempt < 3; attempt++) {
      let res;
      try {
        res = await fetch(API, {
          method: "POST",
          headers: { Authorization: `Bearer ${env.NVIDIA_API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
      } catch { res = null; }
      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        const reply = stripThinking(data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content);
        if (reply) return json({ reply }, 200, headers);
        return json({ error: "empty" }, 502, headers);
      }
      const status = res ? res.status : 0;
      if (status && status !== 429 && status < 500) return json({ error: "upstream", status }, 502, headers);
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
    return json({ error: "busy" }, 503, headers);
  },
};
