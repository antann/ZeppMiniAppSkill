import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def test_zip_layout(tmp_path):
    res = subprocess.run([sys.executable, str(ROOT / "tools" / "package_skill.py"), "--out", str(tmp_path)],
                         capture_output=True, text=True)
    assert res.returncode == 0, res.stderr
    names = zipfile.ZipFile(tmp_path / "zepp-os-miniapp.zip").namelist()
    for need in ("SKILL.md", "LICENSE", "references/device-api.md", "references/phone-side.md",
                 "scripts/patch-zml.mjs", "template/app.json", "template/assets/default.r/icon.png"):
        assert f"zepp-os-miniapp/{need}" in names
    assert all(n.startswith("zepp-os-miniapp/") for n in names)
    assert not any("node_modules" in n or "/dist/" in n for n in names)
    assert not any("android" in n for n in names)
