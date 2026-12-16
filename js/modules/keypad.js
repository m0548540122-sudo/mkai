// #kosher — classic phone keypad with real DTMF tones and an example voice menu (IVR).
// Contract: init(section, ctx) -> cleanup

// DTMF: low (row) + high (column) frequency, ITU-T Q.23
const ROW = { 1: 697, 2: 697, 3: 697, 4: 770, 5: 770, 6: 770, 7: 852, 8: 852, 9: 852, "*": 941, 0: 941, "#": 941 };
const COL = { 1: 1209, 4: 1209, 7: 1209, "*": 1209, 2: 1336, 5: 1336, 8: 1336, 0: 1336, 3: 1477, 6: 1477, 9: 1477, "#": 1477 };

const MENU = "לשעות פתיחה הקישו 1, להזמנת תור 2, למעקב הזמנה 3, ולנציג 0.";
const SAY = {
  1: ["שעות פתיחה: ראשון עד חמישי, מתשע בבוקר עד שבע בערב, ובשישי עד הצהריים."],
  2: ["הזמנת תור: אמרו איזה יום ושעה נוחים לכם, ואני אבדוק מה פנוי ואקבע."],
  3: ["מעקב הזמנה: הקישו את מספר ההזמנה ואחריו סולמית."],
  0: ["מעביר אתכם לנציג. אם הקו תפוס, אשאיר את הפרטים ויחזרו אליכם עוד היום."],
  "*": ["חזרה לתפריט. " + MENU],
  miss: ["המקש הזה לא בתפריט לדוגמה. " + MENU]
};

export function init(section, ctx = {}) {
  const reduced = !!ctx.reduced;
  const q = (s) => section.querySelector(s);
  const keys = new Map([...section.querySelectorAll(".kosher__key")].map((b) => [b.dataset.key, b]));
  const digitsEl = q(".kosher__digits");
  const stateEl = q(".kosher__lcd-state");
  const response = q(".kosher__response");
  const voiceBox = q(".kosher__voice");
  const opts = [...section.querySelectorAll("[data-opt]")];
  const soundBtn = q(".kosher__sound");
  const soundLabel = q(".kosher__sound-label");

  let audio = null;
  let soundOn = true;
  let typed = "";
  let mode = "menu"; // "menu" | "track"
  let order = "";
  let visible = false;
  let speakT = 0;
  const pressT = new Map();
  const offs = [];
  const on = (el, ev, fn, opt) => { if (!el) return; el.addEventListener(ev, fn, opt); offs.push(() => el.removeEventListener(ev, fn, opt)); };

  section.classList.add("is-ready");

  /* ---------- DTMF tone (only ever called from a user gesture) ---------- */
  function tone(k) {
    if (!soundOn) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      audio = audio || new AC();
      if (audio.state === "suspended") audio.resume();
      const t = audio.currentTime + 0.005;
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      g.gain.setValueAtTime(0.11, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      g.connect(audio.destination);
      [ROW[k], COL[k]].forEach((f) => {
        const o = audio.createOscillator();
        o.type = "sine";
        o.frequency.value = f;
        o.connect(g);
        o.start(t);
        o.stop(t + 0.2);
      });
    } catch (_) { /* audio is a nice-to-have */ }
  }

  /* ---------- display + voice ---------- */
  function showDigits() {
    digitsEl.textContent = typed.slice(-11) || " ";
  }
  function say(parts, title) {
    response.replaceChildren(...parts.map((p) => {
      if (typeof p === "string") return document.createTextNode(p);
      const b = document.createElement("bdi");
      b.dir = "ltr";
      b.textContent = p.ltr;
      return b;
    }));
    if (title) stateEl.textContent = title;
    const len = response.textContent.length;
    clearTimeout(speakT);
    if (reduced) return;
    voiceBox.classList.add("is-speaking");
    speakT = setTimeout(() => voiceBox.classList.remove("is-speaking"), Math.min(5200, 900 + len * 55));
  }
  function highlight(k) {
    opts.forEach((li) => li.classList.toggle("is-active", li.dataset.opt === k));
  }

  /* ---------- IVR logic ---------- */
  function ivr(k) {
    if (mode === "track") {
      if (/\d/.test(k)) {
        order = (order + k).slice(-8);
        stateEl.textContent = "מספר הזמנה";
        return;
      }
      if (k === "#") {
        mode = "menu";
        if (order) say(["הזמנה מספר ", { ltr: order }, " יצאה לשליח ותגיע אליכם תוך כחצי שעה."], "מעקב הזמנה");
        else say(["לא הוקש מספר הזמנה. " + MENU], "תפריט ראשי");
        order = "";
        return;
      }
      if (k === "*") { mode = "menu"; order = ""; highlight(null); say(SAY["*"], "תפריט ראשי"); }
      return;
    }
    if (k === "1" || k === "2" || k === "0") {
      highlight(k);
      say(SAY[k], { 1: "שעות פתיחה", 2: "הזמנת תור", 0: "מעבר לנציג" }[k]);
    } else if (k === "3") {
      highlight("3");
      mode = "track";
      order = "";
      say(SAY[3], "מעקב הזמנה");
    } else if (k === "*") {
      highlight(null);
      say(SAY["*"], "תפריט ראשי");
    } else if (k === "#") {
      say(["אישור. " + MENU], "תפריט ראשי");
    } else {
      highlight(null);
      say(SAY.miss, "תפריט ראשי");
    }
  }

  function press(k) {
    const btn = keys.get(k);
    if (!btn) return;
    tone(k);
    btn.classList.add("is-pressed");
    clearTimeout(pressT.get(k));
    pressT.set(k, setTimeout(() => btn.classList.remove("is-pressed"), 160));
    typed += k;
    showDigits();
    ivr(k);
  }

  keys.forEach((btn, k) => on(btn, "click", () => press(k)));

  // typing digits on the keyboard presses the keys (only while the section is on screen
  // and the user is not typing in a field)
  on(document, "keydown", (e) => {
    if (!visible || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const k = e.key;
    if (!keys.has(k)) return;
    e.preventDefault();
    press(k);
  });

  on(soundBtn, "click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundLabel.textContent = soundOn ? "צלילי מקשים: פועל" : "צלילי מקשים: כבוי";
  });

  /* ---------- visibility ---------- */
  const onVis = (v) => { visible = v; };
  let io = null;
  if (typeof ctx.onVisible === "function") {
    const r = ctx.onVisible(section, onVis);
    if (typeof r === "function") offs.push(r);
  } else if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(([e]) => onVis(e.isIntersecting), { threshold: 0.2 });
    io.observe(section);
  } else visible = true;

  return () => {
    offs.forEach((f) => f());
    io?.disconnect();
    clearTimeout(speakT);
    pressT.forEach(clearTimeout);
    if (audio && audio.state !== "closed") audio.close().catch(() => {});
    section.classList.remove("is-ready");
  };
}
