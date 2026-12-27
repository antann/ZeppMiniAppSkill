import json
import re
import struct
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
SKILL = ROOT / "skills" / "zepp-os-miniapp"
TEMPLATE = SKILL / "template"
SKIP_DIRS = {".git", ".superpowers", "__pycache__", ".pytest_cache", "node_modules", "dist"}
# Untracked: private terms must not be listed in a public file (see CONTRIBUTING.md).
PRIVATE_TERMS = ROOT / ".private-terms"


def text_files():
    for p in ROOT.rglob("*"):
        if p.is_file() and not SKIP_DIRS & set(p.relative_to(ROOT).parts) and p.suffix != ".png" and p != PRIVATE_TERMS:
            yield p, p.read_text(encoding="utf-8")


def skill_files():
    return [p for p in SKILL.rglob("*") if p.is_file() and not SKIP_DIRS & set(p.relative_to(ROOT).parts)]


def test_skill_has_no_android_sources():
    assert [p.name for p in skill_files() if p.suffix in {".kt", ".kts", ".java", ".gradle"}] == []


def test_skill_folder_is_watch_only():
    for p in skill_files():
        if p.suffix == ".png":
            continue
        text = p.read_text(encoding="utf-8").lower()
        assert [t for t in ("kotlin", "gradle", "127.0.0.1", "bridge_") if t in text] == [], p.name
        assert p.name == "SKILL.md" or "android" not in text, p.name


def test_skill_sections():
    text = (SKILL / "SKILL.md").read_text(encoding="utf-8")
    assert re.findall(r"^## (.+)$", text, re.M) == [
        "What a watch app is made of", "Scope", "Rules", "Start", "What to read", "Designing for the wrist",
        "JavaScript on the watch", "Common errors", 'Before saying "done"']


def test_skill_frontmatter():
    text = (SKILL / "SKILL.md").read_text(encoding="utf-8")
    assert text.startswith("---\n")
    head, body = text[4:].split("\n---\n", 1)
    meta = dict(line.split(": ", 1) for line in head.splitlines())
    assert meta["name"] == SKILL.name
    assert 50 <= len(meta["description"]) <= 1024
    assert ": " not in meta["description"], "would need quotes in YAML"
    assert len(body.splitlines()) <= 300


DOCS = [SKILL / "SKILL.md", *sorted((SKILL / "references").glob("*.md")), *sorted(ROOT.glob("*.md")),
        ROOT / "prompts" / "chat-assistant.md"]
PREFIXES = ("scripts/", "utils/", "references/", "template/", "prompts/", "skills/", "tools/", "tests/")


@pytest.mark.parametrize("doc", DOCS, ids=lambda p: p.name)
def test_links_resolve(doc):
    text = doc.read_text(encoding="utf-8")
    links = {r for r in re.findall(r"\]\(([^)#\s]+)\)", text) if not r.startswith("http")}
    paths = {r for r in re.findall(r"`([A-Za-z0-9_./-]+)`", text) if r.startswith(PREFIXES)}
    # The skill ships alone: its docs may only point inside it.
    bases = (SKILL, TEMPLATE) if SKILL in doc.parents else (ROOT, SKILL)
    assert [r for r in links if not (doc.parent / r).exists()] == []
    assert [r for r in paths if not any((base / r).exists() for base in bases)] == []


REFERENCES = SKILL / "references"
API_REFERENCES = ["device-api.md", "ui.md", "background-and-widgets.md"]
API_ROW = re.compile(r"^\| \[`(\w+)`\]\(https://docs\.zepp\.com/docs/reference/\S+/\) \| \d\.\d \|", re.M)
# Lower-case objects documented on the page of the API that takes them.
CONSTANTS = {"widget", "prop", "align", "text_style", "event", "id", "codec"}


def api_rows(name):
    return API_ROW.findall((REFERENCES / name).read_text(encoding="utf-8"))


@pytest.mark.parametrize("name", API_REFERENCES)
def test_api_rows_have_source_and_level(name):
    rows = re.findall(r"^\| \[", (REFERENCES / name).read_text(encoding="utf-8"), re.M)
    assert len(rows) >= 10
    assert len(api_rows(name)) == len(rows)


def test_imported_apis_are_listed():
    listed = {api for name in API_REFERENCES for api in api_rows(name)}
    for doc in REFERENCES.glob("*.md"):
        for names in re.findall(r"import \{([^}]+)\} from '@zos/", doc.read_text(encoding="utf-8")):
            used = {n.strip() for n in names.split(",") if n.strip() and not n.strip().isupper()}
            assert used - CONSTANTS - listed == set(), doc.name


def test_examples_do_not_log_sensor_values():
    for doc in REFERENCES.glob("*.md"):
        assert re.findall(r"console\.log\(.*\.get\w+\(", doc.read_text(encoding="utf-8")) == [], doc.name


def test_template_runs_on_the_watch_alone():
    app = json.loads((TEMPLATE / "app.json").read_text(encoding="utf-8"))
    assert app["app"]["appId"] == 20001
    assert app["permissions"] == ["device:os.local_storage", "data:user.hd.step"]
    assert app["runtime"]["apiVersion"] == {"compatible": "3.0", "target": "3.0", "minVersion": "3.0"}
    target = app["targets"]["default"]
    assert set(target["module"]) == {"page"}
    assert "dependencies" not in json.loads((TEMPLATE / "package.json").read_text(encoding="utf-8"))
    for shape in [p["st"] for p in target["platforms"]]:
        icon = (TEMPLATE / "assets" / f"default.{shape}" / "icon.png").read_bytes()
        assert struct.unpack(">II", icon[16:24]) == (248, 248)
        for page in target["module"]["page"]["pages"]:
            assert (TEMPLATE / f"{page}.{shape}.layout.js").is_file()


def test_new_apps_change_the_sample_app_id():
    skill = (SKILL / "SKILL.md").read_text(encoding="utf-8")
    start = skill.split("\n## Start\n")[1].split("\n## ")[0]
    done = skill.split('\n## Before saying "done"\n')[1]
    assert "**Change `appId` as soon as you copy the template.**" in start
    assert "`appId` is not 20001" in done


def test_translations_cover_every_key():
    pages = "".join(p.read_text(encoding="utf-8") for p in (TEMPLATE / "page").glob("*.js"))
    used = set(re.findall(r"getText\('(\w+)'\)", pages))
    assert used
    for po in (TEMPLATE / "page" / "i18n").glob("*.po"):
        assert used == set(re.findall(r'msgid "(\w+)"', po.read_text(encoding="utf-8"))), po.name


def test_no_private_data():
    if not PRIVATE_TERMS.is_file():
        pytest.skip(f"{PRIVATE_TERMS.name} not found: private-data check skipped")
    terms = [t.strip().lower() for t in PRIVATE_TERMS.read_text(encoding="utf-8").splitlines()
             if t.strip() and not t.startswith("#")]
    assert terms, f"{PRIVATE_TERMS.name} is empty"
    assert [str(p.relative_to(ROOT)) for p, text in text_files() if any(t in text.lower() for t in terms)] == []
