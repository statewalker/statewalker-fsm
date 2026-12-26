Read these four documents of the hub first, whole: `docs/process/README.md` (landing order and release),
`docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first) and
`docs/agents/issue-tracker.md` (claims). Return them in `docsRead`, as those paths. If the hub or one of them
is missing, submit nothing and say which.

Then collect the issues `request` names: a root ticket's comments link its follow-ups, or it is a list of
`owner/repo#n` references. Change nothing in the trackers here. For each issue, check that it is open, that it has no live
claim, and that it is not a duplicate; an issue failing one goes in `setAside` with the reason.

Group the others by repository, one lane each. Order the lanes by layer, from the project table in
`docs/projects.md` of the hub, the lowest layer first (`layer`: an integer, lower lands first). Order the issues of a lane:
bugs before features; an issue that another one builds on before that other one, also when a bug builds on a
feature; then by issue number.

Return:

- `event`: `collected`, or `nothingCollected` when every issue is set aside (then `lanes` is empty);
- `rootTicket`: the root ticket as `owner/repo#n`, `""` when the human gave a list; `rootKind`: `wayfinder` for a
  Wayfinder ticket, `ticket` for another, `none` for a list;
- `issues`: every follow-up found, as `owner/repo#n`;
- `lanes`: `[{ repo, layer, issues: [{ ref, title, kind, position, buildsOn, notes }] }]`, `kind` `bug` or `feature`,
  `position` 1, 2, 3… in the lane's order, `buildsOn` the references of the lane's issues it builds on, `notes` the risk to
  watch or "first publish needed" (`""` when none);
- `setAside`: `[{ ref, reason }]`, `[]` when none.
