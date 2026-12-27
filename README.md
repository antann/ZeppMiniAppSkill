# Zepp Mini App Skill

An open-source **Agent Skill** that helps an AI assistant (Claude, ChatGPT/Codex, Gemini, Cursor and
other agents) build **apps for Amazfit smartwatches** with Zepp OS.

Zepp OS is a niche platform: assistants tend to invent APIs, mix up what runs on the watch and what
runs on the phone, and miss traps that only show up on the device. This skill gives them references
with a source for every API, a working project to start from and the fixes found on a real watch.

```
            WATCH                                  PHONE (optional)
  pages · sensors · storage                 inside the Zepp app:
  alarms · notifications        <-- BLE -->   Side Service   the Internet
  App Service · widgets                       Settings App   settings
```

It covers the watch only: it does not produce Android, iOS or Wear OS applications.

## What you get

- **A guide the AI follows** ([`SKILL.md`](skills/zepp-os-miniapp/SKILL.md)): scope, rules, design for
  the wrist, common errors with their remedy, checks before saying "done".
- **References**, where every API has its minimum API_LEVEL and a link to its official page:
  [`app.json`, devices and permissions](skills/zepp-os-miniapp/references/app-json.md),
  [pages and UI](skills/zepp-os-miniapp/references/ui.md),
  [device APIs](skills/zepp-os-miniapp/references/device-api.md),
  [background work, notifications, widgets and cards](skills/zepp-os-miniapp/references/background-and-widgets.md),
  [the optional phone side](skills/zepp-os-miniapp/references/phone-side.md).
- **A watch app to start from**, "Daily Count": a counter with a daily goal, today's steps and the last
  7 days. Round and square screens, two languages, no dependencies, tests that run in Node.

Some of the traps it covers: `unconsistent stack size` in `zeus build`, `invalid property name` in
`zeus preview`, pages destroyed when another one opens, timers that never fire in an App Service, the
`@zos/crypto` digest that ignores its input on the Active 2, tasks cut short when the wrist drops.

## Requirements

- Node.js 22+ and zeus-cli (`npm install -g @zeppos/zeus-cli`)
- An Amazfit watch with API_LEVEL 3.0 or higher (GTR 4, Balance, Bip 6, Active 2, T-Rex 3 and others:
  see the [list](skills/zepp-os-miniapp/references/app-json.md#devices))
- The Zepp app on your phone with developer mode, and a Zepp developer account to publish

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

> Make an app for my Amazfit Active 2 that reminds me to drink every two hours.

> Show my heart rate in large digits, on a Bip 6.

> `zeus build` fails with "unconsistent stack size": find out why.

### Without an AI

```
cp -r skills/zepp-os-miniapp/template my-app
cd my-app
npm test
zeus build
zeus preview        # scan the QR code with the Zepp app (developer mode)
```

## What has been tried

| | Status |
| --- | --- |
| Recorder, screen kept on, SHA-256 defect | used on an Amazfit Active 2 (Round), firmware 7.26.0.3, as part of a larger app |
| Template "Daily Count" | used on an Amazfit Active 2 (Round), firmware 7.26.0.3: counter, vibration, steps, saved data, history. Square screens: builds with zeus-cli 1.10.3, **not yet tried on a watch** |
| Everything else in the references | read in the official documentation in December 2026, **not tried** |

Reports from other watches are welcome.

## Repository layout

```
skills/zepp-os-miniapp/     the skill (copy this folder)
  SKILL.md                  guide for the AI
  references/               app-json, ui, device-api, background-and-widgets, phone-side
  scripts/                  patch for ZML, only for apps that use the phone
  template/                 watch app project, with tests
prompts/                    prompt for chat assistants
tools/                      packaging script
tests/                      checks on documents, zip and ZML patch
```

To make watch faces instead, see [WatchFaceSkill](https://github.com/antann/WatchFaceSkill).

## Licence

[MIT](LICENSE) © 2026 Antonio Annunziata <antann@gmail.com>.
Zepp, Zepp OS and Amazfit are trademarks of Zepp Health; this project is not affiliated with them.
