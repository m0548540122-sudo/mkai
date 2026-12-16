# Build contract (all builders) — read with docs/REDESIGN-PLAN.md and css/tokens.css

Repo root: /home/user/m0548540122-sudo/mkai (branch redesign-2026-12). Do NOT git commit/push. Write ONLY the files you own.

## Page assembly (modular, no framework)
- src/index.src.html (owner B1) holds <head>, nav, footer and lines like `<!-- @include sections/hero.html -->`.
- tools/build.py (B1) inlines each sections/<id>.html into index.html. Run: `python3 tools/build.py`.
- Each section partial is ONE `<section id="<id>" data-module="<module>" class="<id>" aria-labelledby="<id>-title">` with real Hebrew content that reads well with JS OFF. JS only enhances.
- Section order: hero, story, call, kosher, services, calc, process, cobbler, faq, contact.

## CSS
- css/tokens.css (given, read it; use only its variables, no raw hex except inside shaders).
- css/base.css (B1) provides: reset, body, .wrap (max-width var(--maxw), padding-inline var(--gutter)), .section (padding-block var(--section-pad)), .section__head, .h2 (Rubik 800, --fs-h2), .lead (muted, --fs-body, max-width var(--measure)), .btn, .btn--amber, .btn--ghost, .visually-hidden, :focus-visible ring, .ltr (direction:ltr; unicode-bidi:isolate). Do not redefine these.
- Your section CSS: css/sections/<id>.css, every selector scoped under `.<id>` (e.g. `.hero ...`). All are linked in <head> by B1: nav, hero, story, call, kosher, services, calc, process, cobbler, faq, contact, footer.
- Logical properties only (inline/block). Mobile-first; check 390px and 1440px.

## JS
- Libraries are UMD globals loaded before main.js: window.gsap, window.ScrollTrigger, window.SplitText, window.Lenis.
- js/main.js (B1) lazily imports `./modules/<data-module>.js` when the section is near the viewport and calls `init(sectionEl, ctx)`.
- ctx = { gsap, ScrollTrigger, SplitText, lenis /*may be null*/, reduced /*bool prefers-reduced-motion*/, lite /*bool weak device*/, config /*js/config.js export*/, onVisible(el, cb) /*IntersectionObserver helper: cb(isVisible)*/ }.
- Module shape: `export function init(section, ctx) { ...; return () => {/* cleanup */} }`. No globals, no console noise, no errors.
- reduced=true: no pin/scrub/loops, static final state. lite=true: no WebGL loop (static frame), no pin.
- RTL: "forward" motion goes to the LEFT (negative x). Split Hebrew by words/lines only, never characters.
- Pause rAF loops when section offscreen or document.hidden.

## Content rules
- Hebrew, short, confident, warm. No invented numbers, clients, reviews, awards, addresses, prices, team size. No owner name, no personal phone. Business line only: 077-222-3836 (tel:+972772223836), wrap in <bdi dir="ltr"> or .ltr.
- No emoji, no ALL-CAPS eyebrows, no gradient text, no glassmorphism decor, no identical card grids, no carousels, no 3D tilt.
- Images: no people/faces/hands. Optional slots img/<name>.webp may not exist yet: design must look complete without them (use CSS/SVG art); if you add an <img>, give width/height, alt, loading="lazy", and hide gracefully on error.

## Self-check before you return
`node --check` each JS file you wrote; make sure your partial is valid HTML; if B1's build exists, run `python3 tools/build.py` and screenshot your section with Playwright (chromium.launch(), viewport 1440x900 and 390x844, deviceScaleFactor 1) to /tmp/shots-<id>-*.png and LOOK at them; fix what looks off. Return: files written, what works, what you could not verify (max 12 lines).
