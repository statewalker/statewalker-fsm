Collect the follow-up issues that `request` names, and order them into one lane per repository.

First read, in the folder `homeRepository`: `docs/process/README.md` (landing order and release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (claims, checkpoints) and `docs/projects.md` (the project table with each repository's layer). Follow them; do not repeat them.

1. `request` is either one root ticket (`owner/repo#n`) whose comments link the follow-ups, or a list of such references. Read it with `gh issue view <n> -R <owner/repo> --json number,title,body,labels,state,comments`. The root ticket itself is not a follow-up.
2. For each follow-up issue check three things: it is open; it has no live claim (as `docs/agents/issue-tracker.md` defines one); it is not a duplicate of another open issue. An issue failing one is set aside, with that reason.
3. Order the issues within each repository: bugs before features; then an issue another one builds on before that other one; then by issue number.

This step changes nothing in any tracker: the lanes claim the issues.

Return the variables:

- `found`: the reference (`owner/repo#n`) of every follow-up issue named or linked, each once.
- `issues`: the issues to resolve, each `{ ref, repository, number, title, kind, buildsOn, layer, order, note }`: `repository` as `owner/repo`; `kind` `bug` or `feature`; `buildsOn` the references of issues in this set it builds on (`[]` when none); `layer` the repository's layer number in `docs/projects.md`, the lowest layer 1; `order` its place in its repository's lane, from 1; `note` the risk to watch or `first publish needed`, or an empty string.
- `setAside`: `{ ref, reason }` for every other one.
- `rootTicket`: the root ticket's reference, or an empty string when `request` is a list.
- `ticketKind`: `wayfinder` when the root ticket is a Wayfinder ticket (its label or title says so), `ticket` for any other root ticket, `none` without one.
- `event`: `collected`, or `nothingOpen` when every issue is set aside.
