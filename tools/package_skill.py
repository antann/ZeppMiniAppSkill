#!/usr/bin/env python3
"""Zip the skill folder for upload to chat assistants (one top-level folder, as they expect).

    python tools/package_skill.py [--out dist]      # -> dist/zepp-os-miniapp.zip
"""
import argparse
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAME = "zepp-os-miniapp"
SKILL = ROOT / "skills" / NAME
# Local leftovers of npm, zeus and Gradle
SKIP = {"node_modules", "dist", "build", ".gradle", ".kotlin", "package-lock.json"}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", default=str(ROOT / "dist"))
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    target = out / f"{NAME}.zip"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(SKILL.rglob("*")):
            rel = p.relative_to(SKILL)
            if p.is_file() and not SKIP & set(rel.parts):
                z.write(p, Path(NAME) / rel)
        # MIT: the licence must travel with every copy of the code
        z.write(ROOT / "LICENSE", f"{NAME}/LICENSE")
    print(target, f"({target.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
