// MKAI main: environment detection, smooth scroll, nav, lazy section modules.
// Libraries are UMD globals loaded with `defer` before this module.
import config from "./config.js";
// Same version stamp as this file (set by tools/build.py), so modules never come from an old cache.
const VER = (() => { try { return new URL(import.meta.url).search; } catch (_) { return ""; } })();

const root = document.documentElement;
const mq = (q) => window.matchMedia(q);
const reduced = mq("(prefers-reduced-motion: reduce)").matches;
const finePointer = mq("(pointer: fine)").matches;
const coarsePointer = mq("(pointer: coarse)").matches;
const nav = navigator;
// Test override: ?full=1 forces full motion (lite=false, no frame-probe downgrade).
let forceFull = false;
try { forceFull = new URLSearchParams(location.search).get("full") === "1"; } catch (_) { /* ignore */ }
let lite = !forceFull && Boolean(
  (nav.deviceMemory && nav.deviceMemory <= 4) ||
  (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4)
);

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const SplitText = window.SplitText;
if (gsap) {
  try {
    const plugins = [ScrollTrigger, SplitText].filter(Boolean);
    if (plugins.length) gsap.registerPlugin(...plugins);
  } catch (_) { /* plugin registration is optional */ }
}

root.classList.toggle("is-reduced", reduced);
root.classList.toggle("is-lite", lite);

// ---------- helpers ----------
function onVisible(el, cb, options = {}) {
  if (!el || !("IntersectionObserver" in window)) { cb(true); return () => {}; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) cb(e.isIntersecting, e);
  }, { rootMargin: "0px", threshold: 0, ...options });
  io.observe(el);
  return () => io.disconnect();
}

// ---------- smooth scroll (Lenis) ----------
let lenis = null;
let lenisTick = null;
function startLenis() {
  if (reduced || lite || coarsePointer || !window.Lenis) return;
  try {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: !gsap });
    if (gsap) {
      if (ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
      lenisTick = (time) => lenis && lenis.raf(time * 1000);
      gsap.ticker.add(lenisTick);
      gsap.ticker.lagSmoothing(0);
    }
  } catch (_) { lenis = null; }
}
function stopLenis() {
  if (!lenis) return;
  try {
    if (lenisTick && gsap) gsap.ticker.remove(lenisTick);
    lenis.destroy();
  } catch (_) { /* ignore */ }
  lenis = null;
  ctx.lenis = null;
}
startLenis();

// ---------- shared context for modules ----------
const ctx = {
  gsap,
  ScrollTrigger,
  SplitText,
  lenis,
  reduced,
  lite,
  config,
  onVisible,
  rtlSign: -1,
};
window.MKAI = ctx;

// Frame-time probe: if the device struggles (median frame > 24ms over 2s), switch to lite.
function probeFrames() {
  if (lite || reduced || forceFull) return;
  const times = [];
  let last = 0;
  let start = 0;
  const step = (t) => {
    if (document.hidden) return; // rAF paused, give up quietly
    if (!start) { start = last = t; requestAnimationFrame(step); return; }
    times.push(t - last);
    last = t;
    if (t - start < 2000) { requestAnimationFrame(step); return; }
    times.sort((a, b) => a - b);
    const median = times[Math.floor(times.length / 2)] || 0;
    if (median > 24) {
      lite = true;
      ctx.lite = true;
      root.classList.add("is-lite");
      stopLenis();
      window.dispatchEvent(new CustomEvent("mkai:lite"));
    }
  };
  requestAnimationFrame(step);
}
if (document.readyState === "complete") setTimeout(probeFrames, 600);
else window.addEventListener("load", () => setTimeout(probeFrames, 600), { once: true });

// Layout-dependent triggers need real font metrics.
if (ScrollTrigger && document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => { try { ScrollTrigger.refresh(); } catch (_) {} });
}

// ---------- section modules ----------
const cleanups = new Map();
const loading = new Map();
function loadModule(section) {
  if (!loading.has(section)) loading.set(section, doLoad(section));
  return loading.get(section);
}
async function doLoad(section) {
  const name = section.dataset.module;
  if (!name || cleanups.has(section) || !/^[a-z0-9-]+$/.test(name)) return;
  cleanups.set(section, null);
  try {
    const mod = await import(`./modules/${name}.js${VER}`);
    if (typeof mod.init === "function") {
      const cleanup = mod.init(section, ctx);
      cleanups.set(section, typeof cleanup === "function" ? cleanup : null);
      section.classList.add("is-ready");
      if (ScrollTrigger) ScrollTrigger.refresh();
    }
  } catch (_) {
    // A failing module must never break the page; the static HTML stays usable.
    section.classList.add("is-static");
  }
}

const sections = [...document.querySelectorAll("main [data-module]")];
const later = [];
for (const s of sections) {
  if (s.dataset.module === "hero") loadModule(s);
  else later.push(s);
}
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      loadModule(e.target);
    }
  }, { rootMargin: "60% 0px" });
  later.forEach((s) => io.observe(s));
} else {
  later.forEach(loadModule);
}

