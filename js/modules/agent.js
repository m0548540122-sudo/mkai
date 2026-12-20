// #agent: the call as a scroll moment (pattern: Scrolltide "drawn path" on one rAF loop).
// The section pins; scrolling draws the voice line, moves the rider, ticks the call clock
// and plays the booking demo beat by beat. Reduced motion, lite mode or no JS: static page.
const STEPS = 5;

const WINDOW = [0.06, 0.9];     // a little scroll at each end to arrive and leave
const CALL_SECONDS = 20;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (v, a, b) => clamp((v - a) / (b - a));

export function init(section, ctx = {}) {
  if (ctx.reduced || ctx.lite) return () => {};
  const pin = section.querySelector(".agent__pin");
  const line = section.querySelector(".agent__line");
  const ink = section.querySelector(".agent__line-ink");
  const flow = section.querySelector(".agent__flow");
  const steps = [...section.querySelectorAll(".agent__step")];
  const time = section.querySelector(".agent__time");
  const cal = section.querySelector(".agent__cal");
  if (!pin || !ink || steps.length !== STEPS) return () => {};

  // wrap the pin in a tall track so it can stick while the track scrolls past
  const track = document.createElement("div");
  track.className = "agent__track";
  pin.replaceWith(track);
  track.appendChild(pin);
  section.classList.add("is-stage");
  let current = -1;
  let last = -1;
  const nav = document.querySelector(".nav");
  if (nav) section.style.setProperty("--nav-h", `${Math.round(nav.getBoundingClientRect().height)}px`);

  // Redraw the wave in real pixels for this screen, so the dash and the rider share one scale.
  const paths = [...line.querySelectorAll("path")];
  let total = 0;
  function shape() {
    const h = Math.max(60, Math.round(line.getBoundingClientRect().height));
    const seg = h / 5;
    let d = "M20 0";
    for (let i = 0; i < 5; i++) {
      const y0 = i * seg;
      const s = i % 2 ? -14 : 14;
      d += ` C ${20 + s} ${(y0 + seg * 0.3).toFixed(1)}, ${20 - s} ${(y0 + seg * 0.7).toFixed(1)}, 20 ${(y0 + seg).toFixed(1)}`;
    }
    line.setAttribute("viewBox", `0 0 40 ${h}`);
    paths.forEach((el) => el.setAttribute("d", d));
    total = ink.getTotalLength();
    last = -1;
  }

  let raf = 0;
  let on = false;

  function render() {
    raf = 0;
    if (!on) return;
    const r = track.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    if (Math.abs(p - last) > 0.00005) {
      last = p;
      const k = range(p, WINDOW[0], WINDOW[1]);             // 0..1 through the call
      const u = k * STEPS;                                 // 0..5
      const active = clamp(Math.floor(u), 0, STEPS - 1);

      // read layout first, then write
      const lb = line.getBoundingClientRect();
      const fb = flow.getBoundingClientRect();
      const pt = ink.getPointAtLength(total * k);
      const sx = lb.width / 40;
      const sy = 1;
      section.style.setProperty("--draw", String(1 - k));
      section.style.setProperty("--rx", `${lb.left - fb.left + pt.x * sx}px`);
      section.style.setProperty("--ry", `${lb.top - fb.top + pt.y * sy}px`);
      time.textContent = `00:${String(Math.round(k * CALL_SECONDS)).padStart(2, "0")}`;

      // scan across the calendar during step 3 (index 2)
      const scan = clamp(u - 2);
      section.style.setProperty("--scan-o", String(scan > 0 && scan < 1 ? 1 : 0));
      if (cal) section.style.setProperty("--scan-y", `${scan * (cal.clientHeight - 48)}px`);

      if (active !== current) {
        current = active;
        steps.forEach((s, i) => {
          s.classList.toggle("is-active", i === active);
          s.classList.toggle("is-past", i < active);
        });
      }
      for (let b = 1; b <= STEPS; b++) section.classList.toggle(`b${b}`, u >= b - 1 + (b === 1 ? 0.15 : 0.35));
    }
    raf = requestAnimationFrame(render);
  }

  shape();
  const onResize = () => shape();
  window.addEventListener("resize", onResize);
  const off = ctx.onVisible(track, (vis) => {
    on = vis;
    if (vis && !raf) raf = requestAnimationFrame(render);
  });
  if (ctx.ScrollTrigger) ctx.ScrollTrigger.refresh();

  return () => {
    on = false;
    if (raf) cancelAnimationFrame(raf);
    if (typeof off === "function") off();
    window.removeEventListener("resize", onResize);
    track.replaceWith(pin);
    section.classList.remove("is-stage", "b1", "b2", "b3", "b4", "b5");
  };
}
