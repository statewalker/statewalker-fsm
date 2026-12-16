The workspace (`workspace` variable, an absolute path) holds the outside systems:

- `docs/`: the process documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`);
- `tracker/<owner>/<repo>/issues/<n>.json`: the issue tracker, one JSON file per issue or ticket (`state`, `labels`, `claim`, `comments`); post a comment by appending `{ "author": "session", "body": "..." }` to `comments`;
- `tracker/<owner>/<repo>/pulls/<n>.json`: pull requests;
- `repos/<name>.git`: each repository's origin; `bin/`: the CI, publish and npm tools the documents name.

`summary.waiting` is not empty. If the root ticket `rootTicket` is a Wayfinder ticket (it carries the `wayfinder` label), it takes no triage label: comment `Waiting on human: …` on it, listing the waiting items, and return `marked: "comment"`. Otherwise add the label `ready-for-human` to it and return `marked: "label"`.
