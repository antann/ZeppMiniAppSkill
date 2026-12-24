# Using the skill in a chat assistant

For chat assistants that accept files but do not install skills. The assistant writes the project;
**you** build and install it on your computer, because zeus needs Node and your Zepp login.

1. Get `zepp-os-miniapp.zip` from the repository Releases, or build it with
   `python tools/package_skill.py`.
2. Start a new chat, upload the zip and paste the prompt below, filling in the angle brackets.
3. Download the project, then in a terminal:
   ```
   npm install -g @zeppos/zeus-cli
   zeus login
   cd <Project>
   zeus preview        # scan the QR code with the Zepp app (developer mode)
   ```
   Only if the app uses the Internet or has settings on the phone, run `npm install` before `zeus preview`.

## Prompt

```text
I uploaded zepp-os-miniapp.zip (an Agent Skill). Unzip it, read zepp-os-miniapp/SKILL.md and the
references it points to, then follow it. Start from its template, in a folder outside the skill.

- app: <what it does>
- watch: <model, for example Amazfit Active 2 Round; or: round / square screen>
- does it need the Internet? <no / yes, for what>

Do not invent Zepp APIs. If you cannot run zeus here, say so and tell me what to run. Give me the
project folder as a zip and list what still has to be tried on the real watch.
```
