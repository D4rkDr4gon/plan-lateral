# plan-lateral

![Illustration of plan-lateral in Spanish: the chat on the left; on the right, the plan with a comment being typed under one line and "Start the plan" at the end](assets/linkedin.png)

A side panel for the plan, for **Claude Code** and **opencode**. Ask for a plan and it opens beside the chat instead of inside it. Comment on any line, even while the agent is working: each comment reaches it at once and it corrects only that line. When the plan is right, start it from the panel.

- One plan per session: sessions never overwrite each other's.
- Comments follow their line when the plan changes, and leave once the line is corrected.
- The agent empties the plan when its last step is finished and verified.
- English by default, Spanish as an option. *([En español](#en-español))*

## Claude Code

At the prompt of a terminal session:

```
/plugin install plan-lateral --marketplace D4rkDr4gon/plan-lateral
```

Answer `y` to add the marketplace, then choose the scope and the language. From a shell:

```
claude plugin install plan-lateral --marketplace D4rkDr4gon/plan-lateral
```

It needs a Claude Code version that supports plugin hook modules (developed on 2.1.358). If the panel does not show, try `/tui fullscreen` or a wider terminal.

| Action | How |
| --- | --- |
| Pick a line | click, or `↑` / `↓` |
| Comment on it | double click, or `Enter` |
| Start the plan | last row of the panel |
| Open, close or clear the panel | `/plan-lateral open`, `close`, `clear` |

The plan is a Markdown file in `~/.claude/plan-lateral/`, so depending on your permission mode Claude Code may ask before writing it. `/clear` removes the session's plan.

Some Claude Code versions have a plan sidebar of their own. With both on, a plan may open in either.

## opencode

```
opencode plugin -g opencode-plan-lateral@D4rkDr4gon/plan-lateral
```

That adds the plugin to `opencode.json` (the tools the agent writes the plan with) and to `tui.json` (the sidebar), both in `~/.config/opencode/`; it needs to be in both. Keep that short form: with a `git+https://` address opencode loads the tools but not the sidebar.

Restart opencode. Comments sent while the agent works join the running turn at its next step. The first start after adding a plugin can take a couple of minutes while opencode downloads its dependencies. It needs opencode 1.18 or later (1.x).

| Action | How |
| --- | --- |
| Comment on a line | click it in the sidebar |
| Start the plan | click "Start the plan" |
| Do either from the keyboard, or with the sidebar hidden | `/plan-lateral` |
| Clear the plan | `/plan-lateral-clear` |

opencode shows its sidebar on wide terminals. Starting the plan from the read-only `plan` agent switches that message to `build`. Plans are kept in `~/.local/state/opencode-plan-lateral/`; the agent writes them with the plugin's own tools and never touches your project to do so. With a remote server (`opencode attach`), the sidebar cannot see the plan, because it reads the file on its own machine.

For Spanish, change the entry in both files to:

```json
{
  "plugin": [["opencode-plan-lateral@D4rkDr4gon/plan-lateral", { "language": "es" }]]
}
```

## Development

```
claude plugin validate claude-code
claude plugin test claude-code
npm install && npm run typecheck && npm test
npm run compile
```

Run `npm run compile` after changing `opencode/tui.tsx` and commit the resulting `tui.js`: opencode loads that one.

To try local changes: `claude --plugin-dir ./claude-code`, or the folder's absolute path as the `plugin` entry in opencode.

## En español

Panel lateral con el plan de trabajo, para Claude Code y opencode. Pedí un plan y se abre al costado del chat: comentás cualquier línea, aunque el agente esté trabajando, y lo empezás desde el panel. Se instala con los comandos de arriba; para tenerlo en español, elegí `es` como idioma al instalarlo en Claude Code o usá la opción `"language": "es"` en opencode.

## License

[MIT](LICENSE)
