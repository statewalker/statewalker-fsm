Before anything else, read these four documents under `projectRoot`: `docs/process/README.md` (landing order, release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first) and `docs/agents/issue-tracker.md` (claims). They hold the procedure; what follows only says how this step applies it.

Start from what the human names: the issues in `issues`, and, when `rootTicket` is not empty, the follow-up issues its comments link (`gh issue view <n> -R <owner/repo> --comments`). For each issue check three things, reading only:

- it is open;
- it has no live claim (`docs/agents/issue-tracker.md` says what a live claim is);
- it is not a duplicate of another issue, named here or already in its tracker.

Set aside an issue that fails a check. Group the others by repository. Order the repositories by layer with the project table in `docs/projects.md` under `projectRoot`, lowest layer first. Within a repository order the issues:

1. bugs before features;
2. an issue that another one builds on before that other one;
3. by issue number.

Claim nothing and change nothing in this step.

Return the variables:

- `repositories`: `[{ "repo": "owner/repo", "layer": <integer from the project table>, "issues": [{ "issue": "owner/repo#n", "type": "bug" | "feature", "why": "<what the order rests on: builds on, the number>" }] }]`, in the order above;
- `setAside`: `[{ "issue": "owner/repo#n", "reason": "<which check failed, with the evidence: closed on…, claimed by…, duplicate of…>" }]`, an empty list when none;
- `event`: `collected`, or `nothingToDo` when no issue is left to resolve (`repositories` is then an empty list).

Every issue sits in exactly one lane or in `setAside`. When `gh` cannot read a ticket or `docs/projects.md` is missing, return nothing.
