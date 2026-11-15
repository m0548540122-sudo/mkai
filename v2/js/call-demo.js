// Hero: pick a business, answer the incoming call, watch the AI handle it, get the summary.
(function () {
  const SCENES = {
    barber: {
      label: "מספרה", caller: "לקוח חדש", biz: "מספרה",
      lines: [
        ["ai", "שלום, הגעתם למספרה של שירן. מדבר העוזר החכם, במה אפשר לעזור?"],
        ["caller", "היי, אפשר לקבוע תספורת למחר?"],
        ["ai", "בשמחה. מחר פנוי ב־10:30 או ב־16:00. מה נוח לך?"],
        ["caller", "ארבע אחר הצהריים."],
        ["ai", "סגרתי מחר ב־16:00. על איזה שם לרשום?"],
        ["caller", "יוסי לוי."],
        ["ai", "תודה יוסי, תקבל תזכורת שעה לפני. יום טוב!"]
      ],
      summary: [["פעולה", "תור חדש נקבע"], ["לקוח", "יוסי לוי"], ["מתי", "מחר, 16:00"], ["הערה", "ביקש תזכורת"]]
    },
    dentist: {
      label: "מרפאת שיניים", caller: "מטופלת", biz: "מרפאת שיניים",
      lines: [
        ["ai", "מרפאת השיניים של ד״ר כהן, שלום. איך אפשר לעזור?"],
        ["caller", "כואבת לי שן מאתמול, יש משהו היום?"],
        ["ai", "מצטער לשמוע. יש תור דחוף היום ב־13:15. לשריין לך?"],
        ["caller", "כן, תודה."],
        ["ai", "שריינתי. אני מעביר גם הודעה לרופא שזה דחוף. אפשר שם מלא?"],
        ["caller", "רחל אברהם."],
        ["ai", "תודה רחל, מחכים לך ב־13:15. רפואה שלמה."]
      ],
      summary: [["פעולה", "תור דחוף נקבע"], ["מטופלת", "רחל אברהם"], ["מתי", "היום, 13:15"], ["הערה", "כאב שיניים — סומן דחוף"]]
    },
    pizza: {
      label: "פיצריה", caller: "הזמנה חדשה", biz: "פיצריה",
      lines: [
        ["ai", "פיצה בכיכר, שלום! איסוף או משלוח?"],
        ["caller", "משלוח. שתי פיצות משפחתיות, אחת עם זיתים."],
        ["ai", "רשמתי: משפחתית רגילה ומשפחתית עם זיתים. לאיזו כתובת?"],
        ["caller", "הרב קוק 12, קומה 3."],
        ["ai", "מעולה. הסכום 118 ש״ח, ההגעה תוך 40 דקות בערך. משהו לשתות?"],
        ["caller", "לא, זהו."],
        ["ai", "ההזמנה התקבלה. בתיאבון!"]
      ],
      summary: [["פעולה", "הזמנת משלוח"], ["פריטים", "2 משפחתיות, אחת עם זיתים"], ["כתובת", "הרב קוק 12, קומה 3"], ["סכום", "118 ש״ח"]]
    },
    lawyer: {
      label: "משרד עו״ד", caller: "פנייה חדשה", biz: "משרד עורכי דין",
      lines: [
        ["ai", "משרד עורכי הדין לוין, שלום. במה מדובר?"],
        ["caller", "אני צריך ייעוץ לגבי חוזה שכירות."],
        ["ai", "אפשר לקבוע פגישת ייעוץ ראשונה. מתאים לך יום שלישי ב־11:00?"],
        ["caller", "כן, מתאים."],
        ["ai", "נקבע. אפשר לשלוח את החוזה מראש למייל של המשרד כדי שעו״ד לוין יעבור עליו."],
        ["caller", "מצוין, אשלח."],
        ["ai", "תודה, נתראה ביום שלישי."]
      ],
      summary: [["פעולה", "פגישת ייעוץ נקבעה"], ["נושא", "חוזה שכירות"], ["מתי", "שלישי, 11:00"], ["הערה", "ישלח חוזה מראש"]]
    }
  };

  const root = document.getElementById("demo");
  if (!root) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = root.querySelector(".call__pick");
  const stRing = root.querySelector(".call__state");
  const stLive = root.querySelector(".call__live");
  const stDone = root.querySelector(".call__done");
  const list = document.getElementById("transcript");
  const sum = document.getElementById("summary");
  const timerEl = root.querySelector(".js-timer");
  const wave = document.getElementById("wave");
  let current = "barber", runId = 0, timer = null, waveTimer = null;

  // business chips (radio group)
  Object.entries(SCENES).forEach(([key, s], i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = s.label;
    b.setAttribute("role", "radio"); b.dataset.key = key;
    b.setAttribute("aria-checked", i === 0 ? "true" : "false");
    b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener("click", () => select(key, true));
    pick.appendChild(b);
  });
  pick.addEventListener("keydown", e => {
    const chips = [...pick.children], idx = chips.findIndex(c => c.dataset.key === current);
    let n = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") n = (idx + 1) % chips.length;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") n = (idx - 1 + chips.length) % chips.length;
    if (n !== null) { e.preventDefault(); select(chips[n].dataset.key, true); chips[n].focus(); }
  });

  for (let i = 0; i < 36; i++) wave.appendChild(document.createElement("i"));
  const bars = [...wave.children];

  function show(el) { [stRing, stLive, stDone].forEach(x => x.hidden = x !== el); }
  function select(key) {
    current = key; runId++;
    [...pick.children].forEach(c => { const on = c.dataset.key === key; c.setAttribute("aria-checked", on); c.tabIndex = on ? 0 : -1; });
    root.querySelector(".js-caller").textContent = SCENES[key].caller;
    root.querySelector(".js-biz").textContent = SCENES[key].biz;
    stopTimers(); show(stRing);
  }
  function stopTimers() { clearInterval(timer); clearInterval(waveTimer); bars.forEach(b => b.style.height = "12%"); }
  function speak(on, who) {
    clearInterval(waveTimer);
    wave.classList.toggle("is-caller", who === "caller");
    if (!on || reduce) { bars.forEach(b => b.style.height = "12%"); return; }
    let t = 0;
    waveTimer = setInterval(() => {
      t += .25;
      bars.forEach((b, i) => {
        const env = Math.exp(-Math.pow((i / bars.length - .5) * 2.6, 2));
        b.style.height = Math.max(10, (.2 + .8 * Math.abs(Math.sin(i * .8 + t * 2.1) * Math.sin(i * .21 - t))) * env * 100) + "%";
      });
    }, 90);
  }
  const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms));

  async function run() {
    const id = ++runId, scene = SCENES[current];
    list.innerHTML = ""; show(stLive);
    let sec = 0; timerEl.textContent = "00:00";
    timer = setInterval(() => { sec++; timerEl.textContent = `00:${String(sec).padStart(2, "0")}`; }, 1000);
    for (const [who, text] of scene.lines) {
      if (id !== runId) return;
      if (who === "ai" && !reduce) {
        const t = document.createElement("li"); t.className = "bubble bubble--ai bubble--typing"; t.setAttribute("aria-hidden", "true");
        t.innerHTML = "<i></i><i></i><i></i>"; list.appendChild(t);
        await wait(700); t.remove(); if (id !== runId) return;
      }
      const li = document.createElement("li");
      li.className = `bubble bubble--${who}`;
      li.innerHTML = `<small>${who === "ai" ? "המוקדן" : "המתקשר"}</small>`;
      li.appendChild(document.createTextNode(text));
      list.appendChild(li);
      while (list.children.length > 5) list.firstElementChild.remove();
      speak(true, who);
      await wait(Math.max(1300, text.length * 38));
      speak(false);
    }
    if (id !== runId) return;
    stopTimers();
    sum.innerHTML = scene.summary.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    show(stDone);
    stDone.querySelector("#replay-btn").focus({ preventScroll: true });
  }

  document.getElementById("answer-btn").addEventListener("click", () => run());
  document.getElementById("replay-btn").addEventListener("click", () => {
    const keys = Object.keys(SCENES), next = keys[(keys.indexOf(current) + 1) % keys.length];
    select(next); document.getElementById("answer-btn").focus();
  });
  // pause timers when tab hidden
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearInterval(waveTimer); });
})();
