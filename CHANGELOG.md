# Changelog

## 0.1.0 — 2026-12-23

First public release.

- `zepp-os-miniapp` Agent Skill: SKILL.md and references (app.json, device APIs, Android bridge,
  transfer protocol).
- Mini app template: Opus recording, queue that survives crashes and restarts, chunked upload with
  resume, SHA-256 in plain JavaScript, ZML patch for `zeus preview`, Node tests against a fake phone.
- Android bridge in Kotlin: loopback server with token, verified and durable import, conversion of the
  watch's Opus container to Ogg, JUnit tests.
- Entry points for Claude, Codex, Gemini CLI, Cursor, ChatGPT and other agents.
