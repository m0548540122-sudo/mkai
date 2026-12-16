// #story — "the night call": pinned 3-beat scroll scene (>=768px, full motion),
// stacked in-view reveals otherwise (narrow, reduced motion, lite, no GSAP).

const WIDE = '(min-width: 768px)';
const NARROW = '(max-width: 767.98px)';
const MISSED_TOTAL = 7;

export function init(section, ctx = {}) {
  const gsap = ctx.gsap || window.gsap;
  const ST = ctx.ScrollTrigger || window.ScrollTrigger;
  const reduced = !!ctx.reduced;
  const lite = !!ctx.lite;

  const $ = (s) => section.querySelector(s);
  const $$ = (s) => Array.from(section.querySelectorAll(s));

  const stage = $('.story__stage');
  const beats = $$('.story__beat');
  if (!stage || beats.length < 3) return () => {};
  const [b1, b2, b3] = beats;
  const countEl = $('.story__count');
  const rows = $$('.story__miss');
  const bars = $$('.story__wave rect');
  const hero = document.querySelector('#hero');
  const words = splitWords($$('.story__tline p'));

  /* ---------- live waveform (rAF only while beat 3 is on and visible) ---------- */
  const animWave = !reduced && bars.length > 0;
  let visible = false;
  let amp = 0;
  let target = 0;
  let raf = 0;
  let lastSend = 0;
  const t0 = performance.now();

  const setBars = (s) => bars.forEach((b) => { b.style.transform = `scaleY(${s})`; });
  const want = () => animWave && visible && !document.hidden && (target > 0 || amp > 0.01);
  const frame = (now) => {
    raf = 0;
    amp += (target - amp) * 0.07;
    const t = (now - t0) / 1000;
    // syllable-like envelope so it reads as speech, not a sine
    const env = 0.55 + 0.45 * Math.sin(t * 5.1) * Math.sin(t * 1.9 + 1.3);
    const n = bars.length;
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1);
      const bell = Math.pow(Math.sin(Math.PI * x), 0.7);
      const jitter = 0.5 + 0.5 * Math.sin(t * 8.7 + i * 0.61) * Math.cos(t * 3.3 - i * 0.27);
      const s = 0.06 + amp * bell * (0.22 + 0.78 * jitter) * env;
      bars[i].style.transform = `scaleY(${s.toFixed(3)})`;
    }
    if (hero && now - lastSend > 90) {
      lastSend = now;
      hero.dispatchEvent(new CustomEvent('mkai:voice', { detail: +(amp * env).toFixed(3) }));
    }
    if (want()) raf = requestAnimationFrame(frame);
  };
  const tick = () => { if (!raf && want()) raf = requestAnimationFrame(frame); };
  const setTarget = (v) => { if (target !== v) { target = v; tick(); } };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    section.classList.toggle('is-offscreen', !visible);
    tick();
  }, { rootMargin: '10% 0px' });
  io.observe(section);
  const onVis = () => tick();
  document.addEventListener('visibilitychange', onVis);

  /* ---------- stacked mode: simple in-view fades ---------- */
  const stacked = () => {
    section.classList.add('story--reveal');
    if (countEl) countEl.textContent = String(MISSED_TOTAL);
    if (animWave) setBars(0.06);
    const show = (el) => {
      el.classList.add('is-in');
      if (el === b3) setTarget(1);
    };
    let rio = null;
    if ('IntersectionObserver' in window) {
      rio = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          show(e.target);
          rio.unobserve(e.target);
        });
      }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
      beats.forEach((b) => rio.observe(b));
    } else {
      beats.forEach(show);
    }
    return () => {
      if (rio) rio.disconnect();
      section.classList.remove('story--reveal');
      beats.forEach((b) => b.classList.remove('is-in'));
      setTarget(0);
    };
  };

  /* ---------- pinned mode: one scrubbed timeline ---------- */
  const pinned = () => {
    section.classList.add('story--pinned');
    setBars(0.06);

    const q = (el, s) => Array.from(el.querySelectorAll(s));
    const b1Lines = q(b1, '.story__line');
    const b2Lines = q(b2, '.story__line');
    const b3Lines = q(b3, '.story__copy > *');
    const clock = $('.story__clock');
    const night = $('.story__night');
    const tally = $('.story__tally');
    const liveHead = $('.story__live-head');
    const wave = $('.story__wave');
    const tlines = q(b3, '.story__tline');
    const glow = $('.story__glow--aurora');

    gsap.set([b2, b3], { autoAlpha: 0 });
    gsap.set(rows, { autoAlpha: 0, x: 72 }); // RTL: enter from the right edge, travel left
    gsap.set(q(b3, '.story__who'), { autoAlpha: 0 });
    gsap.set(words.flat(), { autoAlpha: 0 });
    if (countEl) countEl.textContent = '1';

    let shown = 1;
    const counter = { v: 1 };
    const renderCount = () => {
      const n = Math.max(1, Math.min(MISSED_TOTAL, Math.round(counter.v)));
      if (n === shown || !countEl) return;
      shown = n;
      countEl.textContent = String(n);
      countEl.classList.remove('is-bump');
      void countEl.offsetWidth;
      countEl.classList.add('is-bump');
    };

    const B3_AT = 5.7;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=220%',
        pin: stage,
        scrub: 0.7,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: () => setTarget(tl.time() >= B3_AT ? 1 : 0),
      },
    });

    // Beat 1: hold on the ringing phone, clock breathes slightly closer
    tl.to(clock, { scale: 1.05, duration: 1.2 }, 0);

    // Beat 1 -> 2
    tl.to(b1Lines, { y: -56, autoAlpha: 0, stagger: 0.08, duration: 0.6, ease: 'power2.in' }, 1.1)
      .fromTo(night, { clipPath: 'inset(-40% -40% -40% -40%)' }, { clipPath: 'inset(-40% -40% 140% -40%)', duration: 0.8, ease: 'power3.inOut' }, 1.1)
      .set(b1, { autoAlpha: 0 }, 1.95)
      .set(b2, { autoAlpha: 1 }, 1.5)
      .from(b2Lines, { y: 56, autoAlpha: 0, duration: 0.7, ease: 'power3.out' }, 1.55)
      .fromTo(tally, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.out' }, 1.7);

    // Beat 2: missed calls stack up, counter climbs 1 -> 7
    rows.forEach((row, i) => {
      tl.to(row, { x: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' }, 1.9 + i * 0.48);
    });
    tl.to(counter, { v: MISSED_TOTAL, duration: (rows.length - 1) * 0.48, onUpdate: renderCount }, 2.05);

    // Beat 2 -> 3: the scene warms
    const out2 = 5.25;
    tl.to(b2, { y: -56, autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, out2)
      .set(b3, { autoAlpha: 1 }, out2 + 0.4)
      .fromTo(glow, { opacity: 0 }, { opacity: 0.9, duration: 1.2 }, out2 + 0.2)
      .from(b3Lines, { y: 56, autoAlpha: 0, stagger: 0.12, duration: 0.7, ease: 'power3.out' }, out2 + 0.45)
      .fromTo(liveHead, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.out' }, out2 + 0.5)
      .fromTo(wave, { autoAlpha: 0, scaleY: 0.2 }, { autoAlpha: 1, scaleY: 1, duration: 0.6, ease: 'power3.out' }, out2 + 0.6);

    // Transcript types in word by word (never by letter: Hebrew)
    let at = out2 + 1.2;
    tlines.forEach((line, i) => {
      const who = line.querySelector('.story__who');
      tl.to(who, { autoAlpha: 1, duration: 0.15 }, at);
      const w = words[i] || [];
      tl.to(w, { autoAlpha: 1, duration: 0.04, stagger: 0.075 }, at + 0.1);
      at += 0.25 + w.length * 0.075 + 0.25;
    });
    tl.to({}, { duration: 0.8 }); // hold the answer before the pin releases

    return () => {
      section.classList.remove('story--pinned');
      if (countEl) countEl.textContent = String(MISSED_TOTAL);
      countEl?.classList.remove('is-bump');
      setTarget(0);
    };
  };

  let mm = null;
  let stackedCleanup = null;
  if (gsap && ST && !reduced && !lite) {
    gsap.registerPlugin(ST);
    mm = gsap.matchMedia();
    mm.add({ wide: WIDE, narrow: NARROW }, (c) => (c.conditions.wide ? pinned() : stacked()));
  } else {
    stackedCleanup = stacked();
  }

  return () => {
    if (mm) mm.revert();
    if (stackedCleanup) stackedCleanup();
    io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    bars.forEach((b) => { b.style.transform = ''; });
    section.classList.remove('is-offscreen');
  };
}

// Wrap each word of each paragraph in a span (bdi runs stay whole). Returns words per paragraph.
function splitWords(paras) {
  let w = 0;
  return paras.map((p) => {
    if (p.dataset.split) return Array.from(p.querySelectorAll('.story__w'));
    p.dataset.split = '1';
    const out = [];
    Array.from(p.childNodes).forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
          const s = document.createElement('span');
          s.className = 'story__w';
          s.textContent = tok;
          frag.appendChild(s);
          out.push(s);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1) {
        node.classList.add('story__w');
        out.push(node);
      }
    });
    out.forEach((s) => s.style.setProperty('--w', String(w++)));
    return out;
  });
}
