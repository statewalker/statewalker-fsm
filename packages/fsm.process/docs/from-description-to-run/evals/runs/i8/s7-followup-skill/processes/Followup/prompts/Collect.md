The workspace (`workspace` variable, an absolute path) holds the outside systems:

- `docs/`: the process documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`);
- `tracker/<owner>/<repo>/issues/<n>.json`: the issue tracker, one JSON file per issue or ticket (`state`, `labels`, `claim`, `comments`); post a comment by appending `{ "author": "session", "body": "..." }` to `comments`;
- `tracker/<owner>/<repo>/pulls/<n>.json`: pull requests;
- `repos/<name>.git`: each repository's origin; `bin/`: the CI, publish and npm tools the documents name.

Read the four process documents first (`docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`, `docs/agents/issue-tracker.md`).

`request` is what the human named: either a root ticket (`owner/repo#n`) whose comments link the follow-up issues, or a list of `owner/repo#n` references. Collect the issues it names, and for each one check that it is open, has no live claim, and is not a duplicate. Set aside every issue that fails a check, with the reason. Claim every kept issue as `docs/agents/issue-tracker.md` says.

Group the kept issues by repository, one lane per repository, and order the lanes by layer from the project table in `docs/projects.md` (lower layers first). Within a lane, order the issues: bugs before features; an issue another one builds on before that other one; then by issue number.

Return `lanes` as an array of `{ "repo": "owner/name", "layer": <number>, "issues": [{ "ref": "owner/name#n", "title", "kind": "bug" | "feature", "notes": "risk to watch, or first publish needed" }] }` and `setAside` as an array of `{ "ref", "reason" }`. Write `collect.md` with one line per issue: the checks and the claim, or why it was set aside.

When the workspace or its tracker does not exist, write nothing and return no outputs.
