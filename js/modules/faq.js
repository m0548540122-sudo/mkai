// #faq: smooth open/close height animation for <details>, interruptible, a11y-native.
export function init(section, ctx) {
  const items = [...section.querySelectorAll("details.faq__item")];
  if (ctx.reduced || !("animate" in Element.prototype)) return () => {};
  const offs = [];

  for (const det of items) {
    const summary = det.querySelector("summary");
    const body = det.querySelector(".faq__a");
    if (!summary || !body) continue;
    let anim = null;

    const run = (from, to, done) => {
      if (anim) anim.cancel();
      anim = body.animate(
        [{ height: `${from}px`, opacity: from ? 1 : 0 }, { height: `${to}px`, opacity: to ? 1 : 0 }],
        { duration: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
      );
      anim.onfinish = () => { anim = null; done && done(); };
      anim.oncancel = () => { anim = null; };
    };

    const onClick = (e) => {
      e.preventDefault();
      if (det.open && !det.classList.contains("is-closing")) {
        const h = body.getBoundingClientRect().height;
        det.classList.add("is-closing");
        run(h, 0, () => { det.open = false; det.classList.remove("is-closing"); });
      } else {
        const start = anim ? body.getBoundingClientRect().height : 0;
        det.classList.remove("is-closing");
        det.open = true;
        const h = body.scrollHeight;
        run(start, h);
      }
    };
    summary.addEventListener("click", onClick);
    offs.push(() => summary.removeEventListener("click", onClick));
  }
  return () => offs.forEach((f) => f());
}
