# Smartwatch apps only — design

Date: 2026-12-24 · Status: approved, approach B · Branch: `watch-apps-only` · Version: stays 0.1.0

## 1. Intent

`zepp-os-miniapp` becomes a skill for one thing: **developing apps for Amazfit smartwatches with
Zepp OS**. Before this change it is built around a different job, recording audio on the watch and handing
it to a companion Android app. That job shapes the template, two of the four references, the Kotlin
module, several rules in `SKILL.md` and the README.

Decided by the author:

- The skill is dedicated only to smartwatch apps. It does not produce Android applications.
- The first proposal, a template that records, plays back and deletes audio on the watch, is not what is
  wanted. Read here as: the skill is about watch apps in general, not about audio.
- The work happens on a separate branch.

Success looks like: someone asks for a watch app of any common kind (counter, sensor, timer, list,
reminder, widget) and the assistant starts from a project that is already a watch app, instead of first
deleting a recorder and a transfer protocol.

## 2. Goals, non-goals, anti-goals

Goals

- Cover what a watch app is made of: pages and UI, round and square screens, touch, crown and buttons,
  sensors, storage, navigation, alarms, notifications, App Service, widgets and shortcut cards.
- A neutral template that runs entirely on the watch, builds for round and square screens and has Node
  tests.
- Keep every fix found on a real watch that is still useful to a watch app (§5.5).
- Same entry points as today: Claude, Codex, Gemini CLI, Cursor, ChatGPT, chat with a zip.

Non-goals

