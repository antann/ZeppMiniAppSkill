# Transfer protocol, version 1

HTTP contract between the mini app (`template/utils/transfer.js`) and the Android app (`android-bridge/`). There is no session: the watch declares the file with `complete` and the phone answers what is missing. The same request starts, resumes and closes a transfer, so interruptions and lost confirmations are solved by repeating it.

Base URL `http://127.0.0.1:8765`. Every request carries `x-bridge-token`.

## Requests

| Request | Body | Answer |
| --- | --- | --- |
| `GET /ping` | – | `{"status":"ok","protocolVersion":1}`, diagnosis only |
| `POST /v1/recordings/{id}/complete` | `application/json`, below | see "Outcomes" |
| `POST /v1/recordings/{id}/chunks/{n}` | `text/plain`, `x-content-encoding: base64`; chunk `n` from 0 | `{"status":"accepted"}`; sending it again overwrites it |

```json
{
  "protocolVersion": 1,
  "createdAt": 1797073200000,
  "durationMs": 9800,
  "codec": "zepp-opus",
  "byteLength": 61234,
  "chunkCount": 3,
  "sha256": "64 lowercase hexadecimal characters"
}
```

| Field | Rule |
| --- | --- |
| `id` | `[A-Za-z0-9_-]{1,64}`, assigned by the watch, never reused. The pattern is also the defence against path traversal |
| `createdAt` | start of the recording, epoch milliseconds, watch clock |
| `durationMs` | indicative; `0` when recovered after an interruption |
| `byteLength`, `sha256` | of the whole original file, before base64 |
| `chunkCount` | 1 to 1024 |

## Outcomes

| Answer | Meaning | The watch |
| --- | --- | --- |
| `imported` | file and record durably stored | deletes its copy |
| `duplicate` | already imported, or deleted by the user on the phone | deletes its copy |
| `missing` + `missing: [n…]` | these chunks are needed | sends them, then repeats `complete`; 3 rounds at most |
| `rejected`, `hash` | reassembly corrupted, chunks thrown away | starts from scratch at the next attempt |
| `rejected`, `conflict` | same `id`, other content | gives up, keeps the file |
| `rejected`, `size` or `format` | over the limits or invalid metadata | gives up, keeps the file |
| `rejected`, `version` | unsupported `protocolVersion` | stops the queue, asks to update |
| HTTP `401` | wrong token | stops the queue |
| HTTP `5xx`, timeout, no network | temporary | stops the queue, tries again later |
| other `4xx` | a bug | stops the queue, logs |

An invalid chunk (index over 1023, wrong encoding, bad base64) is HTTP 400.

`sendRecording` turns these into errors with a `kind`: `temporary`, `token`, `version`, `hash`, `rejected`, `unexpected`; `uploadRecording` adds `empty`.

The template retries at every launch and after every recording. A real app may want timed retries, a limit on repeated `hash` rejections and a page to see and delete blocked items.

## Limits

| Parameter | Value | Note |
| --- | --- | --- |
| Chunk | 24 KB before base64 | multiple of 3, so base64 slices join without padding |
| Body accepted by the phone | 64 KB | |
| `fetch` timeout | 60 s | 10 s if not given |
| Whole request timeout | 70 s | |

## Guarantees

- `imported` is sent only after `fsync`, rename and the record being stored.
- The phone reassembles in temporary files: a crash never leaves a partial file in place of the final one.
- File present without its record (process killed in between): `complete` adds the record and answers `imported`.
- Every request can be repeated safely.

Compatible changes (extra fields, ignored by those who do not know them) keep the version; the others increase `protocolVersion`.
