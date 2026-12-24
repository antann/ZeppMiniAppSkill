# The phone side (optional)

Side Service and Settings App are [optional parts](https://docs.zepp.com/docs/guides/architecture/arc/) of a
watch app. Read in the official documentation in December 2026; what was **tried** says so.

## When you need it

Only for two things. Everything else stays on the watch.

| Need | Part |
| --- | --- |
| the Internet: the watch has no network of its own | Side Service, `app-side/` |
| settings that are awkward on a small screen: long texts, keys, lists | Settings App, `setting/` |

Both are JavaScript in the same project, ship in the same package and run **inside the Zepp app** on the
phone. They are not a separate application, and they do nothing without the Zepp app and a connected watch: the
app must say something sensible when the phone is away.

## Add it to the template

The template runs without dependencies. `@zeppos/zml` carries messages and HTTP requests between watch and phone;
it requires API_LEVEL 3.0.

1. `npm install @zeppos/zml@0.0.50`
2. Copy `scripts/patch-zml.mjs` from this skill to the project's `scripts/`, add
   `"postinstall": "node scripts/patch-zml.mjs"` to the scripts of `package.json` and run `npm install` again:
   it must print `8 file(s) patched`. Without the patch, `zeus preview` stops with `invalid property name`.
3. `app.js`, even with nothing in it:

   ```js
   import { BaseApp } from '@zeppos/zml/base-app'

   App(BaseApp({}))
   ```
4. Wrap the pages that talk to the phone: `Page(BasePage({ … }))`, with `BasePage` from
   `@zeppos/zml/base-page`.
5. `app-side/index.js`. This is enough for `httpRequest`:

   ```js
   import { BaseSideService } from '@zeppos/zml/base-side'

   AppSideService(BaseSideService({}))
   ```
6. In `app.json`, next to `page`: `"app-side": { "path": "app-side/index" }`.
7. For the Node tests, in `test/hooks.mjs` send `@zeppos/zml/` to the fake watch too:
   `if (/^@(zos|zeppos\/zml)\//.test(specifier)) return { url: FAKE_WATCH, shortCircuit: true }`. In
   `test/fake-watch.mjs` add a `BasePage` that returns the page with a fake `httpRequest`, for example
   `export const BasePage = (page) => Object.assign(page, { error() {}, httpRequest: (r) => watch.reply(r) })`,
   where `watch.reply` is set by each test: an answer, an error 500, a phone that is away.

## Messaging

**The watch speaks first**: after every (re)connection the Side Service cannot reach the watch until the watch
sends a `request` or a `call`. Do not copy the `MessageBuilder` of the 1.0 and 2.0 samples: ZML replaces it.

| Call | Effect |
| --- | --- |
| `this.httpRequest({ method, url, headers, body, timeout }, { timeout })` | HTTP request made by the Side Service; the first `timeout` is 10 s if omitted |
| `this.request(data, { timeout })` | request with an answer; default 60 s |
| `this.call(data)` | message without an answer |
| `onRequest(req, reply)` | `reply(null, data)` or `reply(error)`. Ignore the `method`s you do not know: some belong to ZML |
| `onCall(data)` | receives a message |
| `this.sendFile(path, params)` / `onReceivedFile(file)` | file transfer; read `file.filePath` only with `readyState === 'transferred'` |
| `onSettingsChange({ key, newValue })` | Side Service: a value changed in the Settings App; `key` may be `null` |
| `this.log(…)`, `this.error(…)` | logs; they are functions, not objects |

ZML splits messages into BLE packets by itself. Guide of the installed version:
`node_modules/@zeppos/zml/SKILL.md`.

## Internet

A page that reads a web API and copes with a phone that is away:

```js
import { createWidget, widget, prop } from '@zos/ui'
import { getText } from '@zos/i18n'
import { px } from '@zos/utils'
import { BasePage } from '@zeppos/zml/base-page'

const URL = 'https://api.open-meteo.com/v1/forecast?latitude=45.46&longitude=9.19&current=temperature_2m'

Page(
  BasePage({
    build() {
      this.text = createWidget(widget.TEXT, {
        x: px(60), y: px(200), w: px(360), h: px(80), text_size: px(32), color: 0xffffff, text: getText('loading'),
      })
      // The phone may be off, far away or without a network: always handle the failure.
      this.httpRequest({ method: 'GET', url: URL, timeout: 20000 }, { timeout: 25000 })
        .then((res) => {
          if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
          const data = typeof res.body === 'string' ? JSON.parse(res.body) : res.body
          this.show(`${data.current.temperature_2m} °C`)
        })
        .catch((e) => {
          this.error('weather', e && e.message)
          this.show(getText('no_phone'))
        })
    },

    show(text) {
      if (!this.destroyed) this.text.setProperty(prop.TEXT, text)
    },

    onDestroy() {
      this.destroyed = true
    },
  }),
)
```

- Keep the last good answer in `localStorage` and show it, with its age, while waiting.
- An API key compiled into the app can be extracted from the package. Let the user type their own in the
  Settings App, and read it in the Side Service.
- To do more on the phone (a key, several requests, a smaller answer) write `onRequest` in the Side Service and
  call [`fetch`](https://docs.zepp.com/docs/reference/side-service-api/fetch/) there. It takes **a single
  object**, `fetch({ url, method, headers, body })`, not `fetch(url, options)`; only those four are documented.

## Settings App

[Register it](https://docs.zepp.com/docs/guides/framework/app-settings/register/) in `app.json` with
`"setting": { "path": "setting/index" }`.

```js
AppSettingsPage({
  build(props) {
    const goal = props.settingsStorage.getItem('goal') || '8'
    return TextInput({
      label: 'Daily goal',
      value: goal,
      onChange: (value) => props.settingsStorage.setItem('goal', value),
    })
  },
})
```

- `build` is its only life cycle and runs again at every change of `settingsStorage`. Values are strings.
- It does not talk to the watch. The Side Service shares the same storage
  ([`settings.settingsStorage`](https://docs.zepp.com/docs/reference/side-service-api/settings-storage/)), learns of a
  change in `onSettingsChange` and passes the value on. Since the watch speaks first, the watch should also ask
  for the settings every time the app opens, and keep the last ones.
- Its logs are not visible on a real phone.

## Common errors

| Symptom | Cause and remedy |
| --- | --- |
| `SyntaxError: invalid property name` in `zeus preview` | ZML 0.0.50 has a class field called `set`. Run `scripts/patch-zml.mjs`, and check again when updating ZML |
| `httpRequest` "succeeds" but the server answered 500 | ZML does not reject on 4xx/5xx: check `res.status` |
| `res.body` sometimes a string, sometimes an object | Depends on the phone: handle both |
| Requests cut after 10 s | Default `fetch` timeout in the Side Service: pass `timeout` in the parameters |
| `this.log.log is not a function`, page stuck | In ZML pages `this.log` is a function: `this.log(…)`, `this.error(…)` |
| `onRequest` never answers `httpRequest` | It replied to a `method` it does not know: leave those alone |
