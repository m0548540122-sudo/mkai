# MKAI redesign 2026-12 — adapted skill + plan (source of truth for every builder)

Research inputs: /mnt/project-files/mkai-site/research/{skills,motion,hebrew-netfree,images}.md

## A. Adapted skill: "world-class Hebrew site" (merged + improved)
Merged from impeccable, taste-skill, ui-ux-pro-max, vercel web-design-guidelines, Anthropic frontend-design, agency-agents. Improved where they are silent: Hebrew typography, RTL motion, NetFree, Haredi audience.
1. Hebrew-first: `<html lang="he" dir="rtl">`; logical CSS only (margin-inline, inset-inline-start, padding-block). Numbers, phones, prices: `<bdi dir="ltr">` / `unicode-bidi:isolate`.
2. Split Hebrew text by WORDS or LINES only, never letters (niqqud + final letters break). aria-label on the full sentence, aria-hidden on spans.
3. GSAP `x` does not flip in RTL: anything that "moves forward" moves toward the LEFT (negative x). Horizontal scroll origin = right edge.
4. One authored signature moment (the voice-aurora hero) + one second moment (night-call scroll story). No identical fade on every section.
5. Motion: transform / opacity / clip-path only; ease `expo.out` / `power3.out`; interruptible; never `transition: all`.
6. `prefers-reduced-motion`: no pin, no scrub, no parallax, no shader loop (static frame); fades only.
7. Lite mode (deviceMemory<=4 or cores<=4 or frame>24ms for 2s): DPR 1, no shader animation, no Lenis.
8. NetFree/Haredi: self-host everything (no CDNs, no Google Fonts), NO people / faces / women in any image, no autoplay video, every visual has a static fallback; site must be beautiful with JS off.
9. Dark base tinted, never #000; body text contrast >= 4.5:1, large >= 3:1; secondary text tinted from hue (not grey).
10. Bans: ALL-CAPS eyebrows/kickers, gradient text, decorative glassmorphism, emoji as icons, identical icon-title-text card grids, 3D tilt on cards, carousels, arrows appended to CTA text, nested cards, one-sided colour bars.
11. Section numbering ONLY for the real 4-step process.
12. Type: display Rubik 800/700, body Heebo 300/400/500 (self-hosted woff2, hebrew+latin). Body 17-18px, measure 60-70ch, display max ~6rem, tracking >= -0.03em, more space above headings than below.
13. Icons: inline SVG, one stroke weight (1.75), aria-hidden; icon-only buttons have aria-label.
14. Hover: link cards lift 2px; image zoom 1.03 inside frame; buttons step on hover, press on active. Magnetic CTA only on pointer:fine.
15. Touch targets >= 44px; focus-visible ring always visible (amber 2px + offset); skip link.
16. Copy: verbs on buttons ("חייגו לדמו", "שלחו פרטים"); never invent stats, reviews, clients, addresses, prices, registration. Business is a one-person independent builder (don't claim agency/team size).
17. Privacy: NO owner name, NO personal phone. Contact = business line 077-222-3836 + form. (config.js `showOwner:false`).
18. Perf: first-load JS < ~150 KB gz; lazy-import heavy modules on idle/visibility; pause canvases offscreen & when tab hidden; preload only fonts used above the fold; CLS < 0.1 (reserve sizes).
19. A11y (IS 5568 = WCAG 2.1 AA): one H1, landmarks, labelled form fields, inline errors, aria-live for status, accessibility statement linked in footer, usable at 200% zoom.
20. Verify in a real browser at 390, 768, 1024, 1440 (and reduced-motion, JS-off) before calling anything done.

## B. Concept: "הקו שלא ישן" (the line that never sleeps)
Night. A business phone rings at 02:14. Nobody answers... until MKAI does. Visual world: midnight sky + aurora light (Moti loves the polar-aurora look) shaped like a living voice wave. Warm amber = a human phone call / CTA.

Palette (tokens in css/tokens.css): ink #070A14 bg, night #0C1124 surface, deep #131A36 raised, aurora #5CF2B5 (signal), violet #8F7CFF, ice #7FD8FF, amber #FFB547 (CTA only), text #EEF1FF, muted #AEB6DC (on ink >= 7:1), line rgba(174,182,220,.14).

## C. Page map (section ids = module names)
1. `#hero` (module hero) — full-viewport WebGL voice-aurora orb (raw WebGL, no lib) reacting to pointer + to a "voice" amplitude. H1 "כל שיחה נענית. גם ב־2 בלילה." Sub: "מוקדן AI שעונה לטלפון של העסק שלכם בעברית טבעית, 24/7. בשיחה רגילה מכל טלפון, גם כשר." CTA amber "חייגו לדמו 077-222-3836" (tel:+972772223836) + ghost "שמעו שיחה לדוגמה" (#call). Static CSS aurora fallback.
2. `#story` (module story) — pinned scroll scene, 3 beats: clock 02:14 + ringing phone + missed-call counter climbing; "כל שיחה שלא נענתה = לקוח שהלך למתחרה"; then MKAI answers: waveform + first line of transcript. Mobile/reduced-motion: stacked, no pin.
3. `#call` (module call-sim) — interactive call simulator: tabs for business type (מספרה, מרפאה, מסעדה, חנות) -> phone mock plays a scripted Hebrew call bubble-by-bubble with live waveform; button "השמיעו בקול" uses speechSynthesis he-IL if available (hidden if not). Ends with the owner's summary card ("סיכום שיחה נשלח לבעל העסק").
4. `#kosher` (module keypad) — "גם בטלפון כשר. בלי אינטרנט." Interactive IVR keypad (DTMF tones via WebAudio, real dual-tone freqs) — press 1/2/3/0 to see what the line says. Image slot img/kosher-phone.webp (Nano Banana, optional).
5. `#services` (module services) — 9 services as an editorial bento: phone receptionist hero tile, Yemot lines tile, then 7 smaller tiles; each with SVG icon + optional image slot img/svc-<key>.webp. No identical grid: varied spans.
6. `#calc` (module calculator) — missed-call cost calculator: sliders (calls/day missed, % that become customers, average deal ₪) -> animated monthly loss. Visitor's own numbers only; no claims.
7. `#process` — 4 real steps (numbered allowed): שיחת היכרות קצרה -> בונים לפי העסק שלכם -> בודקים יחד -> עולים לאוויר ומלווים. SVG path draws on scroll.
8. `#cobbler` — "האתר הזה הוא הדוגמה": short line + toggle "הצג שלד" that outlines the page grid (X-ray mode) for fun. 
9. `#faq` — accordion (details/summary), 6 Q&As from current site, owner-name-free.
10. `#contact` — giant kinetic phone number 077-222-3836, form (name, phone, business type, message) -> if no endpoint: opens tel: link with toast; privacy note + link privacy.html.
Footer: MKAI, נגישות (accessibility.html), פרטיות (privacy.html), © 2026.

## D. Files & contract (modular: each module = own JS + own CSS)
- index.html (B1) — all content, semantic, works with JS off. Each section `<section id="x" data-module="x">`.
- css/tokens.css (given), css/base.css (B1), css/sections/<module>.css (owner of module).
- js/main.js (B1): Lenis + GSAP ScrollTrigger setup, `ctx = {gsap, ScrollTrigger, lenis, reduced, lite, rtlSign:-1}` exported via `window.MKAI` and dynamic import of `./modules/<name>.js` -> `export function init(sectionEl, ctx)` when section nears viewport (IntersectionObserver rootMargin 50%). Hero inits immediately.
- js/config.js: brand, demoLine, demoLineIntl, leadEndpoint:"", showOwner:false.
- vendor/: gsap.min.js, ScrollTrigger.min.js, SplitText.min.js, lenis.min.js as ES modules or UMD globals (B1 decides, documents in README).
- fonts/: Rubik 700/800 + Heebo 300/400/500 woff2 (hebrew + latin subsets) + css/fonts.css.
- img/: optional generated images; every `<img>` has width/height, loading=lazy (except hero), alt.
- Keep: llms.txt, llms-full.txt, sitemap.xml, robots.txt, privacy.html, accessibility.html, 404.html, v2/, directions/. Update llms*.txt + JSON-LD to remove owner name/personal phone.

## E. Build + verify
Builders in parallel (one module each, write only own files). Then a fresh verifier: Playwright screenshots 1440/390, reduced-motion, JS-off, console errors, Lighthouse-ish checks, against section A; fixes; then images via Gemini on Moti's Chrome; then preview link to Moti. Nothing goes live (push to main) without Moti's word.
