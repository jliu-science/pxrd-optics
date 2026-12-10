"""Build the standalone Generic preview into _generic/.

The Generic preview contains only the general optics pages and the generic calculator.
The instrument reference calculator (calculator.html, app.js, assets/mask-calc.js) is not copied, every
<!--model-->...<!--/model--> block is removed, <!--generic-only ... --> blocks are unwrapped,
and the build fails if any instrument name or instrument parameter is left in the output.

    py tools/build_generic.py
"""
from __future__ import annotations

import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_generic"
PAGES = ["index.html", "soller.html", "divergent-slit.html", "slits.html", "training.html",
         "beam-geometry.html", "generic.html"]
FILES = ["divergent-slit.js", "slits.js", "generic.js", "assets/look.css", "assets/ui.js", "assets/suite-drawer.js", ".nojekyll"]
# Instrument names and parameters that must not reach the Generic preview
DENY = ["Empyrean", "iCore", "dCore", "MultiCore", "Panalytical", "Malvern", "Anton Paar", "XRDynamic",
        "PASS", "Data Collector", "PDSCalc", "171.5", "242.4", "0.61°", "13.7", "calculator.html",
        "anton-paar", "app.js", "mask-calc", "-class"]

MODEL = re.compile(r"<!--model-->.*?<!--/model-->", re.S)
GENERIC_ONLY = re.compile(r"<!--generic-only\s(.*?)\s?-->", re.S)


def main() -> int:
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for rel in PAGES:
        html = (ROOT / rel).read_text(encoding="utf-8")
        html = GENERIC_ONLY.sub(lambda m: m.group(1), MODEL.sub("", html))
        (OUT / rel).write_text(html, encoding="utf-8", newline="")
    for rel in FILES:
        (OUT / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / rel, OUT / rel)

    problems = []
    for path in sorted(p for p in OUT.rglob("*") if p.is_file()):
        text = path.read_text(encoding="utf-8")
        for word in DENY + ["<!--model", "<!--/model"]:
            for m in re.finditer(re.escape(word), text):
                line = text.count("\n", 0, m.start()) + 1
                problems.append(f"{path.relative_to(OUT)}:{line}: '{word}'")
    if problems:
        print("Generic preview still contains instrument material:\n  " + "\n  ".join(problems))
        return 1
    print(f"Built {OUT} ({len(PAGES)} pages, no instrument material found)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
