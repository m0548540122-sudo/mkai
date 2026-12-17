// #agent: plays the booking demo once each time it comes into view.
// Without JS or with reduced motion the final (booked) state is shown as is.
export function init(section, ctx = {}) {
  if (ctx.reduced) return () => {};
  const demo = section.querySelector(".agent__demo");
  if (!demo) return () => {};
  section.classList.add("is-armed");
  let timer = 0;
  const off = ctx.onVisible(demo, (vis) => {
    clearTimeout(timer);
    if (vis) {
      section.classList.remove("is-play");
      void demo.offsetWidth; // restart the CSS animations
      section.classList.add("is-play");
    } else {
      timer = setTimeout(() => section.classList.remove("is-play"), 400);
    }
  }, { threshold: 0.45 });
  return () => {
    clearTimeout(timer);
    if (typeof off === "function") off();
    section.classList.remove("is-armed", "is-play");
  };
}
