// Missed-call cost calculator. Runs only in the browser; nothing is stored or sent.
(function () {
  const $ = id => document.getElementById(id);
  const inputs = { calls: $("r-calls"), missed: $("r-missed"), book: $("r-book"), value: $("r-value") };
  if (!inputs.calls) return;
  const fmt = n => "₪" + Math.round(n).toLocaleString("he-IL");
  const DAYS = 26, CAPTURE_LOW = .6, CAPTURE_HIGH = .8;
  let shown = 0, raf = null;

  function fill(el) {
    const p = (el.value - el.min) / (el.max - el.min) * 100;
    el.style.setProperty("--p", p + "%");
  }
  function animateTo(target) {
    cancelAnimationFrame(raf);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { shown = target; $("calc-lost").textContent = fmt(target); return; }
    const from = shown, start = performance.now(), dur = 420;
    const step = now => {
      const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3);
      shown = from + (target - from) * e;
      $("calc-lost").textContent = fmt(shown);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function update() {
    const calls = +inputs.calls.value, missed = +inputs.missed.value / 100, book = +inputs.book.value / 100, value = +inputs.value.value;
    $("o-calls").textContent = calls;
    $("o-missed").textContent = Math.round(missed * 100) + "%";
    $("o-book").textContent = Math.round(book * 100) + "%";
    $("o-value").textContent = fmt(value);
    const missedMonth = calls * DAYS * missed, lostCustomers = missedMonth * book, lost = lostCustomers * value;
    $("calc-missed-n").textContent = Math.round(missedMonth).toLocaleString("he-IL");
    $("calc-cust-n").textContent = Math.round(lostCustomers).toLocaleString("he-IL");
    $("calc-back").textContent = `${fmt(lost * CAPTURE_LOW)}–${fmt(lost * CAPTURE_HIGH)}`;
    Object.values(inputs).forEach(fill);
    animateTo(lost);
  }
  Object.values(inputs).forEach(el => el.addEventListener("input", update));
  update();
})();
