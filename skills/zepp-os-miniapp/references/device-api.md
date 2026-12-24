# Device APIs

What a watch app can use besides the screen. Read in the [official documentation](https://docs.zepp.com/docs/reference/device-app-api/newAPI/)
in December 2026; what was **tried** on a watch says so. "Level" is the minimum API_LEVEL: it must not be
higher than `minVersion` in `app.json`. "Permission" goes in `permissions` of `app.json`. Types:
`@zeppos/device-types` (4.0.0 does not contain the Recorder: rely on the documentation).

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

## Sensors

From `@zos/sensor`.

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`Step`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Step/) | 2.0 | `data:user.hd.step` | `getCurrent`, `getTarget`, `onChange` |
| [`HeartRate`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/HeartRate/) | 2.0 | `data:user.hd.heart_rate` | `getLast`, `getToday`; continuous measurement with `onCurrentChange` (2.1); `getResting`, `getDailySummary` (3.0) |
| [`Time`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Time/) | 2.0 | – | date and time, `onPerMinute` and `onPerDay` (2.1); see below |
| [`Vibrator`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Vibrator/) | 2.0 | – | `start({ mode: VIBRATOR_SCENE_DURATION })`; the `CALL` and `TIMER` modes go on until `stop()` |
| [`Battery`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Battery/) | 2.0 | – | `getCurrent`, `onChange` |
| [`BloodOxygen`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/BloodOxygen/) | 2.0 | `data:user.hd.spo2` |  |
| [`Calorie`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Calorie/) | 2.0 | `data:user.hd.calorie` |  |
| [`Distance`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Distance/) | 2.0 | `data:user.hd.distance` |  |
| [`Sleep`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Sleep/) | 2.0 | `data:user.hd.sleep` | refreshed by the system every 30 minutes; `updateInfo()` forces it |
| [`Stand`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Stand/) | 2.0 | `data:user.hd.stand` |  |
| [`Stress`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Stress/) | 2.0 | `data:user.hd.stress` |  |
| [`Wear`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Wear/) | 2.0 | – | `getStatus`: 0 not worn, 1 worn, 2 in motion, 3 not sure |
| [`Weather`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Weather/) | 2.0 | – | **deprecated** by its own page: for a new app get the forecast from a web service, `phone-side.md` |
| [`Barometer`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Barometer/) | 2.1 | `device:os.barometer` |  |
| [`Geolocation`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Geolocation/) | 2.1 | `device:os.geolocation` | `start`, `stop`; `getStatus` is `A` when the position is valid, `V` when it is not |
| [`Accelerometer`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Accelerometer/) | 3.0 | `device:os.accelerometer` | `start`, `stop`, `setFreqMode`; cm/s² |
| [`Gyroscope`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Gyroscope/) | 3.0 | `device:os.gyroscope` |  |
| [`Compass`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Compass/) | 3.0 | `device:os.compass` |  |
| [`BodyTemperature`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/BodyTemperature/) | 3.0 | `data:user.hd.body_temp` |  |
| [`Workout`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Workout/) | 3.0 | `data:user.hd.workout` | past workouts and training load |
| [`Screen`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Screen/) | 3.0 | – | `getStatus`: 1 on, 2 off; `getAodMode` |
| [`checkSensor`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/checkSensor/) | 3.0 | – | `checkSensor(Geolocation)` → `false` if this watch does not have it |
| [`Buzzer`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Buzzer/) | 3.6 | – | not on every watch |

```js
import { Step } from '@zos/sensor'

const step = new Step()
const show = () => console.log(step.getCurrent())
show()
step.onChange(show)
// in onDestroy, with the same function:
step.offChange(show)
```

- Most sensors have this shape: `getCurrent`, `onChange`, `offChange`. Stop listening in `onDestroy`; what has a
  `start` also needs its `stop`.
- `HeartRate.getCurrent()` is only meant to be read inside the `onCurrentChange` callback. For a value at once
  use `getLast()`. `offCurrentChange` ends the measurement, which costs battery.
- `Time.getDay()` is 1–7 with Monday = 1, and `getMonth()` is 1–12. `Date` has 0–6 with Sunday = 0, and 0–11.
- The listeners of `Time` (`onPerMinute`, `onPerDay`) have no method to remove them: set a flag in
  `onDestroy` and return at once from the callback when it is set.
- A sensor may be missing or refused: read it inside `try/catch` and check that the value is a finite number.

## Permissions at runtime

Declaring a permission is not always enough. The microphone and the continuous App Service must also be
granted by the user the first time.

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`queryPermission`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/queryPermission/) | 3.0 | – | array in the order asked: 0 not authorised, 1 unknown permission, 2 authorised |
| [`requestPermission`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/requestPermission/) | 3.0 | – | 0 the user is being asked, answer in the callback; 1 nothing can be asked; 2 already authorised |

```js
import { queryPermission, requestPermission } from '@zos/app'

const GRANTED = 2

function withPermission(permission, done) {
  const permissions = [permission]
  if (queryPermission({ permissions })[0] === GRANTED) return done(true)
  const code = requestPermission({ permissions, callback: (result) => done(!!result && result[0] === GRANTED) })
  if (code !== 0) done(code === GRANTED) // the callback is only for 0
}
```

