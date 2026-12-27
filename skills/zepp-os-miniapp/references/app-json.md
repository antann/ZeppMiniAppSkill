# app.json

Source: https://docs.zepp.com/docs/reference/app-json/ (read in December 2026), checked against the templates of `zeus` 1.10.3. Always use `configVersion: "v3"`: the full example at the end of the official page is still v2.

## Fields

| Field | Req. | Notes |
| --- | --- | --- |
| `configVersion` | yes | `"v3"` (v1 deprecated) |
| `app.appId` | yes | the unique identifier of the app. `20001` is the sample value: change it in every new app, with a random number between 20002 and 30000 while developing, as `zeus create` does; to publish it must match the one registered at console.zepp.com |
| `app.appName`, `vender`, `description` | yes | it really is spelled `vender` |
| `app.appType` | yes | `app` or `watchface` |
| `app.version` | yes | `{ code, name }`: `code` ever-increasing integer, `name` `x.y.z` |
| `app.icon` | no | path inside `assets/<target>.<st>/` |
| `runtime.apiVersion` | yes | strings, see below |
| `permissions` | yes | array, even if empty |
| `targets` | yes | see below |
| `i18n` | yes | `{ "en-US": { "appName": "…" } }` |
| `defaultLanguage` | yes | fallback language |
| `debug` | no | default `false` |

### apiVersion

| Field | Meaning |
| --- | --- |
| `minVersion` | the lowest API_LEVEL that can install the app: the highest level among the APIs you use |
| `target` | the SDK version the app is made for |
| `compatible` | optional; the documentation says only "compatible version" |

The template has `"3.0"` in all three. Raise them together, only for an API that needs it: every step up leaves out
some watches. For an optional extra, keep `minVersion` low and use the API only where it exists.

## targets

```json
"targets": {
  "default": {
    "module": {
      "page": { "pages": ["page/index", "page/detail"] },
      "app-side": { "path": "app-side/index" },
      "setting": { "path": "setting/index" },
      "app-service": { "services": ["app-service/sync"] },
      "app-event": { "path": "app-service/sync" },
      "secondary-widget": { "widgets": [{ "path": "secondary-widget/index", "icon": "icon.png", "preview": "preview.png", "name": "demo", "runtime": { "type": "js" } }] }
    },
    "platforms": [{ "st": "r", "dw": 480 }, { "st": "s", "dw": 390 }]
  }
}
```

- Paths without `.js`. The **first** page is the entry one. Every page must be listed.
- `app-side` and `setting` run on the phone and are optional: `references/phone-side.md`.
- `page` and `shortcut` exclude each other. `app-widget` = Shortcut Card. `app-service` and `app-event` require v3.
- `st`: `r` round, `s` square, `b` band. Optional `sr` for a precise width, e.g. `"w320"`.
- `dw` = design width per platform: 480 round, 390 square, 194 band. It appears in the official templates but not in the table; the alternative is `designWidth` at target level.
- To restrict to precise models use `{ "name": "…", "deviceSource": 8913153 }` instead of `st`.

Names derive from `target` and `st`:

| | Example (`default`, `st: "r"`) |
| --- | --- |
| resources | `assets/default.r/` |
| layout | `page/index.r.layout.js` |
| import | `from 'zosLoader:./index.[pf].layout.js'` |
| with `sr: "w320"`, `st: "s"` | `assets/default.w320-s/`, `index.w320-s.layout.js` |

Coordinates, `px()` and the special cases of Bip 5 Unity and Bip Max: `references/ui.md`.

## Devices

