// #contact: kinetic phone digits. The section sends visitors to the agent (call or chat); no form.
export function init(section, ctx) {
  const { gsap, reduced } = ctx;
  const cleanups = [];

  // Kinetic phone number: digits are not Hebrew, so per-character split is safe here.
  const digits = section.querySelector(".contact__digits");
  if (digits && gsap && !reduced) {
    const label = digits.textContent.trim();
    digits.textContent = "";
    for (const ch of label) {
      const s = document.createElement("span");
      s.className = "contact__digit";
      s.setAttribute("aria-hidden", "true");
      s.textContent = ch;
      digits.appendChild(s);
    }
    const chars = digits.querySelectorAll(".contact__digit");
    gsap.set(chars, { yPercent: 40, opacity: 0 });
    let stop = null;
    stop = ctx.onVisible(digits, (vis) => {
      if (!vis) return;
      if (stop) stop();
      gsap.to(chars, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.045 });
    }, { threshold: 0.4 });
    const phone = section.querySelector(".contact__phone");
    const wave = () => gsap.fromTo(chars, { y: 0 }, { y: -10, duration: 0.22, ease: "power2.out", yoyo: true, repeat: 1, stagger: { each: 0.03, from: "end" }, overwrite: "auto" });
    if (phone && window.matchMedia("(pointer: fine)").matches) {
      phone.addEventListener("pointerenter", wave);
      cleanups.push(() => phone.removeEventListener("pointerenter", wave));
    }
    cleanups.push(() => stop && stop());
  }

  return () => cleanups.forEach((f) => f());
}
