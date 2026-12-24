# Instructions for AI agents

This repository contains one Agent Skill: **`skills/zepp-os-miniapp/`**.

When the user wants to create, modify, debug or review an app for an Amazfit watch with Zepp OS:

1. Read `skills/zepp-os-miniapp/SKILL.md` first and the reference it points to for the task.
2. Start from `skills/zepp-os-miniapp/template/` instead of writing a project from scratch.
3. Copy it to the user's own workspace: never work inside `skills/`.
4. Solve it on the watch. Only if the app needs the Internet or settings on the phone, read
   `skills/zepp-os-miniapp/references/phone-side.md`.
5. Do not invent Zepp APIs, and say what has not been tried on a real watch.

Android, iOS and Wear OS applications are out of scope. For watch faces, this is not the right skill: see
<https://github.com/antann/WatchFaceSkill>.

Working on the skill itself: see `CONTRIBUTING.md` and run its checks before committing.
