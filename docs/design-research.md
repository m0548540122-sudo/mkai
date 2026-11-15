# MKAI: how AI designs vs. how senior designers design

Sources at the bottom. The "AI tells" come from catalogs of anti-patterns (Hallmark, Fountain Institute, Show HN analysis). The "senior designer" column is the professional consensus: restraint, a system, typography.

## Why AI designs like this
A model returns the **statistical average** of what it has seen. On the web since 2019 that average is Tailwind's default palette (purple/indigo), Inter, and a template of a centered hero plus 3 cards. So "what AI does" is what *everyone* did, which is exactly what makes it forgettable.

## Comparison table

| Topic | What AI does (slop) | What a senior designer does | What we do in MKAI |
|---|---|---|---|
| Color | Purple→cyan gradient, aurora blobs, neon glow | One anchor hue, a "color budget": color only = meaning | Warm off-white + near-black ink + **one** green (active call). No gradients |
| Black/white | Pure #000 / #fff | Tinted toward the brand hue | `#141413` ink, `#FAFAF7` background |
| Fonts | Inter/Heebo everywhere, gradient headlines | Distinctive display face + refined body face, weight carries hierarchy | IBM Plex Sans Hebrew (body) + a sharp display weight, solid headlines |
| Hero | Full-screen, centered, generic slogan | Sized to the content, aligned to one side, a real sentence | Right-aligned (RTL), a specific promise, live demo beside it |
| Grid | 3 equal cards with an icon tile on top | Uneven columns, a deliberate break of the grid | Asymmetric 7/5 grid, a list instead of cards |
| Containers | Cards inside cards | One containment layer; spacing and grouping replace boxes | Separators of hairlines and whitespace, no boxes |
| Icons | Emoji / mixed icon sets in circles | One library, or no icons at all | No icons in the services list; Lucide only where functional |
| Motion | Everything rises on scroll, bounce/elastic, particles | One orchestrated moment, exponential ease-out | One moment: the live call. Everything else static |
| Section headings | An "eyebrow" above every section | Only where there's real numbering | Numbering 01–04 only in "how it works" |
| Rhythm | Equal padding in every section | Varied rhythm: tension and release | Large spacing scale, non-uniform |
| Content | Invented numbers, "John Doe", "Acme" | Real numbers or a clear placeholder | Only true facts; testimonials = placeholder until real ones exist |
| UI imagery | Drawn mockup of fake UI | Real screenshots with minimal framing | Real recording/transcript of the demo line |
| Typography details | Straight quotes, `...`, `--` | Curly quotes, ellipsis, em dash | We check during QA |

## Rules (the checklist before every screenshot)
1. Is there a gradient? → remove it.
2. More than one accent color? → remove the extras.
3. Is anything centered without a reason? → align it.
4. A box inside a box? → leave one.
5. Does an icon add information? If not → delete it.
6. Does each animation explain something? If not → delete it.
7. Could the sentence appear on any AI site? → rewrite it specifically.
8. Is every number true?

## Sources
- [Hallmark — catalog of 40+ AI tells](https://instagit.com/Nutlope/hallmark/hallmark-anti-patterns-detected/)
- [Why your AI builds the same purple site](https://scour.ing/@emschwartz/p/https://prg.sh/ramblings/Why-Your-AI-Keeps-Building-the-Same-Purple-Gradient-Website)
- [7 Tells that a UI is AI-Generated](https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated)
- [Scoring Show HN for AI design patterns](https://adriankrebs.ch/blog/design-slop/)
- [What good web design looks like in 2026](https://rubberduckers.co.uk/good-web-design-2026/)
- [Envato — the return of visual personality](https://elements.envato.com/learn/web-design-trends)
