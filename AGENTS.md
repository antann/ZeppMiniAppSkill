# Instructions for AI agents

This repository contains one Agent Skill: **`skills/zepp-os-miniapp/`**.

When the user wants to create, modify, debug or review a Zepp OS mini app for an Amazfit watch, or
make a watch exchange data, files or audio with an Android app:

1. Read `skills/zepp-os-miniapp/SKILL.md` first and the reference it points to for the task.
2. Start from `skills/zepp-os-miniapp/template/` instead of writing a project from scratch; for the
   Android side use `skills/zepp-os-miniapp/android-bridge/`.
3. Copy them to the user's own workspace: never work inside `skills/`.
4. Do not invent Zepp APIs, and say what has not been tried on a real watch.

For watch faces, this is not the right skill: see <https://github.com/antann/WatchFaceSkill>.

Working on the skill itself: see `CONTRIBUTING.md` and run its checks before committing.
