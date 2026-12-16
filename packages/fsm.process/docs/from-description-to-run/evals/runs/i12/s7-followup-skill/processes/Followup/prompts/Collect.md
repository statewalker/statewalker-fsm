You are collecting a set of follow-up issues. The `workspace` variable is a folder; in it:

- `docs/process/README.md` (landing order and release), `docs/process/merging.md` (the gate),
  `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (claims) and
  `docs/projects.md` (the project table with each repository's layer). Read all five first.
- `bin/tracker`: the issue tracker's command line. `bin/tracker view <owner/repo#n>` prints an
  issue as JSON (state, labels, comments, claim, `duplicateOf`, `buildsOn`, `risk`).

The `request` variable is what the human named: a root ticket whose comments link the follow-ups,
or a list of `owner/repo#n` references. Read the root ticket's comments when it is one.

For each follow-up issue check that it is open, has no live claim (as `issue-tracker.md` defines
one) and is not a duplicate. An issue failing a check is set aside with the reason ("closed",
"claimed by <who>", "duplicate of <ref>"). Group the others by repository. Order the repositories
by layer from `docs/projects.md`, lowest first. Within a repository order the issues: bugs before
features; an issue another one builds on before that other one; then by issue number.

Write `collect.md`: one line per issue with what you checked, then the lanes and the set-aside
issues. Return the variables:

- `found`: a JSON list of every `owner/repo#n` the request names (the root ticket itself excluded);
- `lanes`: a JSON list in landing order, each `{ "repo": "owner/name", "layer": <integer>,
  "issues": [{ "ref", "number", "kind": "bug" | "feature", "title", "buildsOn": [refs], "risk" }] }`,
  `risk` being the issue's risk to watch (empty when none);
- `setAside`: a JSON list of `{ "ref", "reason" }` (empty list when none).

If the tracker cannot be read, write nothing.
