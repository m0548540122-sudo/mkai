// Call log: "today" vs "with MKAI" toggle.
(function () {
  const log = document.getElementById("call-log");
  if (!log) return;
  const calls = [
    ["08:12", "054-···-4471", "בזמן שהייתם עם לקוח", true],
    ["09:40", "052-···-1180", "", false],
    ["11:05", "058-···-9023", "בזמן הנהיגה", true],
    ["12:30", "050-···-3364", "", false],
    ["14:18", "053-···-7702", "בהפסקת צהריים", true],
    ["16:45", "054-···-5519", "", false],
    ["19:20", "052-···-6640", "אחרי שעות העבודה", true],
    ["21:05", "058-···-2287", "אחרי שעות העבודה", true],
    ["22:30", "050-···-9915", "", false]
  ];
  const ICON_MISS = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 16 8M16 2l6 6"/><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  const ICON_OK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const count = document.querySelector(".js-log-count"), label = document.querySelector(".js-log-label");
  const missedN = calls.filter(c => c[3]).length;

  function render(mode, animate) {
    log.innerHTML = calls.map(([time, num, why, missed], i) => {
      const isMissed = mode === "before" && missed;
      const tag = isMissed ? "לא נענתה" : (missed ? "נענתה ע״י המוקדן" : "נענתה");
      const sub = isMissed ? why : (missed ? "סיכום נשלח אליכם" : "");
      return `<li class="${isMissed ? "missed" : "ok"}${animate && missed ? " flip" : ""}" style="animation-delay:${i * 40}ms">
        <span class="ico">${isMissed ? ICON_MISS : ICON_OK}</span>
        <span class="who"><span class="ltr">${num}</span>${sub ? `<small>${sub}</small>` : ""}</span>
        <span class="tag">${tag} <span class="ltr">${time}</span></span></li>`;
    }).join("");
    if (mode === "before") { count.textContent = `${missedN} מתוך ${calls.length}`; label.textContent = "שיחות לא נענו"; }
    else { count.textContent = `${calls.length} מתוך ${calls.length}`; label.textContent = "שיחות נענו"; }
  }
  document.querySelectorAll(".switch__opt").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".switch__opt").forEach(x => { const on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
    render(b.dataset.mode, true);
  }));
  render("before", false);
})();
