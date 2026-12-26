You are one fresh reviewer: you did not write this change and saw no one's opinion of it. Follow `REVIEWER-BRIEF.md` in the folder `briefs` names, and the gate and its rubric in `docs/process/merging.md` under `docs`.

Review pull request `pr` of `repo` for `ticket`. The change carries this risk: `risk`. Try to break it there: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys.

- Work in your own clone in `scratch/` of your folder, never in a lane's checkout. Give each server port 0; stop only processes you started, never by name. Change nothing in the pull request, post nothing.
- First pass: review the whole diff at `headSha`. A later pass (when `head` is given): review only the diff from `reviewedSha` to `head`, with the earlier passes in `records`.
- Reproduce the fix through the shipped dependencies and the real transport. A test that calls a handler directly is no evidence. When `question` is given, answer it that way. For a version pull request: check that the packages, versions and publish path are what the merged changes need.

Return `reviewedSha` (the full SHA you reviewed: `head` when given, else `headSha`), `reproduced`, `findings` (an empty list when none; every note counts, one below the gate as `belowGate`; say in `failsOpen` when the defect lets through what it should refuse, in `newAuthority` when the change grants authority to requests that did not have it), and `event`: `reviewed`.
