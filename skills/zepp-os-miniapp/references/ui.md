# Pages and UI

Read in the [official documentation](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/createWidget/) in
December 2026 and **not tried on a watch**, unless a line says otherwise. "Level" is the minimum API_LEVEL.

## Pages and life cycle

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`App`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/App/) | 2.0 | – | `app.js`: `onCreate`, `onDestroy`. No drawing here, there is no page yet |
| [`Page`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/Page/) | 2.0 | – | one per file: `onInit(params)`, `build()`, `onDestroy()` |
| [`push`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/push/) | 2.0 | – | `push({ url: 'page/history', params })`; `params` reaches `onInit` as a string |
| [`replace`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/replace/) | 2.0 | – | as `push`, but closes this page |
| [`back`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/back/) | 2.0 | – | the right swipe does the same |

- `push` **destroys** the page it leaves, and `back` creates it again with `onInit` and `build`
  ([routing](https://docs.zepp.com/docs/guides/framework/device/router/)). What is only in memory is lost: save at
  every change and read it again in `build`.
- `onPause` and `onResume` are documented only for widgets and cards, not for `Page`: do not depend on them.
- In `onDestroy` stop sensors and timers and set a flag, so that late callbacks do not draw on a page that is gone.

## Draw and update

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`createWidget`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/createWidget/) | 2.0 | – | `createWidget(widget.TEXT, { x, y, w, h, … })`, in `build` |
| [`setProperty`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/setProperty/) | 2.0 | – | `w.setProperty(prop.TEXT, '…')`; `prop.MORE` takes an object |
| [`deleteWidget`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/deleteWidget/) | 2.0 | – |  |
| [`getTextLayout`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/getTextLayout/) | 2.0 | – | size of a text before drawing it: `{ text_size, text_width }` |

```js
import { createWidget, widget, prop, align } from '@zos/ui'
import { px } from '@zos/utils'

const label = createWidget(widget.TEXT, {
  x: px(90), y: px(180), w: px(300), h: px(60), text_size: px(36), color: 0xffffff,
  align_h: align.CENTER_H, align_v: align.CENTER_V, text: '0',
})
label.setProperty(prop.TEXT, '1')
```

- Coordinates are absolute. Create a widget once and update it: do not create it again at every change.
- `BUTTON`: `normal_color` and `press_color` always together, or both images; `radius` only with colours.
  `setProperty(prop.MORE, …)` on a button also needs `x, y, w, h`.
- `TEXT` scrolls sideways when it does not fit; `text_style.WRAP` breaks lines, `text_style.ELLIPSIS` cuts.
- From level 4.0: direct access, `label.text = '1'`
  ([getter/setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter/)), and
  [flex layout](https://docs.zepp.com/docs/guides/framework/device/layout/) with `VIRTUAL_CONTAINER`.

## Widgets

The first argument of `createWidget` is `widget.<name>`.

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`TEXT`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/TEXT/) | 2.0 | – |  |
| [`BUTTON`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/BUTTON/) | 2.0 | – | `click_func`, `longpress_func` |
| [`IMG`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/IMG/) | 2.0 | – | PNG from `assets/` |
| [`IMG_ANIM`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/IMG_ANIM/) | 2.0 | – | sequence of images |
| [`FILL_RECT`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/FILL_RECT/) | 2.0 | – |  |
| [`STROKE_RECT`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/STROKE_RECT/) | 2.0 | – |  |
| [`CIRCLE`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/CIRCLE/) | 2.0 | – |  |
| [`ARC`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/ARC/) | 2.0 | – | progress rings |
| [`GROUP`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/GROUP/) | 2.0 | – | children with relative coordinates |
| [`VIEW_CONTAINER`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/VIEW_CONTAINER/) | 2.0 | – | area that scrolls by itself |
| [`SCROLL_LIST`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/SCROLL_LIST/) | 2.0 | – | long lists: `item_config`, `data_array`, `item_click_func` |
| [`SLIDE_SWITCH`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/SLIDE_SWITCH/) | 2.0 | – | on/off |
| [`RADIO_GROUP`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/RADIO_GROUP/) | 2.0 | – | one of a few |
| [`QRCODE`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/QRCODE/) | 2.0 | – |  |
| [`HISTOGRAM`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/HISTOGRAM/) | 2.0 | – | bar chart |
| [`PAGE_INDICATOR`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/PAGE_INDICATOR/) | 2.1 | – | dots for pages side by side |
| [`CANVAS`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/CANVAS/) | 3.0 | – | free drawing |
| [`PICKER`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/PICKER/) | 3.0 | – | choose numbers or values |
| [`PAGE_SCROLLBAR`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/PAGE_SCROLLBAR/) | 3.0 | – |  |
| [`KEYBOARD`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/KEYBOARD/) | 3.0 | – | keys that you place, numbers by default |
| [`VIRTUAL_CONTAINER`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/VIRTUAL_CONTAINER/) | 4.0 | – | flex layout |
| [`LIST_VIEW`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/widget/LIST_VIEW/) | 5.0 | – | **no listed watch supports it**: the highest level in the device list is 4.4. Use `SCROLL_LIST` |

## Round and square

The template does this already: one layout file per shape, logic in the page only.

| | Round, `r` | Square, `s` |
| --- | --- | --- |
| design size | 480×480 | 390×450 |
| layout file | `page/index.r.layout.js` | `page/index.s.layout.js` |
| images | `assets/default.r/` | `assets/default.s/` |
| watch out for | the corners do not exist: keep the top and bottom lines short | a status bar covers the first 64 px |

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`px`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/utils/px/) | 2.0 | – | from the design size to the real one: `Math.ceil(x / design width * screen width)` |
| [`setStatusBarVisible`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/setStatusBarVisible/) | 2.0 | – | square screens only: `false` hides it |
| [`updateStatusBarTitle`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/updateStatusBarTitle/) | 2.0 | – | square screens only; by default the name of the app |
| [`getDeviceInfo`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/device/getDeviceInfo/) | 2.0 | `data:os.device.info` | `width`, `height`, `screenShape` |

