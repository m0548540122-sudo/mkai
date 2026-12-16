// #process: the wave path draws with scroll; steps light up as the line reaches them.
export function init(section, ctx) {
  const { gsap, ScrollTrigger, reduced } = ctx;
  const steps = [...section.querySelectorAll(".process__step")];
  const nodes = [...section.querySelectorAll(".process__node")];
  const setOn = (count) => {
    steps.forEach((s, i) => s.classList.toggle("is-on", i < count));
    nodes.forEach((n, i) => n.classList.toggle("is-on", i < count));
  };
  if (reduced || !gsap || !ScrollTrigger) { setOn(steps.length); return () => {}; }

  section.classList.add("process--anim");
  const track = section.querySelector(".process__track");
  const path = section.querySelector(".process__path");
  const rail = section.querySelector(".process__rail-fill");
  const marks = [0.06, 0.36, 0.64, 0.92];

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: track,
      start: "top 78%",
      end: "bottom 62%",
      scrub: 0.6,
      onUpdate: (self) => setOn(marks.filter((m) => self.progress >= m).length),
    },
  });
  if (path) tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", autoRound: false }, 0);
  if (rail) tl.fromTo(rail, { scaleY: 0 }, { scaleY: 1, ease: "none" }, 0);

  return () => {
    if (tl.scrollTrigger) tl.scrollTrigger.kill();
    tl.kill();
    section.classList.remove("process--anim");
    setOn(steps.length);
  };
}
