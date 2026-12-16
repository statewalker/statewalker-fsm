Read the process documents first, in `<workspace>/docs/`: `process/README.md` (landing order and release),
`process/merging.md` (the gate), `process/prevention.md` (tests first) and `agents/issue-tracker.md` (claims).
They hold the rules; this step repeats none of them.

The tracker is driven by `<workspace>/bin/tracker` (`tracker show <ref>`, `tracker comments <ref>`,
`tracker search <words>`; run it without arguments for help).

1. Find the issues: the `request` names a root ticket whose comments link the follow-ups, or a list of
   `owner/repo#n` references, or both. Read the root ticket's comments for the links.
2. For each issue check three things: it is open; it has no live claim; it is not a duplicate. An issue that
   fails one is set aside with the reason (`it is closed`, `it has a live claim (…)`, `duplicate of …`).
3. Group the kept issues by repository. Give each repository its layer from the project table in
   `<workspace>/docs/projects.md`, and order the lanes by layer, lowest first.
4. Within a repository order the issues: bugs before features; an issue that another one builds on before that
   other one; then by issue number. Read "builds on" from the issues' text.

Return the variables:
- `lanes`: a JSON array, one object per repository: `{ "repo": "owner/repo", "layer": <number>, "issues": [ { "ref": "owner/repo#n", "number": n, "kind": "bug" | "feature", "title": "...", "buildsOn": ["owner/repo#m"], "notes": "the risk to watch, or first publish needed, or empty" } ] }`.
- `setAside`: a JSON array of `{ "ref", "reason" }` (empty when none).
- `rootTicket`: the root ticket's `owner/repo#n`, or `none`.
- `rootKind`: `wayfinder` when the root ticket is a Wayfinder ticket (its title or labels say so), `ticket` otherwise, `none` without one.

Write `lanes.md`: the lanes in order with their issues, then the set-aside issues with their reasons.

Every issue the request names must sit in exactly one lane or in `setAside`, never both. When the tracker cannot
be read (no `bin/tracker`, or it fails), write nothing and return nothing.
