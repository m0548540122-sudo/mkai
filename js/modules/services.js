// #services — bento: orchestrated reveal, pointer aurora, optional image slots (B5)
export function init(section, ctx = {}) {
  const { gsap, reduced } = ctx;
  const grid = section.querySelector(".services__grid");
  const tiles = Array.from(section.querySelectorAll(".svc"));
  if (!grid || !tiles.length) return () => {};

  const cleanups = [];
  let alive = true;

  // 1) Optional image slots: only paint the layer once the file really loads.
  tiles.forEach((tile) => {
    const key = tile.dataset.key;
    const layer = tile.querySelector(".svc__media");
    if (!key || !layer || !tile.hasAttribute("data-img")) return; // only tiles that ship an image
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!alive || !img.naturalWidth) return;
      layer.style.backgroundImage = `url("${img.src}")`;
      tile.classList.add("has-media");
    };
    img.onerror = () => {};
    img.src = `img/svc-${key}.webp`;
    cleanups.push(() => { img.onload = img.onerror = null; });
  });

  // 2) One orchestrated stagger when the grid enters (no per-tile scatter).
  let revealed = false;
  const canAnimate = gsap && !reduced;
  if (canAnimate) {
    gsap.set(tiles, { autoAlpha: 0, y: 28, transition: "none" });
  }
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    if (!canAnimate) return;
    gsap.to(tiles, {
      autoAlpha: 1,
      y: 0,
      duration: 0.9,
      ease: "expo.out",
      stagger: { each: 0.07, from: "start" },
      clearProps: "transform,opacity,visibility,transition",
    });
  };

  // 3) Live call illustration runs only while the section is on screen.
  const setLive = (on) => section.classList.toggle("is-live", !!on && !reduced && !document.hidden);
  const watch = (el, cb) => {
    if (typeof ctx.onVisible === "function") {
      const off = ctx.onVisible(el, cb, { threshold: 0.12 });
      if (typeof off === "function") cleanups.push(off);
      return;
    }
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => cb(e.isIntersecting)), { threshold: 0.15 });
    io.observe(el);
    cleanups.push(() => io.disconnect());
  };
  let gridVisible = false;
  watch(grid, (v) => {
    gridVisible = !!v;
    if (v) reveal();
    setLive(gridVisible);
  });
  const onVis = () => setLive(gridVisible);
  document.addEventListener("visibilitychange", onVis);
  cleanups.push(() => document.removeEventListener("visibilitychange", onVis));

  // Safety: if the grid is already in view (e.g. deep link), make sure it shows.
  const r = grid.getBoundingClientRect();
  if (r.top < window.innerHeight && r.bottom > 0) { gridVisible = true; reveal(); setLive(true); }

  // 4) Pointer-following aurora inside each tile (fine pointers only).
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (fine.matches) {
    let raf = 0;
    let pending = null;
    const flush = () => {
      raf = 0;
      if (!pending) return;
      const { tile, x, y } = pending;
      tile.style.setProperty("--mx", `${x}px`);
      tile.style.setProperty("--my", `${y}px`);
      pending = null;
    };
    const onMove = (e) => {
      const tile = e.target.closest && e.target.closest(".svc");
      if (!tile || !grid.contains(tile)) return;
      const b = tile.getBoundingClientRect();
      pending = { tile, x: Math.round(e.clientX - b.left), y: Math.round(e.clientY - b.top) };
      if (!raf) raf = requestAnimationFrame(flush);
    };
    grid.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => {
      grid.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    });
  }

  return () => {
    alive = false;
    cleanups.forEach((fn) => { try { fn(); } catch (_) { /* noop */ } });
    section.classList.remove("is-live");
    if (gsap) gsap.killTweensOf(tiles);
    if (canAnimate && !revealed) gsap.set(tiles, { clearProps: "transform,opacity,visibility,transition" });
  };
}
