# app.json

Source: https://docs.zepp.com/docs/reference/app-json/ (read in December 2026), checked against the templates of `zeus` 1.10.3. Always use `configVersion: "v3"`: the full example at the end of the official page is still v2.

## Fields

| Field | Req. | Notes |
| --- | --- | --- |
| `configVersion` | yes | `"v3"` (v1 deprecated) |
| `app.appId` | yes | number assigned by console.zepp.com. `20001` is the one of the samples; to publish it must match the registered one |
| `app.appName`, `vender`, `description` | yes | it really is spelled `vender` |
| `app.appType` | yes | `app` or `watchface` |
| `app.version` | yes | `{ code, name }`: `code` ever-increasing integer, `name` `x.y.z` |
| `app.icon` | no | path inside `assets/<target>.<st>/` |
| `runtime.apiVersion` | yes | `{ compatible, target, minVersion }`, strings. `minVersion` = minimum API_LEVEL |
| `permissions` | yes | array, even if empty |
| `targets` | yes | see below |
| `i18n` | yes | `{ "en-US": { "appName": "…" } }` |
| `defaultLanguage` | yes | fallback language |
| `debug` | no | default `false` |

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

Wrap coordinates and sizes in `px()` from `@zos/utils`. Not the values of `getDeviceInfo()`: they are already real.

## Devices

| Model | Max API_LEVEL | Screen | deviceSource |
| --- | --- | --- | --- |
| **Active 2 (Round)** | 4.2 | round 466×466 | 8913152\*, 8913153, 8913155, 8913159, 10092800\*, 10092801, 10092803, 10092807 |
| Active 2 (Square) | 4.2 | 390×450 | 10223872\*, 10223873, 10223875 |
| Active Max | 4.2 | round 480×480 | 10813697, 10813699 |
| Balance 2 | 4.2 | round 480×480 | 9568512\*, 9568513, 9568515 |
| Bip 6 | 4.2 | 390×450 | 9765120\*, 9765121, 10158337 |
| T-Rex 3 | 4.0 | round 480×480 | 8716544\*, 8716545, 8716547 |
| Balance | 3.7 | round 480×480 | 8519936\*, 8519937, 8519939 |
| GTR 4 | 3.6 | round 466×466 | 7930112\*, 7930113, 7864577 |

\* version for China. Full list: https://docs.zepp.com/docs/reference/related-resources/device-list/

The API_LEVEL depends on the installed firmware: look for it in the Zepp app (developer mode → device information; some versions do not show it) before raising `minVersion`. The Zepp OS version (5.0) and the API_LEVEL (4.2) are two different numbers.

## Permissions

| Code | Needed for |
| --- | --- |
| `device:os.mic` | `@zos/media` Recorder. **Not on the Recorder page**; confirmed on the Active 2. Must be requested at runtime |
| `device:os.ble` | BLE central (`mst*`). Not needed for ZML/messaging. From the official 3.0-feature sample |
| `device:os.local_storage` | `@zos/storage` |
| `device:os.bg_service` | continuous App Service. Must be requested at runtime |
| `device:os.alarm` | `@zos/alarm` |
| `device:os.notification` | `@zos/notification` |
| `data:os.device.info` | `getDeviceInfo` |
| `data:user.info`, `data:user.hd.heart_rate`, `data:user.hd.sleep`, `data:user.hd.step`, `data:user.hd.spo2`, … | user and health data |
| `device:os.geolocation`, `device:os.accelerometer`, `device:os.gyroscope`, `device:os.compass`, `device:os.barometer` | sensors |
| `event:os.…` | system events for `app-event` |

Every API page of the documentation states its own code. Permissions declared and not used complicate the store review.
