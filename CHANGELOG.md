# Changelog

## 0.2.0 — unreleased

The skill is now only about apps that run on the watch.

- New template, "Daily Count": no dependencies, round and square screens, steps, history, vibration, tests
  of the pages on a fake watch. `minVersion` goes from 4.0 down to 3.0, which adds GTR 4, Balance, Bip 5 Unity
  and other models.
- New references: pages and UI; background work, notifications, widgets and cards; the optional phone side
  (Side Service, Settings App, ZML). Device APIs widened to sensors, storage, audio and BLE accessories.
- Every API in the references has its minimum API_LEVEL and a link to the official page.
- Device list updated: all the models with API_LEVEL 3.0 or higher.
- `patch-zml.mjs` moved to the skill's `scripts/`, only for projects that use ZML.

Removed: the Android bridge in Kotlin, the transfer protocol and the recorder template. They are still
available at commit `52f885e`.

## 0.1.0 — 2026-12-23

First public release.

- `zepp-os-miniapp` Agent Skill: SKILL.md and references (app.json, device APIs, Android bridge,
  transfer protocol).
- Mini app template: Opus recording, queue that survives crashes and restarts, chunked upload with
  resume, SHA-256 in plain JavaScript, ZML patch for `zeus preview`, Node tests against a fake phone.
- Android bridge in Kotlin: loopback server with token, verified and durable import, conversion of the
  watch's Opus container to Ogg, JUnit tests.
- Entry points for Claude, Codex, Gemini CLI, Cursor, ChatGPT and other agents.
