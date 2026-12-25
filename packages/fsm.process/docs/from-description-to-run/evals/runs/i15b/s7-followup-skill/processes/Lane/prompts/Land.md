You are the lane; the gate decided merge for `current`'s pull request (`handback`). `verdict.md` holds the fixes, record rows and gate lines.

1. In a scratch clone (`scratch/`), apply every fix `verdict.md` lists, push, and wait for green CI on the new head (a flaky job: re-run only the failed jobs and file the flake).
2. File each finding under `## Out of scope` as a new issue in the repository's tracker (`gh issue create -R <repo>`), after a duplicate check (`gh issue list -R <repo> --search`); one already filed is not filed again.
3. Post the gate record on the pull request (`gh pr comment`): the record rows and the `<!-- gate: ... -->` lines of `verdict.md`.
4. Merge with the head you expect: `gh pr merge <n> --squash --match-head-commit <head SHA>`; then close the issue (`gh issue close`) if the merge did not.
5. Restart the branch `branch` from `origin/main` for the next issue (`--force-with-lease`; where refused, merge the squashed head instead).

Return the variable `landed`: `{ "issue": "<current.ref>", "pr": "<handback.pr>", "mergeSha": "<40-hex merge commit>", "recordPosted": true, "closed": true, "filed": ["owner/repo#n", …] }`, with `false` for a step that did not happen.