| Model | Latest API_LEVEL | Screen | SecondaryWidget | deviceSource |
| --- | --- | --- | --- | --- |
| Balance 3 | 4.4 | round 480×480 | no | 11141376\*, 11141377, 11141379 |
| Balance Ultra | 4.4 | round 480×480 | no | 11075840\*, 11075841 |
| Bip Max | 4.4 | square 432×514 | no | 11206915 |
| Cheetah 2 Ultra | 4.3 | round 480×480 | no | 9961728\*, 9961729 |
| Cheetah 2 Pro | 4.3 | round 466×466 | no | 11010304\*, 11010305, 11010307 |
| Active 3 Premium | 4.2 | round 466×466 | no | 10944768\*, 10944769, 10944771, 10948867 |
| T-Rex Ultra 2 | 4.2 | round 480×480 | no | 10879232\*, 10879233, 10879235 |
| Active Max | 4.2 | round 480×480 | no | 10813697, 10813699 |
| T-Rex 3 Pro (44mm) | 4.2 | round 466×466 | no | 10682624\*, 10682625, 10682627 |
| T-Rex 3 Pro (48mm) | 4.2 | round 480×480 | no | 10551552\*, 10551553, 10551555 |
| Active 2 (Square) | 4.2 | square 390×450 | yes | 10223872\*, 10223873, 10223875 |
| Balance 2 | 4.2 | round 480×480 | yes | 9568512\*, 9568513, 9568515 |
| Bip 6 | 4.2 | square 390×450 | yes | 9765120\*, 9765121, 10158337 |
| Active 2 (Round) | 4.2 | round 466×466 | yes | 8913152\*, 8913153, 8913155, 8913159, 10092800\*, 10092801, 10092803, 10092807 |
| T-Rex 3 | 4.0 | round 480×480 | no | 8716544\*, 8716545, 8716547 |
| Bip 5 Unity | 3.0 | square 320×380 | yes | 8782081, 8782088, 8782089 |
| Active Edge | 3.5 | round 360×360 | no | 8388864\*, 8388865 |
| Active | 3.6 | square 390×450 | yes | 8323328\*, 8323329 |
| Balance | 3.7 | round 480×480 | yes | 8519936\*, 8519937, 8519939 |
| Cheetah (Square) | 3.6 | square 390×450 | no | 8257793 |
| Cheetah Pro | 3.6 | round 480×480 | no | 8126720\*, 8126721 |
| Cheetah (Round) | 3.6 | round 454×454 | no | 8192256\*, 8192257 |
| T-Rex Ultra | 3.6 | round 454×454 | no | 6553856\*, 6553857 |
| GTR 4 | 3.6 | round 466×466 | yes | 7930112\*, 7930113, 7864577 |
| GTS 4 | 3.6 | square 390×450 | yes | 7995648\*, 7995649 |
| Falcon | 3.6 | round 416×416 | no | 414\*, 415 |

\* version for China. Source: the [official list](https://docs.zepp.com/docs/reference/related-resources/device-list/), December 2026.
Models with an API_LEVEL of 3.0 or higher; no watch is above 4.4. Bip 5 and T-Rex 2 (2.1), GTR Mini (2.0) and the models with
Zepp OS 1.0 are left out: an app with `minVersion` 3.0 does not install on them.

The API_LEVEL depends on the installed firmware: look for it in the Zepp app (developer mode → device information; some versions do not show it) before raising `minVersion`. The Zepp OS version (5.0) and the API_LEVEL (4.2) are two different numbers.

## Permissions

| Code | Needed for |
| --- | --- |
| `device:os.mic` | `@zos/media` Recorder. **Not on the Recorder page**; confirmed on the Active 2. Must be requested at runtime |
| `device:os.ble` | BLE accessories (`mst*`). Not needed for ZML/messaging. From the official 3.0-feature sample |
| `device:os.local_storage` | `@zos/storage` |
| `device:os.bg_service` | continuous App Service. Must be requested at runtime |
| `device:os.alarm` | `@zos/alarm` |
| `device:os.notification` | `@zos/notification` |
| `data:os.device.info` | `getDeviceInfo` |
| `data:user.hd.step`, `heart_rate`, `spo2`, `calorie`, `distance`, `sleep`, `stand`, `stress`, `body_temp`, `workout` | health data: each is a separate code, `data:user.hd.<name>` |
| `data:user.info` | profile of the user |
| `device:os.geolocation`, `device:os.accelerometer`, `device:os.gyroscope`, `device:os.compass`, `device:os.barometer` | sensors |
| `event:os.…` | system events for `app-event` |

Every API page of the documentation states its own code. Permissions declared and not used complicate the store review.
