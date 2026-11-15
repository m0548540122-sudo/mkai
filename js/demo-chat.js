// Animated phone conversation in the demo section
(function () {
  const chat = document.getElementById("chat");
  const timeEl = document.querySelector(".js-call-time");
  if (!chat) return;
  const script = [
    ["ai", "שלום, הגעתם למספרת שירן. אני העוזרת החכמה, איך אפשר לעזור?"],
    ["user", "רציתי לקבוע תור לתספורת למחר"],
    ["ai", "בשמחה! מחר יש לי פנוי ב־10:30 או ב־16:00. מה מתאים?"],
    ["user", "ארבע אחר הצהריים"],
    ["ai", "מעולה, קבעתי לך מחר ב־16:00. אפשר שם לרישום?"],
    ["user", "יוסי לוי"],
    ["ai", "תודה יוסי! נשלחה תזכורת. יום טוב 😊"]
  ];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let sec = 0;
  setInterval(() => {
    try {
      sec++;
      const m = String(Math.floor(sec / 60)).padStart(2, "0"), s = String(sec % 60).padStart(2, "0");
      if (timeEl) timeEl.textContent = `בשיחה · ${m}:${s}`;
    } catch (e) {}
  }, 1000);

  const add = (who, text) => {
    const d = document.createElement("div");
    d.className = `msg msg--${who}`;
    d.textContent = text;
    chat.appendChild(d);
    while (chat.children.length > 6) chat.firstChild.remove();
    return d;
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function run() {
    while (true) {
      try {
        chat.innerHTML = ""; sec = 0;
        for (const [who, text] of script) {
          if (who === "ai" && !reduce) {
            const t = document.createElement("div");
            t.className = "msg msg--ai msg--typing";
            t.innerHTML = "<i></i><i></i><i></i>";
            chat.appendChild(t);
            await wait(1100);
            t.remove();
          }
          add(who, text);
          await wait(reduce ? 400 : 1700);
        }
        await wait(4000);
      } catch (e) { await wait(2000); }
    }
  }
  // Start when visible
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); run(); } }, { threshold: .2 });
  io.observe(chat);
})();
