# Issue tracker
## Claims
A claim is a comment `Claimed by <session>`; it is live until released or 24h without activity.
## Checkpoints
A checkpoint is a `Progress:` comment with a table, then one `Waiting on human: …` line per blocked item.
## Tracker file (this environment)
The tracker is a JSON file: `issues` (by ref), `prs` (by ref), `comments` (ref → list of strings), `labels` (ref → list), `npm` (package → versions). Edit it with node or jq; keep it valid JSON.