## Storage and files

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`localStorage`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/storage/localStorage-instance/) | 2.0 | `device:os.local_storage` | key and value, kept until the app is removed |
| [`LocalStorage`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/storage/localStorage/) | 3.0 | `device:os.local_storage` | the same as a class: keeps the data in memory, optional file path |
| [`sessionStorage`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/storage/sessionStorage-instance/) | 2.0 | – | cleared when the app is closed |
| [`statSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/statSync/) | 2.0 | – | `{ size }`, or `undefined` if the file does not exist |
| [`readFileSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/readFileSync/) | 2.0 | – | whole file in memory |
| [`writeFileSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/writeFileSync/) | 2.0 | – | replaces the file |
| [`openSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/openSync/) | 2.0 | – | `{ path, flag: O_RDONLY }` → file descriptor |
| [`readSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/readSync/) | 2.0 | – | `{ fd, buffer, options: { offset, length, position } }`: read in pieces |
| [`writeSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/writeSync/) | 2.0 | – |  |
| [`closeSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/closeSync/) | 2.0 | – |  |
| [`rmSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/rmSync/) | 2.0 | – | 0 on success |
| [`mkdirSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/mkdirSync/) | 2.0 | – | 0 on success |
| [`readdirSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/readdirSync/) | 2.0 | – |  |
| [`renameSync`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/fs/renameSync/) | 2.0 | – |  |
| [`getDiskInfo`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/device/getDiskInfo/) | 2.0 | – | `free`, in bytes |
| [`getDataDiskInfo`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/device/getDataDiskInfo/) | 5.0 | `data:os.device.info` | no listed watch is at level 5.0 |

- `localStorage.getItem(key, fallback)` returns `undefined` for a missing key when there is no fallback. Store
  JSON text and accept that it may be unreadable: an app that crashes on bad data never opens again.
- Save when the data changes, not when the page closes.
- Roots: `data://` (read and write) and `assets://` (read only). The Recorder wants `data://x.opus`; the `fs`
  functions take `x.opus`.
- Pass the arguments as an object: `rmSync({ path })`.

## Recording and playing audio

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`create`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/media/create/) | 3.0 | – | `create(id.RECORDER)` or `create(id.PLAYER)` |
| [`Recorder`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/media/Recorder/) | 3.0 | `device:os.mic` | `codec.OPUS` only; the permission is not on its page, **tried** on the Active 2. Ask for it at runtime |
| [`Player`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/media/Player/) | 3.0 | – | plays MP3 and the `.opus` of the Recorder |

```js
import { create, id, codec } from '@zos/media'
import { statSync } from '@zos/fs'

const recorder = create(id.RECORDER)
let onStop = null
recorder.addEventListener(recorder.event.STOP, () => onStop && onStop())

function record(file) { // 'note.opus': in the root, the recorder does not create folders
  recorder.setFormat(codec.OPUS, { target_file: `data://${file}` }) // before every start
  recorder.start()
}

// done(size): 0 means that no audio came.
function finish(file, done) {
  const fallback = setTimeout(() => onStop && onStop(), 1500) // STOP may never arrive
  onStop = () => {
    onStop = null
    clearTimeout(fallback)
    waitForSize(file, -1, 20, done)
  }
  recorder.stop()
}

// The encoder still writes after stop(): final when two readings agree and are not empty.
function waitForSize(file, last, tries, done) {
  const stat = statSync({ path: file })
  const size = (stat && stat.size) || 0
  if ((size > 0 && size === last) || tries === 0) return done(size)
  setTimeout(() => waitForSize(file, size, tries - 1, done), 400)
}
```

```js
import { create, id } from '@zos/media'

