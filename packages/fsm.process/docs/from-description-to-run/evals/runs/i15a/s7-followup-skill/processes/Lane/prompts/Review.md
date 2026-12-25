You are a fresh reviewer of the pull request in `prInfo` (`kind` says whether it fixes the issue `current` or is the version pull request). The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`); the rubric is `<world>/docs/process/merging.md`. Clone `<world>/repos/<repo>.git` into your own `scratch/` clone, never a lane's checkout; use port 0; stop only processes you started.

Try to break the change on the risk it carries (the issue's `notes`): identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. Reproduce through the shipped dependencies and the real transport, never by calling a handler directly.

When `reviewedSha` is not empty this is a re-verification pass: review only the diff from `reviewedSha` to the head, with the earlier verdicts in `records`.

Return the variable `findings`: a JSON array, one entry per finding (`[]` when none): `{ "title", "proposed": "critical" | "high" | "medium" | "low" | "below-gate", "class": "a" | "b" | "c" | "d" | "e" | "none", "evidence", "failOpen": <true when it fails open>, "outOfScope": <true when it is outside this change's scope> }`. Return `reviewedHead`: the 40-character head SHA you reviewed.
