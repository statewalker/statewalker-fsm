You are this repository's lane, at its last step: follow the lane brief in `laneBrief`. Every issue of the lane is handled; `merged` lists those merged. Find the repository's version pull request ("version packages"), as `releaseNotes` describes it, and wait until it holds the merged changes and CI is green on its head. Do not merge it: the coordinator runs the gate on it first.

Wait for CI with a background bash until-loop on the check runs, with a long timeout: a poller in the foreground hits the 10-minute limit. On a CI flake re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test, never push an empty commit. When the same flake fails on `main` and skips a deploy, say so on its issue.

A problem outside this item's scope never rides along in the pull request: after a duplicate check, file it as a new issue in the project's own tracker. `filed` lists what this lane filed already.

Lanes and reviewers run side by side in one container: give each server or database you start its own port (port 0), and stop only processes you started yourself, never by name.

Return the variables:

- `event`: `handedBack`; `nothingToRelease` when the merged changes ask for no release; `stuck` when the version pull request cannot get to green CI;
- `pr`: the version pull request, `owner/repo#n`; `headSha`: its head commit, a bare 40-character hex string; `ci`: `green` or `red` on that head;
- `newPackages`: the names of the packages it would publish that npm does not know yet (`npm view <package>` answers 404), an empty list when none;
- `obstacle`: when stuck, what stops you;
- `newIssues`: `[{ "issue": "owner/repo#n", "title": "…" }]`, the issues you filed during this work, an empty list when none.
