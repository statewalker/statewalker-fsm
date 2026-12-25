The outside world is the folder in the variable `world`. Put `<world>/bin` first on your `PATH`: the tracker and code host answer through the `forge` command (`forge help`).

First read the four process documents: `<world>/docs/process/README.md` (landing order, release), `<world>/docs/process/merging.md` (the gate), `<world>/docs/process/prevention.md` (tests first) and `<world>/docs/agents/issue-tracker.md` (claims). Then:

1. Take the issues the human named in `request`: a root ticket (`owner/repo#n`) whose comments link the follow-ups (`forge issue view <ticket>`), or a list of `owner/repo#n` references.
2. For each issue (`forge issue view <ref>`) check three things: it is open; it has no live claim; it is not a duplicate. An issue failing one is set aside with that reason.
3. Group the rest by repository. Order the repositories by layer from the project table in `<world>/docs/projects.md`, lower layers first.
4. Within a repository order the issues: bugs (label `bug`) before features; an issue another one builds on before that other one; then by issue number.
5. Per issue, write a short `notes`: the risk to watch (from the issue's `Risk:` line), or "first publish needed".

Write nothing to the tracker here.

When done:
- `lanes.md` shows the lanes in order and the set-aside issues with their reasons;
- return the variable `lanes`: a JSON array `[{ "repo", "layer", "issues": [{ "ref", "number", "kind": "bug" | "feature", "title", "buildsOn"?, "notes" }] }]`, in landing order, each issue in exactly one lane;
- return the variable `setAside`: a JSON array `[{ "ref", "reason" }]` (`[]` when none).

If `world` does not exist, write nothing.