// ---------- magnetic amber buttons (pointer:fine only) ----------
if (finePointer && !reduced) {
  const strength = 0.22;
  document.addEventListener("pointermove", (e) => {
    const btn = e.target instanceof Element ? e.target.closest(".btn--amber") : null;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    btn.style.setProperty("--mx", `${(dx * strength).toFixed(1)}px`);
    btn.style.setProperty("--my", `${(dy * strength * 1.4).toFixed(1)}px`);
  }, { passive: true });
  document.addEventListener("pointerout", (e) => {
    const btn = e.target instanceof Element ? e.target.closest(".btn--amber") : null;
    if (!btn || (e.relatedTarget instanceof Node && btn.contains(e.relatedTarget))) return;
    btn.style.removeProperty("--mx");
    btn.style.removeProperty("--my");
  }, { passive: true });
}

// ---------- nav ----------
const navEl = document.querySelector(".nav");
const toggle = navEl && navEl.querySelector(".nav__toggle");
const menu = document.getElementById("nav-menu");

function navHeight() {
  return navEl ? navEl.getBoundingClientRect().height : 0;
}

if (navEl) {
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      navEl.classList.toggle("is-scrolled", window.scrollY > 24);
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function setMenu(open, { focus = false } = {}) {
  if (!toggle) return;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "סגירת תפריט" : "פתיחת תפריט");
  root.classList.toggle("nav-open", open);
  if (open && focus) {
    const first = menu && menu.querySelector("a");
    if (first) first.focus();
  }
}
if (toggle) {
  toggle.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true", { focus: true });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("nav-open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (root.classList.contains("nav-open") && navEl && !navEl.contains(e.target)) setMenu(false);
  });
  mq("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
}

// Active link highlighting
const navLinks = [...document.querySelectorAll(".nav__link[href^='#']")];
const linkFor = new Map();
for (const a of navLinks) {
  const target = document.getElementById(a.getAttribute("href").slice(1));
  if (target) linkFor.set(target, a);
}
if (linkFor.size && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const a = linkFor.get(e.target);
      if (!a) continue;
      if (e.isIntersecting) {
        navLinks.forEach((l) => { l.classList.remove("is-active"); l.removeAttribute("aria-current"); });
        a.classList.add("is-active");
        a.setAttribute("aria-current", "location");
      } else if (a.classList.contains("is-active")) {
        a.classList.remove("is-active");
        a.removeAttribute("aria-current");
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  linkFor.forEach((_, t) => io.observe(t));
}

// Smooth in-page anchors (Lenis when available, native otherwise) + focus move for a11y.
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target instanceof Element ? e.target.closest("a[href^='#']") : null;
  if (!a) return;
  const id = decodeURIComponent(a.getAttribute("href").slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  setMenu(false);
  scrollToTarget(target, id);
});

const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
async function scrollToTarget(target, id) {
  // Init all modules first: pins and lazy content change the page height (and each init
  // refreshes ScrollTrigger), so measuring before that would land in the wrong place.
  if (sections.some((s) => !loading.has(s))) {
    await Promise.all(sections.map(loadModule));
    await frame(); await frame();
    if (ScrollTrigger) { try { ScrollTrigger.refresh(); } catch (_) {} }
  }
  const go = (smooth) => {
    const offset = id === "main" ? 0 : -(navHeight() + 8);
    if (lenis) {
      lenis.scrollTo(target, { offset, duration: smooth ? 1.1 : 0, immediate: !smooth });
    } else {
      const y = target.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: Math.max(0, y), behavior: smooth && !reduced ? "smooth" : "auto" });
    }
  };
  go(true);
  // Late layout changes (pins, images, lazy modules) can move the target while scrolling: correct once.
  const settle = () => {
    const want = id === "main" ? 0 : navHeight() + 8;
    if (Math.abs(target.getBoundingClientRect().top - want) > 24) go(true);
  };
  if ("onscrollend" in window && !lenis) window.addEventListener("scrollend", () => setTimeout(settle, 120), { once: true });
  else setTimeout(settle, 1300);
  if (history.pushState) history.pushState(null, "", `#${id}`);
  if (!target.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
    target.setAttribute("tabindex", "-1");
  }
  target.focus({ preventScroll: true });
}

// Pause/resume Lenis with tab visibility to save battery.
document.addEventListener("visibilitychange", () => {
  if (!lenis) return;
  try { document.hidden ? lenis.stop() : lenis.start(); } catch (_) {}
});

// ---------- site chat (loaded on first use) ----------
{
  let chatApi = null;
  const openChat = async () => {
    if (!chatApi) {
      try { chatApi = (await import(`./modules/chat.js${VER}`)).mount(config); } catch (_) { chatApi = null; }
    }
    if (chatApi) chatApi.open();
  };
  document.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target.closest("[data-chat-open], .chat__fab") : null;
    if (!t) return;
    if (t.classList.contains("chat__fab") && chatApi) return; // the module handles its own button
    e.preventDefault();
    openChat();
  });
}
