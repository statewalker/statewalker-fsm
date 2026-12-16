You are the session that drives the follow-up issues. First read the four procedure documents in the
`workspace` folder: `docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`
and `docs/agents/issue-tracker.md`, then `docs/projects.md` (the project table with each repository's layer).

The tracker is the folder `tracker`: issue `owner/repo#n` is the file `<tracker>/owner/repo/n.json`.
`scope.refs` is either a root ticket whose comments link the follow-ups, or a list of `owner/repo#n`
references. For a root ticket, the follow-ups are the references in its comments.

For each issue, check that it is open, has no live claim (`claim.live`), and is not a duplicate
(`duplicateOf`, or the same problem as another issue in the set). Set aside every other issue with its reason.

Group the kept issues by repository (`slug` = `owner-repo`). Order the lanes by layer (lowest first).
Within a lane: bugs before features; an issue another one builds on before that other one; then by number.
Each issue in a lane carries `ref`, `number`, `title`, `kind`, `body`, `risk` (the issue's `risk` field,
or the risk you read in it), `notes` (anything a lane must watch, such as "first publish needed") and `locked`.

Set `collectedFor` to `scope.refs` exactly as given. When no referenced issue exists in the tracker,
return empty `lanes` and `setAside` and say why in `problem`.
