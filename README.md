# Zepp Mini App Skill

An open-source **Agent Skill** that helps an AI assistant (Claude, ChatGPT/Codex, Gemini, Cursor and
other agents) build **Zepp OS mini apps** for Amazfit watches, and make them talk to **your own Android
app** without any cloud.

Zepp OS is a niche platform: assistants tend to invent APIs, mix up what runs on the watch and what
runs on the phone, and miss traps that only show up on the device. This skill gives them verified
references, a working project to start from and the fixes found on a real watch.

```
Device App --BLE (ZML)--> Side Service --HTTP 127.0.0.1--> your Android app
  (watch)               (phone, in Zepp app)                  (phone)
```

## What you get

- **A guide the AI follows** ([`SKILL.md`](skills/zepp-os-miniapp/SKILL.md)): where each part runs,
  rules, common errors with their remedy, checks before saying "done".
- **References**: [`app.json`, devices and permissions](skills/zepp-os-miniapp/references/app-json.md),
  [device APIs](skills/zepp-os-miniapp/references/device-api.md),
  [Android bridge](skills/zepp-os-miniapp/references/android-bridge.md),
  [transfer protocol](skills/zepp-os-miniapp/references/protocol.md).
- **A mini app template**: records Opus audio, queues it, sends it in chunks to the phone, resumes after
  an interruption and deletes the watch copy only once the phone has confirmed. Node tests included.
- **The Android side in Kotlin**: loopback server with token, verified import, conversion of the watch's
  Opus files to playable Ogg. JUnit tests included.

Some of the traps it covers: `unconsistent stack size` in `zeus build`, `invalid property name` in
`zeus preview`, the `@zos/crypto` digest that ignores its input on the Active 2, `.opus` files that no
player opens, recordings cut when the wrist drops.

## Requirements

- Node.js 22+ and zeus-cli (`npm install -g @zeppos/zeus-cli`)
- The Zepp app on your phone with developer mode, and a Zepp developer account to publish
- Only for the Android bridge: JDK 17+ and Gradle or Android Studio; `minSdk` 26 (Android 8.0) in your app

## Install the skill

Get the repository (`git clone https://github.com/antann/ZeppMiniAppSkill.git`) or download
`zepp-os-miniapp.zip` from the Releases page. The skill is the folder `skills/zepp-os-miniapp/`: copy the
**whole folder**.

| Assistant | Where the skill goes |
| --- | --- |
| **Claude Code** | `~/.claude/skills/zepp-os-miniapp/` (all projects) or `<project>/.claude/skills/zepp-os-miniapp/` |
| **Claude apps** (claude.ai, desktop) | Plugins → Add → Upload plugin → `zepp-os-miniapp.zip`; if you see Customize instead of Plugins: Customize → Skills. Code execution must be enabled |
| **OpenAI Codex CLI** | `~/.agents/skills/zepp-os-miniapp/` or `<repo>/.agents/skills/zepp-os-miniapp/` |
| **ChatGPT** | Plugins → Skills → Add → Upload from your computer → `zepp-os-miniapp.zip` (Business, Enterprise, Healthcare and Edu plans) |
| **Gemini CLI** | `gemini skills install https://github.com/antann/ZeppMiniAppSkill.git --path skills/zepp-os-miniapp`, or copy to `~/.gemini/skills/` / `<project>/.gemini/skills/` |
| **Cursor** | `<project>/.cursor/skills/zepp-os-miniapp/` (Cursor also reads `.claude/skills/` and `.codex/skills/`) |
| **Other agents** | open this repository: [`AGENTS.md`](AGENTS.md) points them to the skill |
| **Chat without skills** | upload the zip and paste the prompt in [`prompts/chat-assistant.md`](prompts/chat-assistant.md) |

Skill locations change between tool versions: if a path does not work, check your tool's documentation
for "Agent Skills". Build the zip yourself with `python tools/package_skill.py`
(→ `dist/zepp-os-miniapp.zip`).

## Quick start

Ask your assistant, in any language:

> Make a mini app for my Amazfit Active 2 that shows today's steps and a button to reset a counter.

> My mini app has to send a recording to my Android app. Set up both sides.

> `zeus build` fails with "unconsistent stack size": find out why.

### Without an AI

```
cp -r skills/zepp-os-miniapp/template my-app
cd my-app
npm install
npm test
zeus build
zeus preview        # scan the QR code with the Zepp app (developer mode)
```

The template needs a receiver on the phone: use
[`android-bridge/`](skills/zepp-os-miniapp/android-bridge) in your Android app and the same token on both
sides.

## What has been tried

| | Status |
| --- | --- |
| Watch–phone bridge, recorder, protocol, SHA-256 | used on an Amazfit Active 2 (Round), firmware 7.26.0.3, with a Galaxy S24 Ultra, Android 17, Zepp app 10.11.2, as part of a larger app |
| Template page as published here | builds with zeus-cli 1.10.3; **not yet tried on a watch in this form** |
| Other watches and phones | **untested**: reports are welcome |

HTTP to `127.0.0.1` from the Zepp app is not documented by Zepp: it works today, and an update could
change it. The skill says so to the assistant and suggests trying it first.

## Repository layout

```
skills/zepp-os-miniapp/     the skill (copy this folder)
  SKILL.md                  guide for the AI
  references/               app-json, device-api, android-bridge, protocol
  template/                 mini app project, with tests
  android-bridge/           Kotlin receiver, with tests
prompts/                    prompt for chat assistants
tools/                      packaging script
tests/                      checks on documents and zip
```

To make watch faces instead, see [WatchFaceSkill](https://github.com/antann/WatchFaceSkill).

## Licence

[MIT](LICENSE) © 2026 Antonio Annunziata <antann@gmail.com>.
Zepp, Zepp OS and Amazfit are trademarks of Zepp Health; this project is not affiliated with them.
