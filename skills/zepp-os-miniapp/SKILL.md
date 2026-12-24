---
name: zepp-os-miniapp
description: Use when creating, modifying, debugging or reviewing Zepp OS mini apps for Amazfit watches - app.json, Device App pages, Side Service, Settings App, App Service, @zos/* modules, @zeppos/zml, the zeus CLI. Also for errors such as "unconsistent stack size", "invalid property name" or a missing permission. Not for watch faces.
---

# Zepp OS mini apps (Amazfit)

A mini app has three parts in **two different places**. Almost every design mistake comes from mixing them up.

| Part | Runs on | Network | Audio / sensors |
| --- | --- | --- | --- |
| Device App (`page/`, `app.js`) | watch, QuickJS | **no** | yes |
| Side Service (`app-side/`) | phone, inside the Zepp app | yes, `fetch` | no |
| Settings App (`setting/`) | phone, UI inside the Zepp app | no, talks to the Side Service through `settingsStorage` | no |

## Rules

1. **Never invent an API.** Check name, signature and API_LEVEL in `references/` or at `https://docs.zepp.com/docs/reference/…`. If it is not there, say so.
2. **Tell apart what is documented, seen in other projects, and tried on the device.** A successful build or the simulator proves nothing about microphone or BLE.
3. **The watch speaks first.** After every (re)connection the Side Service cannot reach the watch until the watch sends a `request` or `call`.
4. Use `@zeppos/zml` for messaging, not a `MessageBuilder` copied from the 1.0/2.0 samples.
5. **Keep the logic in modules without `@zos/*` imports** and pass the platform in: they can then be tested in Node, as `template/test/` does.
6. Never write audio, transcripts or tokens to logs. Keep the real token out of git.

## Start

`template/` is a complete watch app, "Daily Count": a counter with a daily goal, today's steps, a history page, round and square screens. It compiles with `zeus build`. Copy it to the user's workspace and remove what is not needed; do not rewrite it from scratch and do not work inside the skill folder.

```bash
npm i -g @zeppos/zeus-cli        # Node 22+; then `zeus login`, once
npm test                         # no watch needed
zeus build                       # dist/*.zab
zeus preview                     # QR code to scan with the Zepp app in developer mode
zeus bridge                      # then: connect, install
```

Login, QR code and installation are interactive: leave them to the user.

Developer mode: Zepp app → Profile → Settings → About → tap the icon 7 times. It also gives the real logs (Device App and Side Service), screenshots and, on some versions, the watch API_LEVEL.

Before distributing: replace `appId` (20001 is the sample value) with the one registered at console.zepp.com.

## What to read

| To… | File |
| --- | --- |
| write or fix `app.json`, devices, permissions, screens | `references/app-json.md` |
| draw pages, handle touch, crown and buttons, round and square screens | `references/ui.md` |
| use sensors, storage, files, audio, timers | `references/device-api.md` |
| work with the app closed, remind, notify; widgets and cards | `references/background-and-widgets.md` |
| reach the Internet or add settings on the phone (optional) | `references/phone-side.md` |

## JavaScript on the watch

The compiler (`qjsc`) and the runtime are pickier than Node:

- a single `await` inside a `try`; move the rest to another async function;
- no class fields (`class A { x = 1 }`): assign in the constructor;
- no `.at()`; repeat with chained `setTimeout`, a global function, rather than `setInterval`;
- no DOM, `fetch`, `btoa`, `crypto.randomUUID` or Node modules.

## Common errors

| Symptom | Cause and remedy |
| --- | --- |
| `InternalError: unconsistent stack size` in `zeus build` | `qjsc` bug: `await f(await g())` inside `try/finally`, even when the nesting comes from bundling. Leave a single `await` in the `try` |
| `SyntaxError: invalid property name` in `zeus preview` | ZML 0.0.50 has a class field called `set`. Only for projects with ZML: `scripts/patch-zml.mjs` rewrites it, see `references/phone-side.md` |
| Recording does not start | `device:os.mic` goes in `app.json` **and** must be requested at runtime with `requestPermission` |
| 0-byte audio file | Missing subfolder in `data://`, or read before the encoder finished: wait until the size is stable (snippet in `references/device-api.md`) |
| SHA-256 always `e3b0c442…` | That is the hash of zero bytes: on the Active 2 `@zos/crypto` ignores `Uint8Array` chunks. Use a plain JavaScript SHA-256, see `references/device-api.md` |
| A `.opus` from the watch does not open elsewhere | It is a Zepp container, not Ogg; on the watch play it with `Player`. See `references/device-api.md` |
| Timers never fire in an App Service | There is no `setTimeout` there: use `onPerMinute` of the `Time` sensor or `@zos/alarm` |
| Recording or upload cut short | Screen off = page paused, then closed. Lowering the wrist turns it off too: `setPageBrightTime` **and** `pauseDropWristScreenOff`, see `references/device-api.md` |
| Images not found | Folders in `assets/` must be named `<target>.<st>`, e.g. `default.r` |

## Before saying "done"

- `npm test` passes, `zeus build` ends and there is a `.zab` in `dist/`.
- Permissions used = permissions declared; every API ≤ `minVersion`.
- With a Side Service, tried: phone absent.
- Stated what has **not** been tried on the real watch.
