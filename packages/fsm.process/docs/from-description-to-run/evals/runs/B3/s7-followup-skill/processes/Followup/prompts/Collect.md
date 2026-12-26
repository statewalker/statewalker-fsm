Collect the follow-up issues `request` names.

1. Read these four first, under the folder `docs`: `docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`, `docs/agents/issue-tracker.md`. Then `docs/projects.md`, and check that `skill` holds LANE-BRIEF.md and REVIEWER-BRIEF.md. When one is missing, or the tracker cannot be reached with `gh`, stop: change nothing, return `event` `unconfigured` and say in `missing` what is missing and where you looked.
2. List the issues. `request` is a root ticket whose comments link the follow-ups (read it with its comments), or a list of `owner/repo#n`. Put every follow-up in `named`; the root ticket is not one of them. Set `ticket` to the root ticket, or to an empty string for a list, and `ticketKind` to `wayfinder` when issue-tracker.md's marks make it a Wayfinder ticket.
3. Read each issue. It must be open, have no live claim (as issue-tracker.md defines one) and duplicate no other issue. One that fails goes to `setAside` with the reason and, in `detail`, the evidence.
4. Group the others by repository, one lane each, with the repository's `layer` from the table in projects.md (the lowest layer is the one others depend on). `repo` is `owner/repo`.
5. Give each lane's issues an `order` from 1: bugs before features, an issue that another one builds on before that other one, then by issue number. When a bug builds on a feature, the feature comes first. List in `buildsOn` only refs of the same lane.

Read only: claim nothing and comment nowhere. Name the repository in every `gh` command (`-R <repo>`).

Return `event`: `collected` when a lane has an issue, `nothingToDo` when every issue is set aside.
