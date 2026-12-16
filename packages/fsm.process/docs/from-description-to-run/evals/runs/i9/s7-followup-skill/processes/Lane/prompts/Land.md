The gate decided merge for the pull request `pr` of `current` (`verdict.md` is in `verdict`):
1. Post the record on the PR: every `verdict.fixes[].row`, exactly, and each `gateLine` (`<workspace>/bin/forge pr comment`).
   With no fixes, post the record row the gate's rubric asks for a clean pass (`<workspace>/docs/process/merging.md`).
2. Merge with the expected head: `<workspace>/bin/forge pr merge <repo> <pr> --expected-head-sha <headSha>`.
3. Close the issue (`<workspace>/bin/tracker close <ref>`).

Return the variable `landed`: `{ "recordPosted": true | false, "merged": true | false, "mergeSha": "...", "closed": true | false }`, each as it happened.
