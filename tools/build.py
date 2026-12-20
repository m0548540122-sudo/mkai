#!/usr/bin/env python3
"""Assemble index.html from src/index.src.html + sections/*.html partials.

Usage (from anywhere):  python3 tools/build.py
Each line like  <!-- @include sections/hero.html -->  is replaced by that file.
A missing partial keeps a comment in the output and prints a warning.
Python standard library only.
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "index.src.html"
OUT = ROOT / "index.html"
INCLUDE = re.compile(r"^([ \t]*)<!--\s*@include\s+([\w./-]+)\s*-->[ \t]*$", re.M)


CSS_LINK = re.compile(r'^[ \t]*<link rel="stylesheet" href="(css/[\w./-]+\.css)">[ \t]*\n', re.M)
SCRIPT_SRC = re.compile(r'(<script[^>]*\ssrc=")((?:vendor|js)/[\w./-]+\.js)(")')


def bundle_and_version(html: str) -> str:
    """One CSS file instead of many (fewer requests on slow lines) and a version
    stamp on CSS/JS URLs, so a browser never mixes an old page with new files."""
    files = CSS_LINK.findall(html)
    def read(f: str) -> str:
        text = (ROOT / f).read_text(encoding="utf-8")
        if f.startswith("css/sections/"):  # paths were relative to css/sections/, now to css/
            text = text.replace('url("../../', 'url("../')
        return f"/* {f} */\n{text}\n"

    css = "".join(read(f) for f in files)
    (ROOT / "css" / "site.css").write_text(css, encoding="utf-8")
    h = hashlib.sha256(css.encode("utf-8"))
    for js in sorted((ROOT / "js").rglob("*.js")):
        h.update(js.read_bytes())
    ver = h.hexdigest()[:10]
    first = True

    # The CSS goes inside the page itself: on a slow mobile line every extra
    # file costs a round trip before anything can be drawn. css/site.css is
    # still written for other pages and for reading.
    inline = css.replace('url("../', 'url("').replace("</style", "<\\/style")
    preload = "".join(f'  <link rel="modulepreload" href="{u}">\n' for u in early_modules(ver))

    def one(m: re.Match) -> str:
        nonlocal first
        if first:
            first = False
            return f"  <style>\n{inline}  </style>\n{preload}"
        return ""

    html = CSS_LINK.sub(one, html)
    return SCRIPT_SRC.sub(lambda m: f"{m.group(1)}{m.group(2)}?v={ver}{m.group(3)}", html)


def early_modules(ver: str) -> list:
    """JS the first screen needs, fetched in parallel instead of one after another.
    URLs must match the import exactly: modules imported with a plain path
    (config.js, hero-shader.js) carry no version stamp."""
    return [
        f"js/main.js?v={ver}",
        "js/config.js",
        f"js/modules/hero.js?v={ver}",
        "js/modules/hero-shader.js",
    ]


def main() -> int:
    html = SRC.read_text(encoding="utf-8")
    missing = []

    def repl(m: re.Match) -> str:
        indent, rel = m.group(1), m.group(2)
        path = (ROOT / rel).resolve()
        if ROOT not in path.parents or not path.is_file():
            missing.append(rel)
            return f"{indent}<!-- @include missing: {rel} -->"
        body = path.read_text(encoding="utf-8").strip("\n")
        return f"{indent}<!-- {rel} -->\n{body}\n{indent}<!-- /{rel} -->"

    out = INCLUDE.sub(repl, html)
    out = bundle_and_version(out)
    OUT.write_text(out, encoding="utf-8")
    for rel in missing:
        print(f"warning: missing partial {rel}", file=sys.stderr)
    print(f"built {OUT.relative_to(ROOT)} ({len(out.encode('utf-8')):,} bytes, {len(missing)} missing)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
