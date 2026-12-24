# Contributing

Issues and pull requests are welcome: results on other watches and phones, new APIs, fixes for new
versions of zeus, ZML or the Zepp app.

## Checks

```
python -m pip install -r requirements-dev.txt
python -m pytest                                   # documents, links, zip

cd skills/zepp-os-miniapp/template                 # Node 22+
npm install && npm test
zeus build
```

## Rules

- Everything in English: code, comments, docs (translations in `page/i18n/` excepted).
- Do not write an API from memory: link the documentation, or say on which watch, firmware and phone
  you tried it. Keep documented, seen elsewhere and tried on the device apart.
- Template logic goes in modules without `@zos/*` imports, with a Node test.
- Never commit a real token, recordings or personal data.
- Before publishing, list your own private terms (project names, local paths), one per line, in
  `.private-terms` at the repository root: it is git-ignored, and `tests/test_docs.py` fails if any
  of them appears in the repository.

## Contact

Antonio Annunziata <antann@gmail.com>
