The issue tracker is the folder named by `tracker` (`issues/<number>.json`: `kind`, `title`, `created`, `state`, `labels`). Labels are the tracker's strings: the ready-for-agent role's string is `labels["ready-for-agent"]`.

List the open items carrying the ready-for-agent role, oldest first. Write `ready.md`: `# Ready for agents (<count>)`, then one line per item, `- [issue] #60 <title> (<created>)`. Return `ready` as `{ "count", "items": [{ "number", "kind", "summary" }] }`. If the tracker folder cannot be read, fail.
