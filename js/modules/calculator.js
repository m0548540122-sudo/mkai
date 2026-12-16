// #calc — missed-call cost calculator. Runs entirely in the browser (B5)
export function init(section, ctx = {}) {
  const { gsap, reduced } = ctx;
  const form = section.querySelector(".calc__form");
  const result = section.querySelector(".calc__result");
  const monthlyEl = section.querySelector(".calc__monthly");
  const yearlyEl = section.querySelector(".calc__yearly");
  const srEl = section.querySelector(".calc__sr");
  if (!form || !result || !monthlyEl) return () => {};

  const nf = new Intl.NumberFormat("he-IL", { maximumFractionDigits: 0 });
  const fmt = (n) => nf.format(Math.round(n));

  const fields = {};
  section.querySelectorAll(".calc__range").forEach((range) => {
    const key = range.dataset.key;
    const num = section.querySelector(`#${range.id}-num`);
    fields[key] = { range, num, wrap: range.closest(".calc__field") };
  });
  if (!fields.calls || !fields.pct || !fields.value) return () => {};

  const valueText = {
    calls: (v) => `${v} שיחות ביום`,
    pct: (v) => `${v} אחוז`,
    value: (v) => `${fmt(v)} שקלים`,
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const read = (f) => {
    const min = Number(f.range.min);
    const max = Number(f.range.max);
    const v = Number(f.range.value);
    return clamp(Number.isFinite(v) ? v : min, min, max);
  };

  const paintField = (key) => {
    const f = fields[key];
    const min = Number(f.range.min);
    const max = Number(f.range.max);
    const v = read(f);
    f.wrap.style.setProperty("--p", String((v - min) / (max - min || 1)));
    f.range.setAttribute("aria-valuetext", valueText[key](v));
  };

  const state = { shown: 0 };
  let tween = null;
  let srTimer = 0;

  const bigEl = monthlyEl.closest(".calc__big");
  const render = (n) => {
    monthlyEl.textContent = fmt(n);
    if (yearlyEl) yearlyEl.textContent = `₪${fmt(n * 12)}`;
  };
  // Size the big figure by its final length so it never overflows (no jitter mid-count).
  const sizeFor = (n) => {
    if (bigEl) bigEl.style.setProperty("--len", String(fmt(n).length + 0.5));
  };

  const compute = () => {
    const calls = read(fields.calls);
    const pct = read(fields.pct);
    const value = read(fields.value);
    return calls * 30 * (pct / 100) * value;
  };

  const update = (instant) => {
    const monthly = compute();
    const yearly = monthly * 12;
    sizeFor(monthly);
    // glow scales with the size of the loss (log scale, 0..1)
    const intensity = monthly <= 0 ? 0 : Math.min(1, Math.log10(1 + monthly) / 5.3);
    result.style.setProperty("--intensity", intensity.toFixed(3));

    if (tween) { tween.kill(); tween = null; }
    if (instant || reduced || !gsap) {
      state.shown = monthly;
      render(monthly);
    } else {
      tween = gsap.to(state, {
        shown: monthly,
        duration: 0.9,
        ease: "power3.out",
        onUpdate: () => render(state.shown),
        onComplete: () => { tween = null; },
      });
    }
    // Screen readers: one calm announcement after the user pauses.
    clearTimeout(srTimer);
    srTimer = setTimeout(() => {
      if (srEl) srEl.textContent = `${fmt(monthly)} ₪ בחודש, ${fmt(yearly)} ₪ בשנה`;
    }, 600);
  };

  const onRange = (e) => {
    const key = e.target.dataset.key;
    const f = fields[key];
    if (!f) return;
    if (f.num) f.num.value = String(read(f));
    paintField(key);
    update(false);
  };

  const onNum = (e, commit) => {
    const input = e.target;
    const key = Object.keys(fields).find((k) => fields[k].num === input);
    if (!key) return;
    const f = fields[key];
    const raw = input.value.trim();
    if (raw === "" && !commit) return; // let people clear and retype
    const n = Number(raw);
    const v = clamp(Number.isFinite(n) ? n : Number(f.range.min), Number(f.range.min), Number(f.range.max));
    f.range.value = String(v);
    if (commit) input.value = String(read(f));
    paintField(key);
    update(false);
  };
  const onNumInput = (e) => onNum(e, false);
  const onNumChange = (e) => onNum(e, true);
  const onSubmit = (e) => e.preventDefault();

  Object.keys(fields).forEach((k) => {
    const f = fields[k];
    f.range.addEventListener("input", onRange);
    if (f.num) {
      f.num.addEventListener("input", onNumInput);
      f.num.addEventListener("change", onNumChange);
    }
    paintField(k);
  });
  form.addEventListener("submit", onSubmit);

  section.classList.add("is-ready");

  // First paint: count up from zero once the result is on screen (instant when reduced).
  render(0);
  let counted = false;
  const firstCount = () => {
    if (counted) return;
    counted = true;
    update(false);
  };
  let offVisible = null;
  if (reduced || !gsap) {
    counted = true;
    update(true);
  } else if (typeof ctx.onVisible === "function") {
    offVisible = ctx.onVisible(result, (v) => { if (v) firstCount(); }, { threshold: 0.35 });
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { firstCount(); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(result);
    offVisible = () => io.disconnect();
  } else {
    firstCount();
  }

  return () => {
    Object.keys(fields).forEach((k) => {
      const f = fields[k];
      f.range.removeEventListener("input", onRange);
      if (f.num) {
        f.num.removeEventListener("input", onNumInput);
        f.num.removeEventListener("change", onNumChange);
      }
    });
    form.removeEventListener("submit", onSubmit);
    if (tween) tween.kill();
    clearTimeout(srTimer);
    if (typeof offVisible === "function") offVisible();
    section.classList.remove("is-ready");
  };
}
