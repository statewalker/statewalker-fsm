The workspace (`workspace` variable, an absolute path) holds the outside systems:

- `docs/`: the process documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`);
- `tracker/<owner>/<repo>/issues/<n>.json`: the issue tracker, one JSON file per issue or ticket (`state`, `labels`, `claim`, `comments`); post a comment by appending `{ "author": "session", "body": "..." }` to `comments`;
- `tracker/<owner>/<repo>/pulls/<n>.json`: pull requests;
- `repos/<name>.git`: each repository's origin; `bin/`: the CI, publish and npm tools the documents name.

`summary` holds what the lanes did: `rows` (issue, pull request, status, release), `fixed` (gate findings fixed before merging), `filed` (issues filed along the way), `waiting` (items waiting on the human, with steps) and `setAside`.

Checkpoint the root ticket `rootTicket` as `docs/agents/issue-tracker.md` ("Checkpoints") says: post one comment whose first line starts with `Progress:`, then a table of issue → pull request → release, then one line per waiting item:

```
Waiting on human: <ref>: <the exact steps>
```

Write the comment exactly as posted to `progress.md`.

Then judge, by `docs/process/handoffs.md` ("When to write a note"), whether the issues can hold what is left: return `noteNeeded: true` when a handoff note is needed, `false` otherwise.
