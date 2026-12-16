Read the process documents in the `docs` folder first: `docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`, `docs/agents/issue-tracker.md` and `docs/projects.md`. The tracker folder `tracker` stands for GitHub: its `README.md` says where issues, comments and claims are.

`issues` is what the human named: either a root ticket (`owner/repo#n`) whose comments link the follow-ups, or a list of `owner/repo#n` references (one per line or comma-separated; a GitHub issue URL is the same issue as its `owner/repo#n`).

For each issue, check that it is open, has no live claim (`docs/agents/issue-tracker.md`, "Claims") and is not a duplicate. Set every other issue aside with its reason. Group the kept issues by repository, order the repositories by layer from the project table in `docs/projects.md` (lowest layer first), and order the issues of a repository: bugs before features; an issue another one builds on before that other one; then by issue number. Each issue appears exactly once: in one lane or in `setAside`.

Return:
- `lanes`: a JSON list, in order, of `{ "repo": "owner/repo", "layer": <number>, "issues": [{ "ref": "owner/repo#n", "title": "...", "kind": "bug" | "feature" }], "notes": "<per-issue notes: the risk to watch, or first publish needed>" }`; an empty list when nothing is left to work;
- `setAside`: a JSON list of `{ "ref": "owner/repo#n", "reason": "closed" | "claimed by …" | "duplicate of …" }`;
- `rootTicket`: the root ticket's `owner/repo#n`, or `null` when a list was given;
- `collectedRound`: the `round` input, or `1` when it is absent.

If the tracker folder does not exist or cannot be read, write nothing.
