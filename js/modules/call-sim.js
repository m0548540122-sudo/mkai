// #call — scripted call simulator. Contract: init(section, ctx) -> cleanup
import { CALLS } from "../data/calls.js";

const LABEL = { ai: "MKAI", caller: "לקוח" };
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

// rough spoken length of a call, for the static (reduced) timer
const estimate = (turns) => Math.round(turns.reduce((t, x) => t + 1.6 + x.text.length * 0.07, 0));

export function init(section, ctx = {}) {
  const reduced = !!ctx.reduced;
  const q = (s) => section.querySelector(s);
  const tabs = [...section.querySelectorAll('[role="tab"]')];
  const tablist = q(".call__tabs");
  const ink = q(".call__tab-ink");
  const panel = q(".call__stage");
  const phone = q(".call__phone");
  const log = q(".call__log");
  const nameEl = q(".call__name");
  const stateEl = q(".call__state-text");
  const timerEl = q(".call__timer");
  const clockEl = q(".call__clock");
  const iconUse = q(".call__avatar use");
  const bars = [...section.querySelectorAll(".call__wave i")];
  const replayBtn = q(".call__replay");
  const replayLabel = q(".call__replay-label");
  const voiceBtn = q(".call__voice");
  const voiceLabel = q(".call__voice-label");
  const sumBiz = q(".call__summary-biz");
  const sumTime = q(".call__summary-time");
  const sumDur = q(".call__summary-dur");
  const points = q(".call__points");
  const announce = q(".call__announce");

  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  const hero = () => document.querySelector("#hero");

  let current = 0;
  let run = 0; // playback token: any change bumps it and old loops stop
  let speakMode = false;
  let voice = null;
  let visible = false;
  let started = false;
  let speaker = null; // "ai" | "caller" | null
  let raf = 0;
  let tick = 0;
  let seconds = 0;
  let lastLevelAt = 0;
  const timers = new Set();
  const offs = [];

  const on = (el, ev, fn, opt) => { if (!el) return; el.addEventListener(ev, fn, opt); offs.push(() => el.removeEventListener(ev, fn, opt)); };
  const sleep = (ms, token) => new Promise((res) => {
    const t = setTimeout(() => { timers.delete(t); res(token === run); }, ms);
    timers.add(t);
  });
  const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); clearInterval(tick); };

  section.classList.add("is-ready");

  /* ---------- tabs ---------- */
  function placeInk(animate = true) {
    const t = tabs[current];
    if (!t || !ink) return;
    if (!animate || reduced) ink.style.transition = "none";
    ink.style.inlineSize = `${t.offsetWidth}px`;
    ink.style.transform = `translateX(${t.offsetLeft}px)`;
    if (!animate || reduced) { ink.offsetWidth; ink.style.transition = ""; }
  }
  function select(i, focus) {
    current = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => {
      const sel = k === current;
      t.setAttribute("aria-selected", String(sel));
      t.tabIndex = sel ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", tabs[current].id);
    if (focus) tabs[current].focus();
    placeInk();
    play(current);
  }
  tabs.forEach((t, i) => on(t, "click", () => { if (i !== current || !section.classList.contains("is-live")) select(i, false); }));
  on(tablist, "keydown", (e) => {
    const rtl = getComputedStyle(section).direction === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const prev = rtl ? "ArrowRight" : "ArrowLeft";
    let i = null;
    if (e.key === next) i = current + 1;
    else if (e.key === prev) i = current - 1;
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = tabs.length - 1;
    if (i === null) return;
    e.preventDefault();
    select(i, true);
  });
  const ro = "ResizeObserver" in window ? new ResizeObserver(() => placeInk(false)) : null;
  ro?.observe(tablist);
  placeInk(false);

  /* ---------- rendering ---------- */
  function setHeader(c) {
    nameEl.textContent = c.name;
    clockEl.textContent = c.clock;
    iconUse?.setAttribute("href", `#call-i-${c.icon}`);
    sumBiz.textContent = c.name;
    sumTime.textContent = c.clock;
    points.replaceChildren(...c.summary.map(({ k, v }) => {
      const li = document.createElement("li");
      const a = document.createElement("span"); a.className = "call__k"; a.textContent = k;
      const b = document.createElement("span"); b.className = "call__v"; b.textContent = v;
      li.append(a, b);
      return li;
    }));
  }
  function bubble(turn, animate) {
    const li = document.createElement("li");
    li.className = `call__bubble call__bubble--${turn.who}`;
    if (turn.who === "system") {
      li.textContent = turn.text;
    } else {
      const by = document.createElement("span");
      by.className = "call__by";
      by.textContent = LABEL[turn.who];
      const p = document.createElement("p");
      if (animate) {
        turn.text.split(" ").forEach((w, i, arr) => {
          const s = document.createElement("span");
          s.className = "call__w";
          s.style.setProperty("--i", i);
          s.textContent = w;
          p.append(s, i < arr.length - 1 ? " " : "");
        });
      } else p.textContent = turn.text;
      li.append(by, p);
    }
    if (animate) li.classList.add("is-in");
    return li;
  }
  function fastTag() {
    const s = document.createElement("span");
    s.className = "call__fast";
    s.textContent = "ענה מיד";
    return s;
  }
  function typing(who) {
    const li = document.createElement("li");
    li.className = `call__bubble call__bubble--${who} call__typing`;
    li.setAttribute("aria-hidden", "true");
    li.innerHTML = "<span></span><span></span><span></span>";
    return li;
  }
  function trim() {
    // keep the DOM light: drop bubbles that scrolled far out of the screen
    while (log.children.length > 9) log.firstElementChild.remove();
  }
  function setStatus(kind) {
    section.classList.toggle("is-live", kind === "live");
    section.classList.toggle("is-ended", kind !== "live");
    stateEl.textContent = kind === "live" ? "שיחה פעילה, עונה MKAI" : "השיחה הסתיימה";
  }

  /* ---------- waveform + voice level ---------- */
  function setSpeaker(who) {
    speaker = who;
    phone.dataset.speaker = who || "";
    ensureLoop();
  }
  function frame(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const active = !!speaker;
    const amp = active ? 0.55 + 0.45 * Math.abs(Math.sin(t / 210)) * (0.6 + 0.4 * Math.sin(t / 97)) : 0.12;
    for (let i = 0; i < bars.length; i++) {
      const env = Math.sin((i / (bars.length - 1)) * Math.PI); // taller in the middle
      const n = 0.5 + 0.5 * Math.sin(t / (90 + i * 7) + i * 1.7) * Math.cos(t / 330 + i);
      const v = active
        ? 0.1 + env * amp * (0.3 + 0.7 * n)
        : 0.07 + env * (0.16 + 0.1 * Math.sin(t / 520 + i * 0.6)); // idle: a slow breathing line
      bars[i].style.transform = `scaleY(${v.toFixed(3)})`;
    }
    if (t - lastLevelAt > 66) {
      lastLevelAt = t;
      hero()?.dispatchEvent(new CustomEvent("mkai:voice", { detail: active ? +(amp * 0.9).toFixed(3) : 0 }));
    }
    if (section.classList.contains("is-live") || active) raf = requestAnimationFrame(frame);
    else hero()?.dispatchEvent(new CustomEvent("mkai:voice", { detail: 0 }));
  }
  function ensureLoop() {
    if (reduced || raf || !visible || document.hidden) return;
    raf = requestAnimationFrame(frame);
  }
  function staticWave() {
    bars.forEach((b) => { b.style.transform = ""; });
  }

  /* ---------- speech ---------- */
  function pickVoice() {
    if (!synth) return null;
    const list = synth.getVoices().filter((v) => /^he/i.test(v.lang) || /hebrew|עברית/i.test(v.name));
    return list.find((v) => /il/i.test(v.lang)) || list[0] || null;
  }
  function refreshVoice() {
    voice = pickVoice();
    if (voiceBtn) voiceBtn.hidden = !voice && !CALLS.some((c) => c.audio);
  }
  refreshVoice();
  if (synth) {
    on(synth, "voiceschanged", refreshVoice);
  }
  function speak(turn, token) {
    return new Promise((res) => {
      if (!synth || !voice || token !== run) return res();
      const u = new SpeechSynthesisUtterance(turn.text);
      u.voice = voice;
      u.lang = voice.lang || "he-IL";
      u.rate = turn.who === "ai" ? 1.02 : 1.06;
      u.pitch = turn.who === "ai" ? 0.85 : 1.25;
      let done = false;
      const finish = () => { if (done) return; done = true; res(); };
      u.onend = finish;
      u.onerror = finish;
      const t = setTimeout(finish, 2500 + turn.text.length * 110); // safety net
      timers.add(t);
      synth.speak(u);
    });
  }
  function stopSpeech() {
    if (synth) synth.cancel();
    if (audioEl) { audioEl.pause(); audioEl = null; }
  }

  /* ---------- recorded voice: bubbles follow the real audio ---------- */
  let audioEl = null;
  async function playRecorded(c, token) {
    const el = new Audio(`audio/calls/${c.id}.mp3`);
    el.preload = "auto";
    audioEl = el;
    try { await el.play(); } catch (_) { audioEl = null; return false; }
    const at = (sec) => new Promise((res) => {
      const check = () => {
        if (token !== run || audioEl !== el) return res(false);
        if (el.ended || el.currentTime >= sec) return res(true);
        const t = setTimeout(check, 40);
        timers.add(t);
      };
      check();
    });
    let prevWho = null;
    for (let i = 0; i < c.turns.length; i++) {
      const turn = c.turns[i];
      const [start, end] = c.audio[i] || [0, 0];
      if (turn.who === "caller") {
        const dots = typing("caller");
        log.append(dots);
        trim();
        if (!(await at(start))) { dots.remove(); return token === run; }
        dots.replaceWith(bubble(turn, true));
      } else {
        if (!(await at(start))) return token === run;
        const b = bubble(turn, true);
        if (prevWho === "caller") b.append(fastTag());
        log.append(b);
      }
      trim();
      prevWho = turn.who;
      setSpeaker(turn.who);
      if (!(await at(end))) return token === run;
      setSpeaker(null);
    }
    await new Promise((res) => { if (el.ended) res(); else { el.onended = res; const t = setTimeout(res, 1500); timers.add(t); } });
    audioEl = null;
    return true;
  }

  /* ---------- playback ---------- */
  function renderStatic(c) {
    setHeader(c);
    log.replaceChildren(...c.turns.map((t) => bubble(t, false)));
    timerEl.textContent = fmt(estimate(c.turns));
    sumDur.textContent = fmt(estimate(c.turns));
    section.classList.remove("is-live", "is-sending");
    section.classList.add("is-ended", "is-done");
    stateEl.textContent = "השיחה הסתיימה";
    staticWave();
  }

  async function play(i) {
    const token = ++run;
    clearTimers();
    stopSpeech();
    const c = CALLS[i];
    setSpeaker(null);
    section.classList.remove("is-done", "is-sending");
    replayLabel.textContent = "נגנו שוב";

    if (reduced) {
      renderStatic(c);
      announce.textContent = `שיחה לדוגמה: ${c.name}. הסיכום מוצג ליד הטלפון.`;
      return;
    }

    setHeader(c);
    log.replaceChildren();
    seconds = 0;
    timerEl.textContent = fmt(0);
    setStatus("live");
    tick = setInterval(() => { seconds += 1; timerEl.textContent = fmt(seconds); }, 1000);
    announce.textContent = `מתחילה שיחה לדוגמה: ${c.name}`;
    ensureLoop();

    let prevWho = null;
    if (speakMode && c.audio) {
      const ok = await playRecorded(c, token);
      if (token !== run) return;
      if (!ok) { speakMode = false; syncVoiceBtn(); }
    }
    const recorded = speakMode && c.audio && log.children.length > 0;
    if (!recorded && !(await sleep(250, token))) return;
    for (const turn of (recorded ? [] : c.turns)) {
      if (turn.who === "system") {
        if (!(await sleep(500, token))) return;
        log.append(bubble(turn, true));
        trim();
        continue;
      }
      const len = turn.text.length;
      if (turn.who === "ai") {
        // the agent answers instantly, like a person who already knows the answer
        if (!(await sleep(120, token))) return;
        const b = bubble(turn, true);
        if (prevWho === "caller") b.append(fastTag());
        log.append(b);
        trim();
      } else {
        const dots = typing(turn.who);
        log.append(dots);
        trim();
        setSpeaker("caller");
        if (!(await sleep(450 + Math.min(450, len * 5), token))) return;
        dots.replaceWith(bubble(turn, true));
      }
      prevWho = turn.who;
      setSpeaker(turn.who);
      if (speakMode && voice) {
        await speak(turn, token);
        if (token !== run) return;
        setSpeaker(null);
        if (!(await sleep(260, token))) return;
      } else {
        if (!(await sleep(Math.min(2400, 500 + len * 32), token))) return;
        setSpeaker(null);
        if (!(await sleep(120, token))) return;
      }
    }

    // hang up, write the summary, send it
    clearInterval(tick);
    setSpeaker(null);
    setStatus("ended");
    sumDur.textContent = fmt(seconds);
    if (!(await sleep(150, token))) return;
    section.classList.add("is-sending");
    if (!(await sleep(350, token))) return;
    section.classList.add("is-done");
    announce.textContent = `השיחה הסתיימה. סיכום שיחה נשלח לבעל העסק.`;
    if (speakMode) { speakMode = false; syncVoiceBtn(); }
  }

  function syncVoiceBtn() {
    if (!voiceBtn) return;
    voiceBtn.setAttribute("aria-pressed", String(speakMode));
    voiceLabel.textContent = speakMode ? "עצרו קול" : "השמיעו בקול";
  }

  on(replayBtn, "click", () => { speakMode = false; syncVoiceBtn(); play(current); });
  on(voiceBtn, "click", () => {
    speakMode = !speakMode;
    syncVoiceBtn();
    stopSpeech();
    play(current);
  });

  /* ---------- visibility ---------- */
  const onVis = (v) => {
    visible = v;
    if (v) {
      if (!started) { started = true; play(current); }
      ensureLoop();
    } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  let io = null;
  if (typeof ctx.onVisible === "function") {
    // watch the phone itself so the call starts when it is really in view
    const r = ctx.onVisible(phone, onVis, { threshold: 0.35 });
    if (typeof r === "function") offs.push(r);
  } else if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(([e]) => onVis(e.isIntersecting), { threshold: 0.35 });
    io.observe(phone);
  } else onVis(true);
  on(document, "visibilitychange", () => { if (!document.hidden) ensureLoop(); });

  if (reduced) renderStatic(CALLS[current]);

  return () => {
    run++;
    clearTimers();
    stopSpeech();
    if (raf) cancelAnimationFrame(raf);
    io?.disconnect();
    ro?.disconnect();
    offs.forEach((f) => f());
    section.classList.remove("is-ready", "is-live", "is-ended", "is-done", "is-sending");
  };
}