- Wrap positions, sizes and `text_size` in `px()`, but not the values of `getDeviceInfo()`, which are already real:
  `width - px(20)`.
- On a round screen a box is visible only if its four corners are within the circle. The template test
  "everything is on the visible part of the screen" checks it: extend it to every new page.
- On square screens start below the status bar or hide it. The bar shows the time: if you hide it, consider
  drawing the time yourself.
- **Bip 5 Unity** is square but 320×380: `px()` scales the 390 design to it, so
  `px(64)` is 53. Whether the status bar shrinks too is not documented: leave a margin. If something does not fit, add
  `{ "st": "s", "sr": "w320" }` with its own `w320-s` layout and images.
- **Bip Max** is 432×514. Without adaptation the app is drawn 390×450 in the centre, which is fine to begin with.
  To fill the screen the [adaptation page](https://docs.zepp.com/docs/guides/framework/device/screen-adaption/) asks for
  `"_pikeCompatibled": 1` under `app`, the platform `{ "st": "s", "sr": "w432", "dw": 432 }` and `*.w432-s.layout.js`
  files. For the images it says `w450-s`, while its own naming rule gives `w432-s`: check which one the build uses.

## Scrolling

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`setScrollMode`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/page/setScrollMode/) | 2.0 | – | free by default; `SCROLL_MODE_SWIPER` moves one screen at a time |
| [`scrollTo`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/page/scrollTo/) | 2.0 | – | `scrollTo({ y: -200 })`: down is negative |

A page taller than the screen scrolls by itself: draw the widgets further down, as
`page/history.js` does. It stops where the lowest widget ends: on a round screen leave empty space after the last
line, or that line stays in the narrow part of the circle (`bottomSpace` in the template). For long or changing lists use `SCROLL_LIST`.

## Touch, crown, buttons

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`onGesture`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/onGesture/) | 2.0 | – | `GESTURE_UP`, `GESTURE_DOWN`, `GESTURE_LEFT`, `GESTURE_RIGHT` |
| [`offGesture`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/offGesture/) | 2.0 | – |  |
| [`onKey`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/onKey/) | 2.0 | – | `(key, event)`, only with the app open: it cannot launch it |
| [`offKey`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/offKey/) | 2.0 | – |  |
| [`onDigitalCrown`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/onDigitalCrown/) | 2.0 | – | `(key, degree)`: degrees are **negative clockwise** |
| [`offDigitalCrown`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/offDigitalCrown/) | 2.0 | – |  |
| [`onWristMotion`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/onWristMotion/) | 3.0 | – | wrist raised, lowered or flipped |
| [`showToast`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/showToast/) | 2.0 | – | short message: `{ content }` |
| [`createModal`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/createModal/) | 2.0 | – | question with confirm and cancel |

```js
import { onGesture, offGesture, GESTURE_UP } from '@zos/interaction'

onGesture({
  callback: (event) => {
    if (event !== GESTURE_UP) return false // the system does its part, right swipe included
    console.log('up')
    return true // handled: the system does nothing
  },
})
// in onDestroy:
offGesture()
```

- **One listener each**: registering a second one disables the first.
- `return true` skips what the system would do. **Never take the right swipe**: it is how people go back. The
  examples in the documentation return `true` for everything: do not copy that.
- Not every watch has the same buttons, and some have no crown: every action must also be possible by touch.

## Designing for the wrist

People look for two seconds, with one hand busy, while moving. From the official
[self-checklist](https://docs.zepp.com/docs/designs/self-checklist/) and common sense:

- one purpose per page: what matters, large, in the middle; the rest on another page;
- touch targets as large as the design allows; in the template no button is lower than 64 of 480, and the main
  one is the largest;
- nothing important in the corners of a round screen;
- a text for the empty state and for the refused permission, not a blank page;
- longer texts in other languages: the checklist names German and Russian;
- light text on black; do not tell states apart by colour only;
- icon: PNG with a transparent margin of 2 px.

## Translations

| API | Level | Permission | Notes |
| --- | --- | --- | --- |
| [`getText`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/i18n/getText/) | 2.0 | – | `getText('goal')`, from `page/i18n/<language>.po` |

```
msgid "goal"
msgstr "of"
```

Every key in every file. The name of the app is translated in `i18n` of `app.json`, not here.
