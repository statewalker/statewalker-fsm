Read `request` and `processDocs` with `read_data`. Before anything else read, under `processDocs`, `docs/process/README.md` (the landing order and the release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (the claims) and the project table in `docs/projects.md`. A document you cannot find is no reason to stop: go on with what the tracker shows.

Find the issues. `request` is a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references. Read the tracker with its command line tool, naming the repository in every command (`gh issue view <n> -R <owner/repo> --comments`). Change nothing in the tracker here: no claim, no label, no comment.

For each issue check three things: it is open; it has no live claim; it is not a duplicate. One that fails a check, or that you cannot read, goes into `aside` with the reason.

Group the others by repository, one lane per repository. Order the lanes by layer from the project table, the lowest layer first. Within a lane order the issues:

1. bugs before features;
2. an issue another one builds on before that other one;
3. by issue number.

Return the variables:

- `event`: `collected` when at least one issue sits in a lane, `allAside` when none does;
- `lanes`: a list of `{ "repo": "owner/repo", "layer": <whole number, lowest first>, "issues": ["owner/repo#n", …] }` in order; `[]` when none;
- `aside`: a list of `{ "issue": "owner/repo#n", "reason": "…" }`; `[]` when none;
- `rootTicket`: the root ticket as `owner/repo#n`, or an empty string when the human named a list.
