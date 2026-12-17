// Site chat with the MKAI agent. Loaded on first open. Talks to config.chatEndpoint (a Worker
// that holds the model key); with no endpoint or on error it points to the phone agent instead.
const STORE = "mkai-chat-v1";
const GREETING = "היי, אני הסוכן של MKAI. אני יכול לספר מה סוכן כמוני יעשה לעסק שלכם, לענות על שאלות, ולהסביר איך קובעים שיחת ייעוץ חינם. במה אפשר לעזור?";
const QUICK = ["מה אתה יודע לעשות?", "אתה יכול לקבוע תורים ביומן?", "זה עובד גם בטלפון כשר?", "כמה זה עולה?"];

export function mount(config = {}) {
  const root = document.getElementById("chat");
  if (!root || root.dataset.ready) return root && root._api;
  root.dataset.ready = "1";
  const panel = root.querySelector(".chat__panel");
  const log = root.querySelector(".chat__log");
  const form = root.querySelector(".chat__form");
  const input = root.querySelector(".chat__input");
  const send = root.querySelector(".chat__send");
  const quick = root.querySelector(".chat__quick");
  const fab = root.querySelector(".chat__fab");
  const closeBtn = root.querySelector(".chat__close");
  const line = config.demoLine || "077-222-3836";
  const tel = `tel:${config.demoLineIntl || "+972772223836"}`;
  let history = [];
  let busy = false;
  let lastFocus = null;

  try { history = JSON.parse(sessionStorage.getItem(STORE) || "[]").slice(-16); } catch (_) { history = []; }
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-16))); } catch (_) {} };

  function bubble(role, text) {
    const el = document.createElement("div");
    el.className = `chat__msg chat__msg--${role === "user" ? "me" : "bot"}`;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function fallback() {
    const el = document.createElement("div");
    el.className = "chat__msg chat__msg--bot";
    el.append("הצ'אט לא זמין כרגע. הכי מהיר: חייגו לסוכן הטלפוני שלנו ");
    const a = document.createElement("a");
    a.href = tel;
    const b = document.createElement("bdi");
    b.dir = "ltr";
    b.textContent = line;
    a.appendChild(b);
    el.append(a, ". הוא עונה בכל שעה.");
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  bubble("bot", GREETING);
  history.forEach((m) => bubble(m.role, m.content));
  QUICK.forEach((q) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chat__chip";
    b.textContent = q;
    b.addEventListener("click", () => ask(q));
    quick.appendChild(b);
  });
  if (history.length) quick.hidden = true;

  async function ask(text) {
    text = String(text || "").trim().slice(0, 700);
    if (!text || busy) return;
    if (!quick.hidden && quick.contains(document.activeElement)) input.focus({ preventScroll: true });
    quick.hidden = true;
    history.push({ role: "user", content: text });
    bubble("user", text);
    save();
    if (!config.chatEndpoint) { fallback(); return; }
    busy = true;
    send.disabled = true;
    const typing = bubble("bot", "");
    typing.classList.add("is-typing");
    typing.setAttribute("aria-label", "הסוכן מקליד");
    typing.innerHTML = "<i></i><i></i><i></i>";
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 45000);
      const res = await fetch(config.chatEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const data = await res.json().catch(() => ({}));
      typing.remove();
      if (!res.ok || !data.reply) throw new Error(String(res.status));
      history.push({ role: "assistant", content: data.reply });
      bubble("bot", data.reply);
      save();
    } catch (_) {
      typing.remove();
      history.pop();
      save();
      fallback();
    } finally {
      busy = false;
      send.disabled = false;
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    ask(v);
  });

  function open() {
    lastFocus = document.activeElement;
    root.classList.add("is-open");
    panel.hidden = false;
    fab.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => input.focus({ preventScroll: true }));
  }
  function close() {
    root.classList.remove("is-open");
    panel.hidden = true;
    fab.setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-open")) close(); });
  fab.addEventListener("click", () => (root.classList.contains("is-open") ? close() : open()));

  root._api = { open, close, ask };
  return root._api;
}
