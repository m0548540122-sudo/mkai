# Third-party code in vendor/ (self-hosted, no CDN)

| File | Package | Version | License |
|---|---|---|---|
| gsap.min.js, ScrollTrigger.min.js, SplitText.min.js | gsap (npm) | 3.15.1 | GSAP Standard "no charge" license: https://gsap.com/standard-license (free for commercial use, incl. all bonus plugins since 3.13) |
| lenis.min.js | lenis (npm) | 1.3.30 | MIT, see LICENSE-lenis.txt |

All files are the UMD builds from each package's `dist/` folder, loaded with `defer` before `js/main.js`.
They expose window.gsap, window.ScrollTrigger, window.SplitText, window.Lenis.

Fonts (fonts/) come from Fontsource 5.3.1 (Rubik, Heebo), SIL Open Font License 1.1, see fonts/LICENSE-OFL.txt.
