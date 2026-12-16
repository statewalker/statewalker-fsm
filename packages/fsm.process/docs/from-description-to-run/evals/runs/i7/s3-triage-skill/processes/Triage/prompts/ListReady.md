The issue tracker is the folder named by `tracker` (`items/<n>.json`, each with `kind`, `title`, `created`, `labels`, `state`). `labels` maps the canonical roles to the tracker's label strings. If the tracker folder is missing or unreadable, write nothing.

List the open items carrying the ready-for-agent label, oldest first, one line each (`- [issue] #<n> <title>` or `[PR]`), in `ready.md` under the heading `## Ready for agents (<count>)`. Return `readyCount`, their number.
