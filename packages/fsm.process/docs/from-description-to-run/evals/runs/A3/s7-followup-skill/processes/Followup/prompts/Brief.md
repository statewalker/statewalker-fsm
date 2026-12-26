Read the template at `laneBriefTemplate` and write `lane-brief.md` from it: the brief every lane gets, whatever its repository. Leave out the placeholders for repository, checkout, branch and issues: each lane is told its own.

Keep all the template's rules, and make sure these three sections hold at least this:

- `## Working an issue`: claim the issue, tests first, one issue at a time on the lane's one branch; the branch is restarted from `origin/main` only after its previous pull request has merged, then pushed with `--force-with-lease` (where that push is refused, merge the previous pull request's squashed head instead); never restart it over an open pull request; for a CI flake, re-run only the failed jobs and report it, never retry inside a test or push an empty commit; a problem outside the issue's scope is reported, never fixed in the pull request.
- `## Handing back`: hand back the pull request, its head commit and the ticket once the checks on that head are green; the session runs the gate; the lane never merges before its verdict.
- `## Shared container`: port 0 for every server, never a reviewer's scratch clone, stop only processes you started and never by name, findings returned as text; waits on checks run in the background with a long timeout.

When the template is missing, write the three sections from the lists above. Return `event`: `briefed`.
