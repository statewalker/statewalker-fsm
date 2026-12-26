Read the variables `verdict`, `gateEnd`, `handback`, `current`, `kind`, `repo`, `origin`, `branch` and `docsDir` with `read_data`; read `docsDir/docs/process/merging.md` (the record) and `docsDir/docs/agents/issue-tracker.md`.

When `gateEnd` is `approved` (the decision is merge):

1. In your clone (`git clone <origin> scratch/repo`, check out `branch`), make the fix of every finding of `verdict.findings` with a `recordRow`, push, and wait for CI on the new head to go green (`gh pr checks`; flakes: re-run only the failed jobs, file the flake).
2. Post the record on the pull request: one comment holding each finding's `recordRow` and `gateLine`.
3. Merge with the expected head: `gh pr merge <n> --repo <repo> --squash --match-head-commit <head SHA>`.
4. Close the issue `current.ref` (`gh issue close`) and file every out-of-scope finding (a title starting `out of scope:`) as a new issue after a duplicate check.

Return the variable `landed`: `{ "issue": "<current.ref>", "pr": <n>, "mergeSha": "<the bare 40-character merge commit SHA>", "headSha": "<the head merged>", "fixedFindings": ["<id>"], "recordPosted": true, "closed": true }`.

When `gateEnd` is `human`: leave the pull request open and comment `Waiting on human: <the exact steps the human must take>` on the issue `current.ref` (for the version pull request, `kind` `release`, on the pull request), naming the open critical findings when the passes ran out, else `verdict.steps`.

Return the variable `waiting`: `{ "ref": "<current.ref, or <repo>#<pr> for the version pull request>", "pr": <n>, "steps": "<the same steps>" }`.

Return the variable `filed`: refs of issues filed, `[]` when none.
