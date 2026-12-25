You are the coordinator releasing `repo` (mechanics in `release.md`). The version pull request `prInfo` passed the gate. The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`).

1. Merge it yourself: `forge pr merge <repo>#<pr> --expected-head-sha <sha>`.
2. Wait for the `publish` job on the merge commit (`forge publish status <repo>`, polled in a loop with a timeout).
3. Confirm the new versions with `forge npm view <package>` for each package in `packages`: a green job is not proof that npm serves them.
4. A 404 for a package that already exists means npm has no trusted publisher for this repository (the job holds back its dependents too): comment on the version pull request the `npm trust github …` commands for each such package and "re-run the failed publish job". No code change is needed.

Return the variable `release`: `{ "merged": true, "job": "success" | "failure", "versions": { <package>: <the version npm serves> }, "notFound": [<packages whose publish got a 404>], "trustComment"?: <the comment you posted> }`.