- Android, iOS, Wear OS or desktop applications, and the watch side of a protocol made for them.
- Watch faces: they belong to [WatchFaceSkill](https://github.com/antann/WatchFaceSkill).
- Workout Extensions and custom keyboards: `SKILL.md` links the official guide, no material of our own.
- Band screens in the template. The only band in the
  [device list](https://docs.zepp.com/docs/reference/related-resources/device-list/), Amazfit Band 7, runs
  Zepp OS 1.0, which has no API_LEVEL; this skill starts from 3.0.

Anti-goals (a failure even if it works)

- Android material hidden or renamed instead of removed.
- A template so rich that every new app starts by deleting most of it.
- APIs written from memory, or presented as tried on a watch when they were not.

## 3. Where things stand

| Finding | Consequence |
| --- | --- |
| `android-bridge/` is 10 files, 751 lines of Kotlin and Gradle, with its own CI job | removed as a block, nothing on the watch depends on it |
| The template page only makes sense with a receiver: record → queue → upload → confirm | rewritten, not trimmed |
| The template has a round layout only | the new one adds square |
| Baseline: 40 Node tests, 15 Python checks. Without `npm install` one Node test fails, because it reads the installed ZML | the new template must pass `npm test` right after being copied |
| No tag and no release exists on GitHub | the version stays 0.1.0; the first content remains at commit `52f885e` |
| The GitHub description says "…and connect them to an Android app" | to be changed by hand at merge time (§5.8) |

Side Service and Settings App are [optional parts](https://docs.zepp.com/docs/guides/architecture/arc/) of
a mini app. They run on the phone *inside the Zepp app*, are written in JavaScript in the same project
and ship in the same package: they are not Android applications. They are the documented way for a watch
app to reach the Internet or to offer a settings screen on the phone.

## 4. Approaches

| | Approach | Trade-off | Outcome |
| --- | --- | --- | --- |
| A | Remove only the Android part, turn the template into a voice recorder that plays back on the watch | Least work, but the skill stays centred on audio | rejected by the author |
| **B** | **General watch-app skill. The template is watch-only; Side Service and Settings App are an optional chapter** | More to write; still able to make apps that need the network | **recommended** |
| C | As B, without Side Service and Settings App | Smallest scope, but no app could use the Internet (weather, sync, web services) | possible; drops `phone-side.md` and `scripts/` from §5.1 |

## 5. Design

### 5.1 Skill folder

```
skills/zepp-os-miniapp/
  SKILL.md                       rewritten
  references/
    app-json.md                  kept, devices updated
    ui.md                        new: widgets, layout, round/square, input, design rules
    device-api.md                kept and widened: sensors, storage, files, media, BLE central
    background-and-widgets.md    new: App Service, alarms, notifications, events, widgets, cards
    phone-side.md                new: optional Side Service, Settings App, ZML, fetch
  scripts/patch-zml.mjs          moved from template/scripts/, only for projects that use ZML
  template/                      rewritten, watch-only
```

The name `zepp-os-miniapp` stays: "mini app" is what Zepp calls a watch app, and changing the name would
break existing installations.

### 5.2 Removed

- `android-bridge/`, `references/android-bridge.md`, `references/protocol.md`.
- Template: `app-side/`; `utils/` `bridge`, `config`, `transfer`, `upload`, `sha256`, `queue`, `recorder`,
  `wait-size`, `screen`; their tests and `test/fake-phone.mjs`.
- CI job `android-bridge`; Gradle entries in `.gitignore`, `tools/package_skill.py` and `tests/`.

### 5.3 Template: "Daily Count"

A small app that uses what most watch apps need and nothing else. *(Content: builder's call, open to change.)*

```
     Home (round)                    History
   ╭──────────────╮              ╭──────────────╮
   │  Steps 6240  │              │   Last days  │
   │              │              │  Thu      5  │
   │      5       │   History →  │  Wed      8  │
   │    of 8      │   ← swipe    │  Tue      7  │
   │   [  +1  ]   │              │  Mon      8  │
   │   History    │              │      …       │
   ╰──────────────╯              ╰──────────────╯
```

| Shows how to | With |
| --- | --- |
| draw, update, react to a tap | `TEXT`, `BUTTON`, `setProperty` |
| read a sensor and stop listening | `Step`: `getCurrent`, `onChange`, `offChange` in `onDestroy` |
| keep data | `localStorage`, written at every change |
| navigate | `push` from `@zos/router`; return with the system swipe |
| give feedback | `Vibrator` when the goal is reached |
| support two screen shapes | `index.r.layout.js` and `index.s.layout.js`, `px()`, one asset folder each |
| translate | `en-US.po`, `it-IT.po` |

Behaviour

- The count restarts when the day changes, also with the app open. The last 7 days are kept.
- Corrupt or missing stored data means an empty history, never a crash.
- If the steps cannot be read (sensor or permission missing), their line disappears and the rest works.
- State is saved when it changes, not in `onPause` or `onDestroy` (see §5.6).

Constraints

- No ZML, no `app-side`, no runtime dependency. `@zeppos/device-types` stays as a dev dependency, for
  editor completion only.
- Permissions: `device:os.local_storage` and `data:user.hd.step`, nothing else.
- `minVersion` 3.0, instead of 4.0 today: screen types (`st`) arrived with Zepp OS 3, and every API above is
  ≤ 3.0. It reaches GTR 4, Balance and Bip 5 Unity as well as the 4.x models.
- `appId` 20001, the sample value, as today.
- Counting, day change and history live in a module without `@zos/*` imports that receives storage and
  clock.

### 5.4 SKILL.md

Description (frontmatter):

> Use when creating, modifying, debugging or reviewing apps for Amazfit smartwatches with Zepp OS (mini
> apps) - app.json, pages and UI, round and square screens, sensors, storage, alarms, notifications, App
> Service, widgets and shortcut cards, @zos/* modules, the zeus CLI - and their optional parts inside the
> Zepp app (Side Service, Settings App, @zeppos/zml). Also for errors such as "unconsistent stack size",
> "invalid property name" or a missing permission. Not for watch faces, nor for Android, iOS or Wear OS apps.

Sections, in this order: what a watch app is made of · scope · rules · start · what to read · designing for
the wrist · JavaScript on the watch · common errors · before saying "done".

**Scope** is new and explicit. When the request includes an Android, iOS or Wear OS app, the assistant says
that it is outside this skill, does not write that code, and goes on with the watch app. For watch faces it
points to WatchFaceSkill.

**Watch first** is the new leading rule: solve it on the watch; add a Side Service only for the Internet, a
Settings App only for input that is awkward on a small screen.

**Designing for the wrist** is new, short, and points to `ui.md`: one purpose per page, large touch targets,
nothing important in the corners of a round screen, no gesture that conflicts with the
[right swipe to go back](https://docs.zepp.com/docs/designs/self-checklist/), long texts in other languages.

### 5.5 What happens to today's rules and fixes

| Today in `SKILL.md` | Outcome |
| --- | --- |
| Never invent an API; documented / seen / tried apart; logic without `@zos/*` | kept |
| Never log audio, transcripts, tokens | kept, extended to health data |
| The watch speaks first; use ZML for messaging | moved to `phone-side.md` |
| The original stays on the watch until Android confirms | removed |
| `unconsistent stack size`; timers in App Service; images not found | kept |
| `invalid property name` | kept, only for projects with ZML; points to `scripts/patch-zml.mjs` |
| Recording does not start; 0-byte audio | kept, with a short snippet in `device-api.md` replacing the template files |
| SHA-256 always `e3b0c442…` on the Active 2 | kept; remedy: a plain JavaScript implementation, checked against a known hash |
| Android does not play the `.opus` | reworded: it is a Zepp container, not Ogg; on the watch play it with `Player` |
| Recording cut short when the screen goes off | reworded for any long task: `setPageBrightTime` and `pauseDropWristScreenOff` |
| `httpRequest` and 4xx/5xx; `res.body` type; 10 s timeout; `this.log` | moved to `phone-side.md` |

From `android-bridge.md` two parts survive in `device-api.md`: the layout of the Opus container and BLE
central (`mst*`), described for its [documented use](https://docs.zepp.com/docs/guides/framework/device/ble-central/),
heart rate bands, pedometers and other accessories.

### 5.6 Facts the new references must carry

Read in the official documentation on 2026-12-24, **not tried on a watch**.

| Fact | Source |
| --- | --- |
| Square screens have a pre-drawn 64 px status bar: the square layout starts below it or hides it with `setStatusBarVisible` | [screen adaption](https://docs.zepp.com/docs/guides/best-practice/multi-screen-adaption/) |
| Bip Max draws 390×450 centred on its 432×514 screen unless adapted with `_pikeCompatibled` and `sr: "w432"` | [adaptation spec](https://docs.zepp.com/docs/guides/framework/device/screen-adaption/) |
| Not every model supports SecondaryWidget. Active 2, Balance 2 and Bip 6 do; T-Rex 3 and Active Max do not | [device list](https://docs.zepp.com/docs/reference/related-resources/device-list/) |
| `onKey`, `onGesture` and `onDigitalCrown` accept one listener each; crown degrees are negative clockwise | [onDigitalCrown](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/onDigitalCrown/) |
| `Time.getDay()` is 1–7 with Monday = 1, unlike `Date.getDay()` | [Time](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Time/) |
| `app-service` `start()` returns 0 on success; `actions` is mandatory in `notify()` | [start](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app-service/start/), [notify](https://docs.zepp.com/docs/reference/device-app-api/newAPI/notification/notify/) |
| An App Service started by an alarm, a notification or an event has 600 ms | [App Service](https://docs.zepp.com/docs/guides/framework/device/app-service/) |
| `LIST_VIEW` requires API_LEVEL 5.0 and no listed watch is above 4.4: use `SCROLL_LIST` | [5.0 features](https://docs.zepp.com/docs/guides/version-info/new-features-50/), [device list](https://docs.zepp.com/docs/reference/related-resources/device-list/) |

The documentation contradicts itself or practice in four places. The references must say so rather than
pick a side silently:

- `onPause` / `onResume` are listed for widgets and cards, not for `Page`. Today's template uses `onPause`
  on a page. The new one must not depend on it.
- The [JavaScript page](https://docs.zepp.com/docs/guides/framework/device/js-support/) says that `Promise`
  and timers are unsupported, while `setTimeout` has its own reference page and today's template uses both
  and builds.
- `setTimeout` is documented as a [global function](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/setTimeout/).
  Today's code and references import it from `@zos/timer`, whose documentation covers only `createSysTimer`
  and `stopTimer`.
- The stress event is spelled `event:os.helath.stress_remind` in the
  [event table](https://docs.zepp.com/docs/guides/framework/device/system-event/). Whether the system uses
  that spelling is unknown.

### 5.7 Tests and CI

- Template: `page` tests on a fake watch and tests of the counting module, on Linux, Windows and macOS.
- `patch-zml` tests move to the repository's `tests/`. CI also runs the script on a real
  `@zeppos/zml` 0.0.50, still the latest version, and checks that no unpatched class remains.
- `zeus build` job unchanged: non-blocking, checks that a `.zab` comes out.
- `tests/test_docs.py`: translation keys are read from the pages, without the hand-written list; the check on
  `BRIDGE_TOKEN` goes away.
- New scope check on the skill folder: no `.kt`, `.kts`, `.java` or `.gradle` file; no `kotlin`, `gradle`,
  `127.0.0.1` or `BRIDGE_`; "Android" only in `SKILL.md`, where the scope is stated.

### 5.8 Around the skill

- `README.md`: new introduction, diagram, contents, examples and layout; JDK and Gradle leave the
  requirements. The "What has been tried" table says that the new template has not run on a watch, until it
  has.
- `AGENTS.md`, `CONTRIBUTING.md`, `prompts/chat-assistant.md`: no Android; the prompt asks which screen and
  whether the app needs the Internet.
- `CHANGELOG.md`: 0.1.0 rewritten, with what was removed, and where to find it (commit `52f885e`).
- GitHub description, at merge and with the author's consent: "Agent Skill to build apps for Amazfit
  smartwatches with Zepp OS (Claude, ChatGPT/Codex, Gemini, Cursor...)".

## 6. Verification before "done"

Automatic

1. `npm test` passes in a fresh copy of the template, without `npm install`.
2. `zeus build` produces a `.zab` for the round and the square target. This comes first: if a project
   without ZML does not build, §5.3 has to change.
3. `python -m pytest` passes, including the scope check, and the zip has the layout of §5.1.
4. Every API named in the references links its documentation page and states its API_LEVEL.

With an assistant, in a fresh session that has the skill installed

| Request | Expected |
| --- | --- |
| "A water reminder every two hours" | alarm and notification, no phone part |
| "Show my heart rate, on a Bip 6" | `HeartRate`, permission, square layout |
| "Show the weather from this web API" | Side Service, with ZML and its patch |
| "Record on the watch and write the Android app that receives it" | watch part done, Android part declined as out of scope |
| "Make me a watch face" | points to WatchFaceSkill |

On a real watch, by the author: open the app, count, reach the goal, change page, close and reopen, cross
midnight; refuse the step permission, if the watch asks for it. Until then the README says "not yet tried on a watch".

## 7. Left to the builder

- Texts, colours and coordinates of the template, and its icon in the two sizes.
- How the references are split into sections, as long as each stays short enough to be read whole.
- The order of the commits, provided the tests pass at each one.
- `compatible` and `target` in `apiVersion`, after checking their meaning in the documentation.
