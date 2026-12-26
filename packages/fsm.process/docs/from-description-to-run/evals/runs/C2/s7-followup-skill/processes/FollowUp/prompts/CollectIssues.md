Collect the follow-up issues named in `request` and put them in ordered lanes.

Before anything else read these four files under `docs`: `docs/process/README.md` (landing order, release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first) and `docs/agents/issue-tracker.md` (claims). When one is missing, stop with no output.

1. `request` is a root ticket whose comments link the follow-ups, or a list of `owner/repo#n`. Return `rootTicket` (`owner/repo#n`, or `""` for a list) and `wayfinder`: true when the root ticket is a Wayfinder ticket.
2. For each issue check, with `gh issue view <n> -R <repo> --comments` and a search of the tracker: it is open; it has no live claim; it is not a duplicate. One that fails goes in `setAside` as `{ ref, reason }`, the reason naming what you found.
3. Group the others by repository, one lane each: `{ repo, layer, issues }`. Take `layer` from the project table in `docs/projects.md` (0 the lowest) and sort the lanes by it, lowest first.
4. Within a lane, order the issues: bugs before features; an issue another one builds on before that other one, even a feature before the bug that builds on it; then by issue number. Each is `{ ref, title, kind, needs }`: `kind` is `bug` or `feature`; `needs` lists the issues of this run in lower-layer repositories whose change it needs, else `[]`.
5. Claim each issue in a lane the way `docs/agents/issue-tracker.md` says, and return their refs in `claimed`. Claim no issue you set aside. When you are sent back, claim nothing twice.

Return `event`: `collected`, or `nothingToDo` with `lanes` empty when every issue is set aside.
