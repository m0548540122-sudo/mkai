// MKAI hero — voice-aurora orb, entrance, scroll drift, live voice line.
// Other modules can drive the orb:  heroSection.dispatchEvent(new CustomEvent('mkai:voice', { detail: 0..1 }))
import { createAurora } from './hero-shader.js';

const clamp01 = (n) => Math.min(1, Math.max(0, Number(n) || 0));
const WAVE_W = 200, WAVE_H = 32, WAVE_N = 40;

// syllable-like envelope so a steady level reads as speech, not a flat glow
function syllable(t) {
  const a = Math.abs(Math.sin(t * 8.6) * Math.sin(t * 3.1 + 1.3));
  const b = 0.5 + 0.5 * Math.sin(t * 1.7 + Math.sin(t * 0.9) * 2.0);
  return 0.3 + 0.7 * Math.min(1, a * 0.8 + b * 0.35);
}

export function init(section, ctx = {}) {
  const { gsap, ScrollTrigger, SplitText } = ctx;
  const reduced = !!ctx.reduced;
  const lite = !!ctx.lite;
  const animate = !reduced && !lite;

  const stage = section.querySelector('.hero__stage');
  const canvas = section.querySelector('.hero__canvas');
  const title = section.querySelector('.hero__title');
  const sub = section.querySelector('.hero__sub');
  const ctas = section.querySelector('.hero__ctas');
  const voiceRow = section.querySelector('.hero__voice');
  const wavePath = section.querySelector('.hero__wave-path');
  const cue = section.querySelector('.hero__cue');
  const amber = section.querySelector('.btn--amber');

  const cleanups = [];
  const on = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    cleanups.push(() => el.removeEventListener(type, fn, opts));
  };

  const state = {
    time: 7.3, intro: animate ? 0 : 1, scroll: 0,
    level: 0, ext: 0, hover: 0, hello: 0,
    center: [0, 0], radius: 0.3, pointer: [0, 0], target: [0, 0],
  };
  const uniforms = { time: 0, center: state.center, radius: 0.3, pointer: state.pointer, voice: 0, intro: 1, scroll: 0 };

  // ---- WebGL ----
  let aurora = canvas ? createAurora(canvas) : null;
  let lost = false;
  if (aurora) section.classList.add('is-gl');

  const dprCap = lite ? 1 : 1.5;
  const budget = animate ? 1.25e6 : 2.2e6; // drawn-pixel cap (static frame can afford more)
  let cssW = 1, cssH = 1;

  function layout() {
    cssW = stage.clientWidth || window.innerWidth;
    cssH = stage.clientHeight || window.innerHeight;
    const aspect = cssW / cssH;
    const wide = cssW >= 900 && aspect > 1.05;
    // orb weighted to the left/centre on desktop (text holds the RTL start = right), top-centre on mobile
    const cx = wide ? cssW * 0.29 : cssW * 0.5;
    const cy = wide ? cssH * 0.5 : cssH * 0.24;
    state.center[0] = (cx - cssW / 2) / cssH;
    state.center[1] = (cssH / 2 - cy) / cssH;
    state.radius = wide ? Math.min(0.28, (cssW * 0.2) / cssH) : Math.min(0.19, (cssW * 0.34) / cssH);
    if (!pointerSeen) {
      state.target[0] = state.pointer[0] = state.center[0];
      state.target[1] = state.pointer[1] = state.center[1];
    }
    if (aurora) aurora.resize(cssW, cssH, Math.min(window.devicePixelRatio || 1, dprCap), budget);
  }

  function draw(voice) {
    if (!aurora || lost) return;
    uniforms.time = state.time;
    uniforms.radius = state.radius;
    uniforms.voice = voice;
    uniforms.intro = state.intro;
    uniforms.scroll = state.scroll;
    aurora.render(uniforms);
  }

  // ---- live voice line (SVG) ----
  function drawWave(voice, t) {
    if (!wavePath) return;
    const amp = 2.2 + voice * 11;
    let d = '';
    for (let i = 0; i <= WAVE_N; i++) {
      const k = i / WAVE_N;
      const env = Math.sin(Math.PI * k);
      const y = WAVE_H / 2 + env * amp * (0.62 * Math.sin(i * 0.85 - t * 5.2) + 0.38 * Math.sin(i * 2.1 + t * 7.4));
      d += (i ? 'L' : 'M') + (k * WAVE_W).toFixed(1) + ' ' + y.toFixed(2);
    }
    wavePath.setAttribute('d', d);
  }

  // ---- pointer (lerped in the loop) ----
  let pointerSeen = false;
  if (animate) {
    on(window, 'pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      if (e.clientY > r.bottom || e.clientY < r.top) return;
      pointerSeen = true;
      state.target[0] = (e.clientX - r.left - r.width / 2) / r.height;
      state.target[1] = (r.height / 2 - (e.clientY - r.top)) / r.height;
    }, { passive: true });
  }

  // ---- voice API + CTA hover ----
  on(section, 'mkai:voice', (e) => { state.ext = clamp01(e.detail); schedule(); });
  const hoverOn = () => { state.hover = 0.7; schedule(); };
  const hoverOff = () => { state.hover = 0; };
  on(amber, 'pointerenter', hoverOn);
  on(amber, 'pointerleave', hoverOff);
  on(amber, 'focus', hoverOn);
  on(amber, 'blur', hoverOff);

  // ---- loop ----
  let raf = 0, last = 0, visible = true, running = animate;
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    state.time += dt;
    const kp = 1 - Math.exp(-dt * 2.6);
    state.pointer[0] += (state.target[0] - state.pointer[0]) * kp;
    state.pointer[1] += (state.target[1] - state.pointer[1]) * kp;
    const goal = Math.max(state.ext, state.hover, state.hello);
    const kv = 1 - Math.exp(-dt * (goal > state.level ? 9 : 2.8));
    state.level += (goal - state.level) * kv;
    const voice = state.level * syllable(state.time);
    draw(voice);
    drawWave(voice, state.time);
    schedule();
  }
  const rafLoop = (now) => frame(now);
  function schedule() {
    if (raf || !running || !visible || document.hidden) return;
    raf = requestAnimationFrame(rafLoop);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  function staticFrame() {
    draw(0);
    drawWave(0, state.time);
  }

  layout();
  if (animate) schedule(); else staticFrame();

  // resize
  let rzT = 0;
  const onResize = () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => { layout(); if (!animate) staticFrame(); }, 120);
  };
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(onResize);
    ro.observe(stage);
    cleanups.push(() => ro.disconnect());
  } else on(window, 'resize', onResize);
  cleanups.push(() => clearTimeout(rzT));

  // pause offscreen / hidden
  const setVisible = (v) => { visible = !!v; if (visible) { last = 0; schedule(); } else stop(); };
  if (typeof ctx.onVisible === 'function') {
    const off = ctx.onVisible(section, setVisible);
    if (typeof off === 'function') cleanups.push(off);
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => setVisible(es[0].isIntersecting));
    io.observe(section);
    cleanups.push(() => io.disconnect());
  }
  on(document, 'visibilitychange', () => { if (document.hidden) stop(); else { last = 0; schedule(); } });

  // context loss: stop and fall back to the CSS aurora
  on(canvas, 'webglcontextlost', () => {
    lost = true; running = false; stop();
    section.classList.remove('is-gl');
  });

  // ---- entrance (once) ----
  let tl = null, split = null, scrollTw = null;
  if (gsap && !reduced) {
    const items = [sub, ctas, voiceRow].filter(Boolean);
    gsap.set(title, { autoAlpha: 0 });
    gsap.set(items, { autoAlpha: 0, y: 26 });
    if (cue) gsap.set(cue, { autoAlpha: 0 });

    const start = () => {
      if (!section.isConnected) return;
      tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      if (aurora && animate) {
        tl.fromTo(state, { intro: 0 }, { intro: 1, duration: 2.8, ease: 'power2.out' }, 0);
        // a short "hello": two syllables of light
        tl.to(state, { hello: 0.85, duration: 0.35, ease: 'power2.out' }, 1.0)
          .to(state, { hello: 0.15, duration: 0.25, ease: 'power1.in' }, 1.38)
          .to(state, { hello: 0.75, duration: 0.3, ease: 'power2.out' }, 1.65)
          .to(state, { hello: 0, duration: 1.1, ease: 'power2.in' }, 2.0);
      }
      tl.fromTo(stage, { scale: 1.07 }, { scale: 1, duration: 3.0, clearProps: 'scale' }, 0);
      gsap.set(title, { autoAlpha: 1 });
      if (SplitText && title) {
        split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'hero__line' });
        tl.from(split.lines, { yPercent: 115, duration: 1.5, stagger: 0.13 }, 0.2);
      } else if (title) {
        tl.from(title, { y: 30, autoAlpha: 0, duration: 1.4 }, 0.2);
      }
      tl.to(items, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1, clearProps: 'transform' }, 0.75);
      if (cue) tl.to(cue, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 1.6);
      tl.eventCallback('onComplete', () => { if (split) { split.revert(); split = null; } });
    };
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 700))]).then(start);
  }

  // ---- scroll: the orb drifts up and dims as you leave ----
  if (gsap && ScrollTrigger && !reduced) {
    scrollTw = gsap.timeline({
      scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
    });
    scrollTw.to(state, { scroll: 1, ease: 'none' }, 0)
      .to(stage, { yPercent: 16, opacity: 0.35, ease: 'none' }, 0);
  }

  return () => {
    running = false;
    stop();
    cleanups.forEach((fn) => fn());
    if (tl) tl.kill();
    if (split) split.revert();
    if (scrollTw) { if (scrollTw.scrollTrigger) scrollTw.scrollTrigger.kill(); scrollTw.kill(); }
    if (aurora) aurora.destroy();
    aurora = null;
    section.classList.remove('is-gl');
  };
}