const player = create(id.PLAYER)
player.addEventListener(player.event.PREPARE, (ok) => ok && player.start())
player.addEventListener(player.event.COMPLETE, () => player.stop())
player.setSource(player.source.FILE, { file: 'data://note.opus' })
player.prepare()
```

Record from a page: the App Service documentation lists only playback for `@zos/media`.

The `.opus` file is **not Ogg**, and ordinary players do not open it. It is a Zepp container, 16 kHz mono
([official FAQ](https://docs.zepp.com/docs/guides/faq/opus-to-mp3/), with a conversion script), a sequence of

```
[4 bytes length, big-endian][4 bytes to skip][Opus packet]
```

Size measured on the Active 2: about 2.5 KB per second (147 KB for 60 s).

## Long tasks and the screen

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`setPageBrightTime`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/display/setPageBrightTime/) | 2.0 | – | `{ brightTime }` in ms, from 1000: against the timeout |
| [`resetPageBrightTime`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/display/resetPageBrightTime/) | 2.0 | – |  |
| [`pauseDropWristScreenOff`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/display/pauseDropWristScreenOff/) | 2.1 | – | `{ duration }` in ms, 0 = until the reset: against the wrist gesture |
| [`resetDropWristScreenOff`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/display/resetDropWristScreenOff/) | 2.1 | – |  |

With the screen off the page stops and then the system closes the app. Anything that takes longer than the
screen timeout (a recording, a measurement, a transfer) needs **both** calls, because lowering the wrist turns
the screen off too; at the end, call both `reset…`. For work that must go on with the app closed, use an App
Service.

## Hash

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`createCrypto`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/crypto/DigestCrypto/) | 3.0 | – | `createCrypto(alg.SHA_256)`, then `start`, `update(data)`, `finish().md_content` |

**Tried on the Active 2, firmware 7.26.0.3: `update()` ignores a `Uint8Array`**, although the page lists it, and
the result is the hash of zero bytes, `e3b0c442…`. Use a plain JavaScript SHA-256 and check it with a known
value: `abc` → `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`.

## BLE accessories

The watch as [BLE central](https://docs.zepp.com/docs/guides/framework/device/ble-central/), for heart rate
bands, pedometers and other peripherals. From `@zos/ble`; **not tried**.

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`mstStartScan`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstStartScan/) | 3.0 | `device:os.ble` | `(callback, { service_uuid })`; finds name, address, services |
| [`mstStopScan`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstStopScan/) | 3.0 | `device:os.ble` |  |
| [`mstConnect`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstConnect/) | 3.0 | `device:os.ble` | `connected`: 0 connected, 1 failed, 2 disconnected |
| [`mstBuildProfile`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstBuildProfile/) | 3.0 | `device:os.ble` | describes the services and characteristics to use |
| [`mstOnPrepare`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstOnPrepare/) | 3.0 | `device:os.ble` | gives the profile for the calls below; status 0 is success |
| [`mstReadCharacteristic`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstReadCharacteristic/) | 3.0 | `device:os.ble` | value in `mstOnCharaValueArrived` |
| [`mstOnCharaValueArrived`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstOnCharaValueArrived/) | 3.0 | `device:os.ble` |  |
| [`mstWriteDescriptor`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstWriteDescriptor/) | 3.0 | `device:os.ble` | to turn notifications on |
| [`mstOnCharaNotification`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstOnCharaNotification/) | 3.0 | `device:os.ble` |  |
| [`mstWriteCharacteristic`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstWriteCharacteristic/) | 3.0 | `device:os.ble` |  |
| [`mstOnCharaWriteComplete`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstOnCharaWriteComplete/) | 3.0 | `device:os.ble` | wait for it before the next write |
| [`mstOffAllCb`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstOffAllCb/) | 3.0 | `device:os.ble` | removes the callbacks |
| [`mstDisconnect`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ble/mstDisconnect/) | 3.0 | `device:os.ble` |  |

- Sequence: scan → stop the scan → connect → build the profile → prepared → read, write or notifications →
  `mstOffAllCb`, `mstDisconnect`.
- `device:os.ble` is not on these pages: it comes from the official sample `application/3.0/3.0-feature` in
  [zeppos-samples](https://github.com/zepp-health/zeppos-samples).
- The same sample (`libs/ble.js`) receives **one object** in the callbacks, `{ profile, uuid, status }`, while the
  documentation shows separate parameters: log what arrives before relying on either.
- The MTU is not documented: keep the writes short.
- Search by service UUID, not by address: many devices change theirs.
- Only with a page open: `mst*` is not available in an App Service.

## Timers

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`setTimeout`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/setTimeout/) | 2.0 | – | a global function, nothing to import |
| [`clearTimeout`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/clearTimeout/) | 2.0 | – | global |
| [`setInterval`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/setInterval/) | 2.0 | – | global |
| [`createSysTimer`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/timer/createSysTimer/) | 4.0 | – | `(periodic, ms, callback, arg)` from `@zos/timer`; also in an App Service and with the screen off |
| [`stopTimer`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/timer/stopTimer/) | 4.0 | – | `stopTimer(id)` |

Existing code imports `setTimeout` from `@zos/timer`: it builds, but that module documents only the last two.
There is no `setTimeout` in an App Service.

## Other

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`getDeviceInfo`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/device/getDeviceInfo/) | 2.0 | `data:os.device.info` | screen size and shape, model |
| [`getPackageInfo`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/getPackageInfo/) | 2.0 | – | name and version of the app |
| [`log`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/utils/log/) | 2.0 | – | `log.getLogger('x')` |
| [`push`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/push/) | 2.0 | – | `push({ url, params })`; the parameters reach `onInit` as a string |
| [`replace`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/replace/) | 2.0 | – | as `push`, without a way back |
| [`back`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/back/) | 2.0 | – |  |
| [`home`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/home/) | 2.0 | – | to the watch face |
| [`exit`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/exit/) | 2.0 | – | to the list of apps |
| [`launchApp`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/launchApp/) | 2.0 | – | opens another app or a system page |

| Purpose | API |
| --- | --- |
| Buttons | `onKey({ callback })` from `@zos/interaction`, **only with the app open**; a single listener. It cannot launch the app |
| Alarm | `set({ url, time, store: true })` from `@zos/alarm`, UTC seconds |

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
