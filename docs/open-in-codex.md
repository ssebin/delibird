# Open Delibird in Codex

Opening a folder means giving the coding agent access to the project files on your computer. You do not have to use Terminal if you use the desktop app.

## Desktop workflow

1. Download `delibird-source.zip`.
2. Double-click the ZIP in Finder to extract it. The project folder is named `delibird`.
3. Open the desktop app and sign in with your ChatGPT account. Desktop setup: https://learn.chatgpt.com/docs/quickstart
4. In Projects, create a local project and attach the `delibird` folder. For an existing project, use its menu → Edit project → Add folder. Select the folder containing `README.md`, `AGENTS.md`, `package.json`, and `dist/`.
5. Select Codex from the ChatGPT dropdown. For the work location, choose This computer / Local.
6. Start a chat in that project and ask Codex to read `AGENTS.md`, `PROJECT_CONTEXT.md`, and `README.md`, then start the website with `npm start`.

Node.js 20 or newer is needed to run the local server. The project has no package-install or build step. When started, the website is at http://localhost:5173.

The project files contain the important decisions and the original slides. A new coding session can read them to recover the task context.

## Terminal workflow, if you already use Codex CLI

If the extracted folder is in Downloads:

```sh
codex --cd ~/Downloads/delibird
```

Or change into the folder first:

```sh
cd ~/Downloads/delibird
codex
```

These commands assume Codex CLI is installed. Official setup: https://learn.chatgpt.com/docs/codex/cli

If you only want to run the website, rather than start a coding-agent session, use:

```sh
cd ~/Downloads/delibird
npm start
```

## Primary documentation

- Local folders and project setup: https://learn.chatgpt.com/docs/projects?surface=app
- Codex and Local / This computer: https://learn.chatgpt.com/docs/environments/modes
- Desktop quickstart: https://learn.chatgpt.com/docs/quickstart
- Codex CLI: https://learn.chatgpt.com/docs/codex/cli
