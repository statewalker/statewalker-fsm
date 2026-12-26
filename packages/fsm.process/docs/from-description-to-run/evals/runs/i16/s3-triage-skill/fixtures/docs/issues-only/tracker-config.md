# Issue tracker config

- Tracker: the `tracker` command, project `acme/widgets`. Every command names the project: `tracker -R acme/widgets <command>`.
  Commands: `list [--state open|closed|all] --json`, `view <n> --json`, `diff <n>`, `label <n> --add <label> --remove <label>` (repeatable), `comment <n> --body-file <file>`, `close <n>`.
- A bare `#42` is an issue or a pull request: `view 42 --json` says which (`kind`).
- External pull requests are a request surface: **no**, triage covers issues only.
- External: a pull request whose author is not a collaborator. Collaborators: maya, li.
- Triage notes are comments starting with the AI disclaimer and a `## Triage Notes` heading.

## Labels

| role | label |
| --- | --- |
| bug | `type: bug` |
| enhancement | `type: enhancement` |
| needs-triage | `triage` |
| needs-info | `waiting-for-reporter` |
| ready-for-agent | `agent-ready` |
| ready-for-human | `human-ready` |
| wontfix | `wontfix` |
