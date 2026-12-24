# Background work, notifications, widgets and cards

Read in the official documentation in December 2026 and **not tried on a watch**. The recipe and the examples
of `app.json` compile with zeus-cli 1.10.3. "Level" is the minimum API_LEVEL.

When a page closes, the app is destroyed. What must happen later needs one of the parts below.

## Which one

| The app must… | Use |
| --- | --- |
| do something at a given time, or every so often | an [alarm](#alarms) that starts an App Service |
| react when the user falls asleep, takes the watch off, the sun sets | a [system event](#system-events) |
| follow something continuously with the app closed | a continuous [App Service](#app-service): costs battery, needs consent |
| show something at a glance | a [widget or a card](#widgets-and-cards) |

## App Service

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`AppService`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/AppService/) | 3.0 | `device:os.bg_service` only if continuous | one per file: `onInit(params)`, `onDestroy()` |
| [`start`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app-service/start/) | 3.0 | `device:os.bg_service` | `start({ file, param, complete_func })` → **0 on success**; 3 no permission, 7 too many services |
| [`stop`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app-service/stop/) | 3.0 | `device:os.bg_service` | `stop({ file, complete_func })` → 0 on success |
| [`getAllAppServices`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app-service/getAllAppServices/) | 3.0 | `device:os.bg_service` | files of the services that are running |

Code without a screen, listed in `app.json` as `"app-service": { "services": ["app-service/reminder"] }`.
[Guide](https://docs.zepp.com/docs/guides/framework/device/app-service/).

- **Single execution**: started by an alarm, a notification or a system event. It has **600 ms** and needs no
  permission of its own. The system prefers it, and so should you.
- **Continuous**: started from a page with `start`. `device:os.bg_service` must be declared **and** granted, see
  "Permissions at runtime" in `references/device-api.md`. It survives a restart of the watch. From inside, `exit()` of
  `@zos/app-service` ends it.
- `start` returns 0 when it works: `if (start(…))` is true when it **fails**.
- Not available: `@zos/ui`; `Accelerometer`, `Geolocation`, `Gyroscope`; recording; `mst*`; `setTimeout` and the like.
  For time use `Time.onPerMinute`, or `createSysTimer` from level 4.0.
- Files can be written only with the screen off or in AOD.

## Alarms

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`set`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/alarm/set/) | 3.0 | `device:os.alarm` | → id of the alarm; **0 is an error** |
| [`cancel`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/alarm/cancel/) | 3.0 | `device:os.alarm` | `cancel(id)` → 0 on success |
| [`getAllAlarms`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/alarm/getAllAlarms/) | 3.0 | `device:os.alarm` | ids of all the alarms of this app |

- `url` is a page or an App Service. When: `time`, UTC in **seconds** (`Math.floor(Date.now() / 1000)`), or `delay`, seconds
  from now. `time` wins if both are there.
- `store: true` keeps the alarm after a restart of the watch. Without it, the alarm is lost.
- Every day at the same time: `repeat_type: REPEAT_DAY`. On some days: `REPEAT_WEEK` with
  `week_days: WEEK_MON | WEEK_WED`.
- `repeat_period` is ambiguous: the "every 21 days" example of the documentation passes `20`. For a fixed interval set
  the next alarm with `delay` each time, as below.

## Notifications

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`notify`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/notification/notify/) | 3.0 | `device:os.notification` | → id of the notification; **0 is an error** |

- `title`, `content` and `actions` are **mandatory**: at least one button, `{ text, file, param }`.
- `file`: the reference calls it an App Service, the
  [guide](https://docs.zepp.com/docs/guides/framework/device/system-notification/) also passes a page, to open the app. Try
  the button on the watch.
- `cancel(id)` of `@zos/notification` removes it. Mind the name: `@zos/alarm` has a `cancel` too.

## Recipe: a reminder every two hours

No phone, no continuous service: an alarm starts a service, which sets the next alarm and notifies.

`app.json`, on top of the template:

```json
{
  "permissions": ["device:os.alarm", "device:os.notification"],
  "module": {
    "page": { "pages": ["page/index"] },
    "app-service": { "services": ["app-service/reminder"] }
  }
}
```

`reminder.js` in `utils/`, shared by page and service:

```js
import { set, cancel, getAllAlarms } from '@zos/alarm'

const EVERY = 2 * 60 * 60 // seconds

export const isOn = () => getAllAlarms().length > 0

export function stop() {
  getAllAlarms().forEach((id) => cancel(id))
}

/** Replaces the alarms already set, or they would add up. False if it failed. */
export function schedule() {
  stop()
  return set({ url: 'app-service/reminder', delay: EVERY, store: true }) !== 0
}
```

`app-service/reminder.js`:

```js
import { notify } from '@zos/notification'
import { Time } from '@zos/sensor'
import { getText } from '@zos/i18n'
import { schedule } from '../utils/reminder'

AppService({
  onInit() {
    schedule() // first: whatever goes wrong below, the reminders go on
    const hour = new Time().getHours()
    if (hour < 8 || hour >= 22) return // not at night
    notify({
      title: getText('drink'),
      content: getText('drink_text'),
      actions: [{ text: getText('open'), file: 'page/index' }],
    })
  },
})
```

In the page, a button that turns it on and off; `schedule()` in `build` would put the reminder off at every opening:

```js
import { createWidget, widget, prop } from '@zos/ui'
import { getText } from '@zos/i18n'
import { px } from '@zos/utils'
import { isOn, schedule, stop } from '../utils/reminder'

const BOX = { x: px(90), y: px(200), w: px(300), h: px(80) }

Page({
  build() {
    const label = () => getText(isOn() ? 'turn_off' : 'turn_on')
    const button = createWidget(widget.BUTTON, {
      ...BOX, radius: px(40), text_size: px(32), normal_color: 0x1e88e5, press_color: 0x155fa0, text: label(),
      click_func: () => {
        if (isOn()) stop()
        else schedule()
        button.setProperty(prop.MORE, { ...BOX, text: label() })
      },
    })
  },
})
```

- **Not tried**: whether an App Service may call `@zos/alarm`. The table of allowed modules does not mention it, but the
  official sample `application/3.0/notification/app-service/delay.js` in
  [zeppos-samples](https://github.com/zepp-health/zeppos-samples) does it. That sample passes `date` and `ONCE`, which the
  documentation does not have: use `time` or `delay`. Try it first with `delay: 60`.
- The table does not mention `@zos/i18n` and `@zos/storage` either. `getText` is used by the service of the same sample; if
  the texts do not appear on the watch, write them in the code. `localStorage` in a service: no example found, try it.
- If it does not work, set the alarms from the page: one for each time of the day, with `time` and `REPEAT_DAY`.
- If the app has other alarms, keep the id of this one in `localStorage` instead of cancelling all of them.

## System events

`app.json`: the name of the event in `permissions`, the service in `app-service`, and
`"app-event": { "path": "app-service/events" }`. The service runs once per event, 600 ms, and `onInit(options)` receives
text such as `event:os.system.sleep_mode&status=enter`. Level 3.0.
[Guide](https://docs.zepp.com/docs/guides/framework/device/system-event/).

| Event | When |
| --- | --- |
| `event:os.health.sleep_status` | falls asleep or wakes up |
| `event:os.health.heart_rate_abnl` | abnormal heart rate |
| `event:os.helath.stress_remind` | stress alert. Spelled like this in the documentation, `helath`: whether the system uses that spelling is unknown, so try it on the watch |
| `event:os.health.wear_status` | watch put on or taken off |
| `event:os.system.sleep_mode` | sleep mode, `status=enter` or `status=exit` |
| `event:os.weather.sun_rise`, `event:os.weather.sun_set` | sunrise, sunset |
| `event:os.weather.moon_rise`, `event:os.weather.moon_set` | moonrise, moonset |

## Widgets and cards

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`SecondaryWidget`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/SecondaryWidget/) | 2.0 | – | a whole screen: swipe **left** from the watch face |
| [`AppWidget`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/AppWidget/) | 2.0 | – | Shortcut Card, in the list that opens by swiping **right** from the watch face |
| [`getAppWidgetSize`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/getAppWidgetSize/) | 2.0 | – | `{ w, h, margin, radius }` of the card |
| [`setAppWidgetSize`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/setAppWidgetSize/) | 2.0 | – | `{ h }`: 20–60 % of the screen height, 50 % by default |

```json
{
  "secondary-widget": {
    "widgets": [{ "path": "secondary-widget/index", "icon": "icon.png", "preview": "preview.png", "name": "Daily Count", "runtime": { "type": "js" } }]
  },
  "app-widget": {
    "widgets": [{ "path": "app-widget/index", "icon": "icon.png", "name": "Daily Count", "runtime": { "type": "js" } }]
  }
}
```

- **Not every watch has SecondaryWidget**: Active 2, Balance 2 and Bip 6 do; T-Rex 3 and Active Max do not. See the
  column in `references/app-json.md`, and never put a function only there.
- `"preview": "preview.png"` stands for one image per language: `zeus build` looks for `preview_en-US.png`,
  `preview_it-IT.png` and so on in every `assets/<target>.<st>/`, and stops if the one of the default language is
  missing.
- At most 5 per app, widgets and cards together. The user adds them by hand in the settings.
- Only taps: no swipes, keys or crown, and nothing that scrolls (`SCROLL_LIST`, `VIEW_CONTAINER`). Cards do not accept
  `GROUP` either. The usual tap opens the app with `push`.
- Life cycle: `onInit`, `build`, `onResume` when it comes into view, `onPause` when it leaves. While paused, timers and
  callbacks stop: read the data again in `onResume`.
- Share data with the app through `localStorage`.
- Coordinates in a card start from its own top left corner.
- [Guide and design sizes](https://docs.zepp.com/docs/guides/framework/device/secondary-widget/).
