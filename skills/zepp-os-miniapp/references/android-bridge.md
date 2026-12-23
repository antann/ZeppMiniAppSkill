# Talking to an Android app

No Zepp API addresses an independent Android app. The documentation has no intents, deep links, content URIs or Android SDK for the Side Service, so the way has to be indirect.

## Choice

| Way | Status | When |
| --- | --- | --- |
| **A. HTTP on loopback**: Side Service `fetch('http://127.0.0.1:port')` → server in the Android app | Not documented by Zepp, **tried and working** (below) | First choice. Local, no Internet |
| **B. Direct BLE**: watch as central (`mst*`, API 3.0) → Android app as GATT server | Documented API; no evidence found with **the same phone** already connected to Zepp | Fallback, needs a proof of concept |
| **C. Remote server** | Documented (`fetch`) | Only if the project accepts the cloud |
| Intents / deep links / shared files from the Side Service | No documentation | Do not design on it |

Evidence for A:

- Tried by the author in December 2026: Amazfit Active 2 (Round), firmware 7.26.0.3, Zepp app 10.11.2, Galaxy S24 Ultra with Android 17. First ping of a session 0.7–1.2 s, then about 270 ms on average; it worked in airplane mode with Bluetooth only, with Zepp removed from recents and in forced Doze. Whole Opus recordings were transferred.
- [urs-zepp](https://github.com/mcfx-urs/urs-zepp) + [urs-android](https://github.com/mcfx-urs/urs-android) (MIT): Opus audio, port 8787, Active Max
- [Watchdrip](https://github.com/bigdigital/watchdrip): `http://localhost:29863/`
- [xdrip-zeppos](https://github.com/hibrice/xdrip-zeppos): `http://127.0.0.1:17580/sgv.json`

Repeat the proof of concept on every other phone/watch pair. An update of the Zepp app could block clear-text HTTP.

## Limits of way A

- `127.0.0.1` is the **phone**, because `fetch` runs in the Side Service.
- **Only the watch can start.** Android cannot wake the mini app: the watch asks (when opened, or at intervals) whether there is something new.
- The Zepp app must be running and connected; the Android app must keep its server on, hence a foreground service.
- Android 17 blocks loopback **between profiles**: Zepp and the app must be in the same profile (no work profile or cloned apps). In the same profile [nothing changes](https://developer.android.com/about/versions/17/behavior-changes-all).
- Any app on the phone can reach the port: listen on `127.0.0.1` only and check a token. A token compiled into the mini app can be extracted from the package: it stops curious apps, not a determined attacker.

## Sending files

The watch reads the file with `@zos/fs` and sends it in base64 chunks with `this.httpRequest` (text body: ZML's JSON does not carry bytes). Android stores every chunk, then joins, verifies and confirms. Contract in `references/protocol.md`; watch side in `template/utils/transfer.js` and `template/utils/upload.js`.

`sendFile` / `TransferFile` looks easier and moves the file from watch to Side Service. But the Zepp documentation has no API to read its bytes in the Side Service, and urs-zepp [gave up on it](https://github.com/mcfx-urs/urs-zepp/commit/45f155d) for this reason. The `file-pipeline` example inside ZML 0.0.50 does call `fs.readFile(filePath)` there, on a file picked on the phone; **not tried** with one coming from the watch. Use it only after trying it.

24 KB per chunk comes from urs-zepp, which reports about 5 KB/s and aborts above ~40 KB of base64. Measure it on your own watch.

## Android side

`android-bridge/` is a plain JVM module (NanoHTTPD, `org.json`) with tests: `gradle test`, JDK 17+. Copy the sources into the app, or include it as a module. The app needs `minSdk` 26 (Android 8.0) or higher, because of `java.util.Base64`.

| Class | Task |
| --- | --- |
| `BridgeServer` | loopback HTTP, token, routes |
| `CompleteRequest` | metadata validation |
| `RecordingFiles` | chunks, check, durable file, Ogg copy |
| `RecordingStore` | interface to implement on your database (Room, for example) |
| `ZeppOpus` | reads the watch container, duration, Ogg conversion |

`insertIfAbsent` must return only when the row is stored, and `sha256Of` must also know the recordings deleted by the user, or the watch could bring them back.

Never use NanoHTTPD's `parseBody()`: it writes the body to temporary files. Always read the body, even when refusing the request, or the keep-alive connection goes out of step.

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<service android:name=".bridge.BridgeService" android:exported="false"
    android:foregroundServiceType="specialUse">
    <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
        android:value="Local bridge receiving recordings from the paired watch" />
</service>
```

`specialUse` has to be justified in the Google Play review. `connectedDevice` requires at runtime a granted Bluetooth permission or one of those listed [here](https://developer.android.com/develop/background-work/services/fgs/service-types).

Skeleton of the service, shortened from a working app and not compiled in this form:

```kotlin
class BridgeService : Service() {
    private var server: BridgeServer? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // First of all: the system kills the app if the notification is late.
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        ServiceCompat.startForeground(this, 1, buildNotification(), type)
        if (server != null) return START_STICKY
        val candidate = BridgeServer(BuildConfig.BRIDGE_TOKEN, recordingFiles)
        try {
            candidate.start(NanoHTTPD.SOCKET_READ_TIMEOUT, false)
        } catch (e: IOException) { // BindException: port already taken
            stopSelf()
            return START_NOT_STICKY
        }
        server = candidate
        return START_STICKY
    }

    override fun onDestroy() {
        server?.stop()
        super.onDestroy()
    }
}
```

Give the user a switch, and clean `incoming/` now and then. Installing an update of the app stops the service.

## Audio format

The Recorder's `.opus` **is not Ogg**. According to the [official FAQ](https://docs.zepp.com/docs/guides/faq/opus-to-mp3/) it is 16 kHz, mono, a sequence of

```
[4 bytes length, big-endian][4 bytes to skip][Opus packet]
```

- Size measured on the Active 2: about 2.5 KB per second of audio (147 KB for 60 s).
- Playback: put the packets in an Ogg container, without re-encoding (`ZeppOpus.toOgg`).
- Transcription: decode to 16-bit PCM at 16 kHz. With Android's on-device `SpeechRecognizer` fed from a file, do not write the audio faster than about 2 times real time: writing it all at once lost part of the text of long recordings, without errors.
- Do not declare it `audio/ogg` until converted. Keep the original anyway: the SHA-256 stays verifiable.

## Way B in short

It needs `device:os.ble` and works only with the page open: the `mst*` APIs are not available in an App Service. Sequence: `mstStartScan` (`service_uuid` filter) → `mstConnect` → `mstBuildProfile` → `mstOnPrepare` → `mstWriteCharacteristic`, waiting for `mstOnCharaWriteComplete` at every write → `mstOffAllCb`, `mstDisconnect`. Search by service UUID, not by MAC: Android uses random addresses. The MTU is not documented. Sample: `application/3.0/3.0-feature/libs/ble.js` in [zeppos-samples](https://github.com/zepp-health/zeppos-samples); callbacks receive **one object** (`{profile, uuid, status}`), while the documentation shows separate parameters.

## Minimal proof of concept, in order

1. Android server with `GET /ping` only; try it from the phone's browser (without token: 401) or with `adb forward`.
2. Button on the watch → `httpRequest` to `/ping`. If it fails here, stop: change way, not code.
3. Airplane mode with Bluetooth only.
4. Android app in the background, screen off, 30 minutes later, cable unplugged.
5. Files of 1, 24, 100, 500 KB: SHA-256, time, 20 repetitions.
6. Bluetooth interrupted halfway through a transfer, then resumed.

Write down phone model and Android version, Zepp app version, firmware and API_LEVEL.
