#!/usr/bin/env python3
"""Assemble index.html from src/index.src.html + sections/*.html partials.

Usage (from anywhere):  python3 tools/build.py
Each line like  <!-- @include sections/hero.html -->  is replaced by that file.
A missing partial keeps a comment in the output and prints a warning.
Python standard library only.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "index.src.html"
OUT = ROOT / "index.html"
INCLUDE = re.compile(r"^([ \t]*)<!--\s*@include\s+([\w./-]+)\s*-->[ \t]*$", re.M)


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
    OUT.write_text(out, encoding="utf-8")
    for rel in missing:
        print(f"warning: missing partial {rel}", file=sys.stderr)
    print(f"built {OUT.relative_to(ROOT)} ({len(out.encode('utf-8')):,} bytes, {len(missing)} missing)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
