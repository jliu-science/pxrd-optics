"""Build the standalone Generic preview into _generic/.

The Generic preview contains only the general optics pages and the generic calculator.
The instrument reference calculator (calculator.html, app.js, assets/mask-calc.js) is not copied, every
<!--model-->...<!--/model--> block is removed, <!--generic-only ... --> blocks are unwrapped,
and the build fails if any instrument name or instrument parameter is left in the output.

    py tools/build_generic.py
    py tools/build_generic.py --into D:/Projects/PXRD/beam-geometry-lab

--into also copies the result into a separate repository folder, replacing everything there except .git.
The Generic preview gets its own README.md and an all-rights-reserved LICENSE from tools/generic/.
"""
from __future__ import annotations

import argparse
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
        "anton-paar", "app.js", "mask-calc", "-class", "github.com/jliu-science/pxrd-optics",
        "jliu-science.github.io/pxrd-optics", "jliu-science.goatcounter", "PXRD Optics"]

MODEL = re.compile(r"<!--model-->.*?<!--/model-->", re.S)
GENERIC_ONLY = re.compile(r"<!--generic-only\s(.*?)\s?-->", re.S)
# The Generic site has its own name, so it is not confused with the full PXRD Optics site;
# in its suite drawer, volume III is Beam Geometry Lab itself.
NAME = ("PXRD Optics", "Beam Geometry Lab")
SUITE_CARD = [("Bragg–Brentano optics & sample-fit calculator", "Bragg–Brentano optics & sample illumination calculator"),
              ("https://jliu-science.github.io/pxrd-optics/", "https://jliu-science.github.io/beam-geometry-lab/")]
# Page views are counted in a separate GoatCounter site of the same account
COUNTER = ("https://jliu-science.goatcounter.com/count", "https://beam-geometry-lab.goatcounter.com/count")


def main(into: str | None = None) -> int:
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for rel in PAGES:
        html = (ROOT / rel).read_text(encoding="utf-8")
        html = GENERIC_ONLY.sub(lambda m: m.group(1), MODEL.sub("", html))
        html = html.replace(*NAME).replace(*COUNTER)
        (OUT / rel).write_text(html, encoding="utf-8", newline="")
    for rel in FILES:
        (OUT / rel).parent.mkdir(parents=True, exist_ok=True)
        text = (ROOT / rel).read_text(encoding="utf-8")
        for pair in SUITE_CARD if rel.endswith("suite-drawer.js") else []:
            assert pair[0] in text, f"suite drawer card text changed: {pair[0]}"
            text = text.replace(*pair)
        (OUT / rel).write_text(text.replace(*NAME), encoding="utf-8", newline="")
    for name in ("README.md", "LICENSE"):
        shutil.copyfile(ROOT / "tools" / "generic" / name, OUT / name)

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
    if into:
        into = Path(into).resolve()
        if into == ROOT or ROOT in into.parents:
            print("--into must be outside this repository")
            return 1
        if not (into / ".git").is_dir():
            print(f"{into} is not a git repository; create it first (git init)")
            return 1
        for item in into.iterdir():
            if item.name == ".git":
                continue
            shutil.rmtree(item) if item.is_dir() else item.unlink()
        shutil.copytree(OUT, into, dirs_exist_ok=True)
        print(f"Copied into {into}")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--into", help="also copy the result into this separate git repository folder")
    sys.exit(main(parser.parse_args().into))
