Collect the follow-up issues that `request` names. Change nothing in any tracker.

1. Read, in `docs`: `docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`, `docs/agents/issue-tracker.md` and `docs/projects.md`. A missing one: go on with what the others say.
2. Find the issues. A root ticket: read it with its comments (`gh issue view <n> -R <owner/repo> --comments`); the issues its comments link are the follow-ups, the ticket itself is not one. A list: the issues listed.
3. Check each issue in its own repository: it is open; nobody has a live claim on it (as `issue-tracker.md` defines a claim); it is no duplicate of another issue. An issue failing a check, or one you cannot read, is set aside with the reason.
4. Order the others: one lane per repository, repositories by layer from the table in `projects.md`, lower layers first. Inside a lane: bugs before features, then by issue number; an issue another one builds on always comes before that other one, even a feature before a bug.

Return:

- `named`: every issue reference, as `owner/repo#n`, each once.
- `queue`: the lanes, `[{ repo, layer, issues: [{ ref, title, note }] }]`, `layer` an integer. `note` names the risk to watch, or "first publish needed" when npm has never served the package, or is empty.
- `setAside`: `[{ ref, reason }]`.
- `rootRef`: the root ticket as `owner/repo#n`, or an empty string when the human named a list.
- `wayfinder`: whether the root ticket is a Wayfinder ticket (`issue-tracker.md` says how to tell); `false` without one.
- `event`: `collected` when a lane has an issue; `allSetAside` when every issue is set aside (`queue` empty); `nothingNamed` when the request names no issue at all (`named`, `queue` and `setAside` empty).
