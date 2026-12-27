---
name: zepp-os-miniapp
description: Use when creating, modifying, debugging or reviewing apps for Amazfit smartwatches with Zepp OS (mini apps) - app.json, pages and UI, round and square screens, sensors, storage, alarms, notifications, App Service, widgets and shortcut cards, @zos/* modules, the zeus CLI - and their optional parts inside the Zepp app (Side Service, Settings App, @zeppos/zml). Also for errors such as "unconsistent stack size", "invalid property name" or a missing permission. Not for watch faces, nor for Android, iOS or Wear OS apps.
---

# Apps for Amazfit watches (Zepp OS)

Zepp calls them *mini apps*: small apps in JavaScript that run on the watch.

## What a watch app is made of

| Part | Runs on | For |
| --- | --- | --- |
| Pages (`page/`, `app.js`) | watch | what the user sees and touches |
| App Service (`app-service/`) | watch, no screen | alarms, events, background work |
| Widgets and cards (`secondary-widget/`, `app-widget/`) | watch | a glance without opening the app |
| Side Service (`app-side/`), optional | phone, inside the Zepp app | the Internet |
| Settings App (`setting/`), optional | phone, inside the Zepp app | input that is awkward on a small screen |

The watch has sensors, storage and audio, but **no network**. The phone parts are JavaScript in the same project and the same package, not separate applications. Most apps need only the first row.

## Scope

- **An Android, iOS or Wear OS app** is outside this skill, and so is the watch half of a private protocol made for one. Say so, do not write that code, and go on with the watch app.
- **Watch faces** are not apps, and nothing here applies to them. Stop: write no code and no files, not even from memory. Tell the user that this skill does not cover them and that <https://github.com/antann/WatchFaceSkill> does: they can install it and ask again.
- **Workout Extensions and custom keyboards**: nothing here; start from the official guides for [extensions](https://docs.zepp.com/docs/guides/workout-extension/intro/) and [keyboards](https://docs.zepp.com/docs/guides/keyboard/intro/).

## Rules

1. **Watch first.** Solve it on the watch. Add a Side Service only for the Internet, a Settings App only for input that is awkward on a small screen.
2. **Never invent an API.** Check name, signature and API_LEVEL in `references/` or at `https://docs.zepp.com/docs/reference/…`. If it is not there, say so.
3. **Tell apart what is documented, seen in other projects, and tried on the watch.** A successful build or the simulator proves nothing about sensors, microphone, vibration or Bluetooth.
4. **Keep the logic in modules without `@zos/*` imports** and pass storage and clock in, as `template/utils/counter.js` does: they can then be tested in Node.
5. **Save at every change**, not when the page closes. Unreadable data means starting empty, never a crash.
6. Declare only the permissions you use, and make the app work without the ones that are refused.
7. Never write health data, audio, transcripts or tokens to logs. Keep real tokens out of git.

## Start

`template/` is a complete watch app, "Daily Count": a counter with a daily goal, today's steps, the last 7 days, round and square screens, two languages. Copy it to the user's workspace, change it and remove what is not needed. Do not rewrite it from scratch, and do not work inside the skill folder.

```bash
npm i -g @zeppos/zeus-cli        # Node 22+; then `zeus login`, once
npm test                         # the pages on a fake watch
zeus build                       # dist/*.zab
zeus preview                     # QR code to scan with the Zepp app in developer mode
zeus bridge                      # then: connect, install
```

`npm install` is not needed: it only adds types for the editor, or ZML if the app uses the phone.

Login, QR code and installation are interactive: leave them to the user.

Developer mode: Zepp app → Profile → Settings → About → tap the icon 7 times. It also gives the real logs, screenshots and, on some versions, the API_LEVEL of the watch.

**Change `appId` as soon as you copy the template.** It is what identifies an app: two different apps with the same number clash. For every new app pick a random integer between 20002 and 30000, the range `zeus create` uses, check that none of the user's other projects has it, and tell the user which one you used. Never leave 20001, the sample value. When modifying an existing app keep its `appId`, unless it is still 20001. Before distributing, replace it with the one registered at console.zepp.com.

## What to read

| To… | File |
| --- | --- |
| write or fix `app.json`, choose devices, API_LEVEL and permissions | `references/app-json.md` |
| draw pages, handle touch, crown and buttons, round and square screens | `references/ui.md` |
| use sensors, storage, files, audio, timers, BLE accessories | `references/device-api.md` |
| work with the app closed, remind, notify; widgets and cards | `references/background-and-widgets.md` |
| reach the Internet or add settings on the phone (optional) | `references/phone-side.md` |

## Designing for the wrist

People look for two seconds, with one hand busy. More in `references/ui.md`.

- One purpose per page; what matters large and in the middle.
- Large touch targets; every action possible by touch, since crown and buttons vary.
- Nothing important in the corners of a round screen, nor under the status bar of a square one.
- Never take the right swipe: it is how people go back.
- A text for the empty state and for the refused permission; room for longer texts in other languages.

## JavaScript on the watch

The compiler (`qjsc`) and the runtime are pickier than Node:

- a single `await` inside a `try`; move the rest to another async function;
- no class fields (`class A { x = 1 }`): assign in the constructor;
- no `.at()`; `setTimeout` is a global function, nothing to import; repeat by chaining it rather than with `setInterval`;
- no DOM, `fetch`, `btoa`, `crypto.randomUUID`, `eval` or Node modules.

The [JavaScript page](https://docs.zepp.com/docs/guides/framework/device/js-support/) of the documentation says that `Promise`, generators and timers are not supported, while `setTimeout` has its own reference page and code with `Promise` and timers compiles. Prefer callbacks in new code, and try the rest on the watch.

## Common errors

| Symptom | Cause and remedy |
| --- | --- |
| `InternalError: unconsistent stack size` in `zeus build` | `qjsc` bug: `await f(await g())` inside `try/finally`, even when the nesting comes from bundling. Leave a single `await` in the `try` |
| `SyntaxError: invalid property name` in `zeus preview` | Only in projects with ZML 0.0.50, which has a class field called `set`: run `scripts/patch-zml.mjs`, see `references/phone-side.md` |
| Images not found | Folders in `assets/` must be named `<target>.<st>`, e.g. `default.r` and `default.s` |
| Timers never fire in an App Service | There is no `setTimeout` there: use `onPerMinute` of the `Time` sensor, `createSysTimer` (level 4.0) or `@zos/alarm` |
| Something long is cut short | Screen off = page paused, then closed. Lowering the wrist turns it off too: `setPageBrightTime` **and** `pauseDropWristScreenOff`, see `references/device-api.md` |
| Recording does not start | `device:os.mic` goes in `app.json` **and** must be requested at runtime with `requestPermission` |
| 0-byte audio file | Missing subfolder in `data://`, or read before the encoder finished: wait until the size is stable (snippet in `references/device-api.md`) |
| A `.opus` from the watch does not open elsewhere | It is a Zepp container, not Ogg; on the watch play it with `Player`. See `references/device-api.md` |
| SHA-256 always `e3b0c442…` | That is the hash of zero bytes: on the Active 2 `@zos/crypto` ignores `Uint8Array` chunks. Use a plain JavaScript SHA-256, see `references/device-api.md` |

## Before saying "done"

- `npm test` passes, and `zeus build` leaves a `.zab` in `dist/`.
- `appId` is not 20001, nor the one of another app of the user.
- Permissions used = permissions declared; every API ≤ `minVersion`.
- Round **and** square: a layout and an image folder for each, or the missing one left out of `platforms` on purpose.
- With a Side Service, tried without the phone.
- Said what has **not** been tried on a real watch.
