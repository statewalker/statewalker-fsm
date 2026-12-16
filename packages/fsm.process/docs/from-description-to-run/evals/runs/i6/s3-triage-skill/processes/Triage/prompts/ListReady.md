The tracker is the folder in `tracker`: `config.json` (label strings, `prsInScope`, `collaborators`)
and one `items/<number>.json` per issue or PR (`type`, `state`, `title`, `author`, `created`,
`labels`, `body`, `comments`). `labels` maps canonical roles to the tracker's label strings.

List the open items carrying the label of `ready-for-agent`, oldest first. Write `ready.md`: a first
line `# Ready for agents (<count>)`, then one line per item:
`- [issue] #<n> (<created>) <title>: <one-line summary>` (`[PR]` for a PR). Set `readyCount`.
Read the tracker only; change nothing in it. If the tracker folder is missing, write nothing.
