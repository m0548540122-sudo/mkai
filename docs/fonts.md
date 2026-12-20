# Fonts

Four variable woff2 files from Fontsource 5.3.1 (`@fontsource-variable/heebo`, `@fontsource-variable/rubik`), SIL OFL 1.1.
Made smaller with fontTools (`pip install fonttools brotli`):

```
fonttools varLib.instancer <src>/heebo-latin-wght-normal.woff2 wght=300:500 -o heebo-latin.ttf
pyftsubset heebo-latin.ttf --unicodes="U+0020-007E,U+00A0,U+00A9,U+00B7,U+00D7,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2190-2193" \
  --layout-features='kern,liga,calt,mark,mkmk,ccmp,locl' --no-hinting --flavor=woff2 --output-file=fonts/heebo-latin-wght.woff2
```

Hebrew files: same, with the Fontsource Hebrew unicode-range and `--layout-features='*'`.
Rubik uses wght=700:800. If the site starts using a new weight or a new Latin character, rebuild the file and update `css/fonts.css`.
