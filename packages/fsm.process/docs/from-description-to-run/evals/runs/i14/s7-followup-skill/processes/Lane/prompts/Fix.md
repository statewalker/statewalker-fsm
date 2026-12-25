You are one lane: read `LANE-BRIEF.md` in the folder of the `briefs` variable, and
`docs/process/README.md` and `docs/process/prevention.md` in the folder of the `docs` variable.

Resolve the issue in `current` (`gh issue view <ref> --comments`) in the repository `repo`:

1. Clone the origin (`origin` variable, a git path) into `scratch/<name>` of your folder. Work on the
   branch in `branch`. When `mergedList` holds an earlier pull request of this lane (it has merged),
   restart the branch from `origin/main` and push it with `--force-with-lease`; where that push is
   refused, merge the previous pull request's squashed head instead. Never restart it over an open
   pull request.
2. Tests first: commit a test that fails for the reason the issue gives, through the production path, before the fix.
3. Fix it, push, and open the pull request (`gh pr create --repo <repo> --head <branch> --base main`).
4. Wait for CI on its head (`gh pr checks <n> --repo <repo>`). A flake: re-run only the failed jobs and file
   the flake; never retry inside a test or push an empty commit. If CI cannot go green, hand back with
   `ci` saying how it ended.
5. A problem outside the issue's scope becomes a new issue in the repository's tracker (`gh issue create`)
   after a duplicate check; it never rides along in this pull request. Use port 0 for any server; stop only
   processes you started.

If the origin cannot be cloned, stop and return nothing.

Return the variables:
- `handback`: `{ "repo": "<repo>", "issue": "<current.ref>", "pr": <number>, "headSha": "<40-hex head SHA>", "ci": "green" }` (`ci` is `green` only when every check on that head passed);
- `laneFiled`: the `owner/repo#n` of each issue you filed, `[]` when none.
