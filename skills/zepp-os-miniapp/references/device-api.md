# Common APIs

Base: `https://docs.zepp.com/docs/reference/device-app-api/newAPI/<module>/<name>/`. Types: `@zeppos/device-types` (4.0.0 does not contain the Recorder: rely on the documentation).

## ZML

`BaseApp`, `BasePage`, `BaseSideService` from `@zeppos/zml/base-{app,page,side}`. Requires API_LEVEL 3.0+. `BaseApp` is mandatory even if empty.

| Call | Effect |
| --- | --- |
| `this.request(data, { timeout })` | request with an answer; default 60 s |
| `this.call(data)` | notification without answer |
| `onRequest(req, reply)` | `reply(null, data)` or `reply(error)`. Ignore the `method`s you do not know |
| `onCall(data)` | receives a notification |
| `this.httpRequest({ method, url, headers, body, timeout }, { timeout })` | `fetch` run in the Side Service; the first `timeout` is 10 s if omitted |
| `this.sendFile(path, params)` / `onReceivedFile(file)` | file transfer; read `file.filePath` only with `readyState === 'transferred'` |
| `onSettingsChange({ key, newValue })` | Side Service: values changed in the Settings App |
| `this.log(…)`, `this.error(…)` | logs; they are functions, not objects |

ZML already splits messages into 3600-byte BLE packets. Application chunks serve to limit memory and the damage of an interruption. Up-to-date guide of the package: `node_modules/@zeppos/zml/SKILL.md`.

## Recorder (API 3.0)

See `template/utils/recorder.js`. `codec.OPUS` only. `setFormat` before every `start`. Events `START` (with outcome) and `STOP`. The App Service table of the documentation lists only playback for `@zos/media`: record from a page.

## Files (`@zos/fs`)

- Roots `data://` (read/write) and `assets://` (read only). The Recorder wants `data://x.opus`; the `fs` functions accept `x.opus`.
- Arguments always as an object: `statSync({ path })` → `{ size }` or `undefined`; `rmSync({ path })` → `0` on success.
- `openSync` + `readSync({ fd, buffer, options: { offset, length, position } })` to read in pieces; `readFileSync` loads everything in memory.
- Free space: `getDiskInfo().free` from `@zos/device`; `getDataDiskInfo` only from API 5.0.

## Other

| Purpose | API |
| --- | --- |
| Hash | `createCrypto(alg.SHA_256)` then `start/update/finish().md_content`, `@zos/crypto`, 3.0. **Tried on the Active 2 (firmware 7.26.0.3): `update(Uint8Array)` is ignored and the hash of zero bytes comes out.** Use `template/utils/sha256.js` |
| Persistent key-value | `localStorage` from `@zos/storage` (strings: serialize) |
| Timers | `setTimeout` etc. from `@zos/timer` |
| Navigation | `push({ url, params })`, `back`, `exit` from `@zos/router`; parameters reach `onInit` as a string |
| Screen on | `setPageBrightTime({ brightTime })` against the timeout, `pauseDropWristScreenOff({ duration })` against the wrist gesture, from `@zos/display`. Both are needed; release with `resetPageBrightTime` and `resetDropWristScreenOff` |
| Buttons | `onKey({ callback })` from `@zos/interaction`, **only with the app open**; a single listener. It cannot launch the app |
| Alarm | `set({ url, time, store: true })` from `@zos/alarm`, UTC seconds |
| Log | `log.getLogger('x')` from `@zos/utils`; `console.log` in the Side Service |

## UI

Absolute coordinates; flex too from API 4.0 (`VIRTUAL_CONTAINER`, `layout`). Draw in `build()`, not in `App.onCreate`.

- Update with `w.setProperty(prop.TEXT, '…')`. Direct setters (`w.text = …`) require 4.0.
- `BUTTON`: `normal_color` and `press_color` always together; `setProperty(prop.MORE, …)` also demands `x, y, w, h`.
- Round screen: corners are not visible. Centred text, side margins of about 60 out of 480.
- Translations: `page/i18n/en-US.po` and `getText('key')` from `@zos/i18n`.

## App Service

- **Single execution** (alarm, notification, event): 600 ms at most, no special permission.
- **Continuous** (`start({ file, complete_func })` from `@zos/app-service`): `device:os.bg_service` declared and granted at runtime.
- Not available: UI, timers, power-hungry sensors, `mst*`. File writes only with the screen off or in AOD.

## Settings App

`AppSettingsPage({ build(props) { … } })`. A single life cycle, redrawn at every change of `props.settingsStorage`. It does not talk to the watch directly: it goes through the Side Service. Its logs on a real phone are not visible.
