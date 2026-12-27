# Changelog

## 0.1.1 — 2026-12-27

- The skill now tells the assistant to give every new app its own `appId` as soon as it copies the template.
  Before, it only said so for publishing, so different apps could share the sample value 20001.
- "Daily Count" tried on an Amazfit Active 2 (Round), firmware 7.26.0.3. Not yet tried on square screens.

## 0.1.0 — 2026-12-24

Replaces the first content published as 0.1.0 on 2026-12-23, which was never tagged or released. The skill
is now only about apps that run on the watch.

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
