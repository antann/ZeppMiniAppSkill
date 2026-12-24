# Contributing

Issues and pull requests are welcome: results on other watches, new APIs, fixes for new
versions of zeus, ZML or the Zepp app.

## Checks

```
python -m pip install -r requirements-dev.txt
python -m pytest                                   # documents, links, scope, zip
node --test tests/patch-zml.test.mjs               # Node 22+

cd skills/zepp-os-miniapp/template                 # nothing to install
npm test
```

`zeus build` writes a `dist/` folder: run it in a copy of the template, outside the repository.

## Rules

- Everything in English: code, comments, docs (translations in `page/i18n/` excepted).
- Do not write an API from memory: link the documentation, or say on which watch and firmware
  you tried it. Keep documented, seen elsewhere and tried on the device apart.
- In `ui.md`, `device-api.md` and `background-and-widgets.md` every API has a row, and the checks enforce its form:
  ``| [`Name`](https://docs.zepp.com/docs/reference/…/) | 3.0 | permission or – | notes |``. An API imported in an example
  must have its row.
- The skill is about the watch. Android appears only in `SKILL.md`, to say that it is out of scope.
- Template logic goes in modules without `@zos/*` imports, with a Node test.
- Never commit a real token, recordings or personal data.
- Before publishing, list your own private terms (project names, local paths), one per line, in
  `.private-terms` at the repository root: it is git-ignored, and `tests/test_docs.py` fails if any
  of them appears in the repository.

## Contact

Antonio Annunziata <antann@gmail.com>
