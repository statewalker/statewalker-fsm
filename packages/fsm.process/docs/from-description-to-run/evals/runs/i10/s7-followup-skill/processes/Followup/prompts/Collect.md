You resolve a set of follow-up issues: the per-project issues a research ticket, a spec or a review filed, usually spread over several repositories.

First read the process docs under the folder in `docs`: `docs/process/README.md` (landing order and release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (claims), and the project table in `docs/projects.md` (each repository's layer).

The tracker is the command `<tracker>/tracker.sh` (run `sh <tracker>/tracker.sh help`): `view <owner/repo#n>` prints an issue as JSON with its comments.

1. Start from `request`: a root ticket whose body or comments link the follow-ups, or a list of `owner/repo#n` references.
2. For each issue check three things: it is open; it has no live claim (as `issue-tracker.md` defines one); it is not a duplicate. An issue that fails one is set aside with the reason.
3. Group the other issues by repository, one lane per repository. Order the lanes by layer from `docs/projects.md`, lower layers first.
4. Within a lane, order the issues: bugs before features; an issue another one builds on before that other one; then by issue number.

Do not change anything in the tracker.

Return the variables:
- `lanes`: a JSON array, in landing order, of `{ "repo": "owner/repo", "layer": <number>, "issues": [{ "ref": "owner/repo#n", "kind": "bug" | "feature", "title": "...", "buildsOn": "owner/repo#m" (only when it builds on another issue) }], "notes": "the risk to watch, or first publish needed, or empty" }`;
- `setAside`: a JSON array of `{ "ref": "owner/repo#n", "reason": "..." }` (empty array when none);
- `rootTicket`: the root ticket's `owner/repo#n` when the request named one, else an empty string.

Every issue sits in exactly one lane or in `setAside`. If the tracker command or the docs folder does not exist, return nothing.
