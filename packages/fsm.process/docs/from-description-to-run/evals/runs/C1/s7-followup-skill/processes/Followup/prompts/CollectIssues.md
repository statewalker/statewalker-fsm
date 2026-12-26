Before anything else, read these four, whole: `docs/process/README.md` (the landing order and the release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first) and `docs/agents/issue-tracker.md` (the claims).

Collect the follow-up issues. Start from what the human named: the root ticket `rootTicket`, whose comments link the follow-ups, or the list `issues`. Read only: claim nothing and comment nothing yet.

1. Check three things on each issue: it is open; it has no live claim; it is not a duplicate. Set aside an issue that fails one, with the reason.
2. Group the rest by repository. Take each repository's layer from the project table in `docs/projects.md` (1 is the lowest) and sort the repositories by it, lower layers first. In `dependsOn` put the ids of the repositories of this set, in lower layers, whose packages it depends on.
3. Order the issues within a repository: bugs before features; an issue that another one builds on before that other one, even when that puts a feature before a bug; then by issue number.

Return:
- `candidates`: every issue named, with `ref` (`owner/repo#n`), `open`, `liveClaim` and `duplicateOf` (the other issue, or empty);
- `repositories`: each with `id` (a lower-case slug of owner/repo, such as `acme-core`), `repository`, `layer`, `dependsOn` and `issues`, each with `ref`, `number`, `title`, `kind` (`bug` or `feature`), `buildsOn` (refs in the same repository) and `position` (from 1);
- `setAside`: `ref` and `reason`;
- `rootTicketKind`: `wayfinder` or `ordinary`, as `docs/agents/issue-tracker.md` tells them apart, or `none` when `rootTicket` is empty;
- `event`: `collected`, or `nothingToDo` when every issue is set aside.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
