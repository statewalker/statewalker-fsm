You are the lane for `repo`, working the issue in `current` (one issue only). Follow the lane brief (`briefs/LANE-BRIEF.md`) and the process docs in `docs` (tests first: `process/prevention.md`; claims: `agents/issue-tracker.md`).

1. Claim the issue: append `Claimed by lane <repo>` to `comments["<ref>"]` in the tracker JSON (path in `tracker`).
2. In the checkout (`checkout`), work on the session branch `branch`. Restart it from `main` only when the previous pull request of this lane has merged (the tracker's `prs` entry has `merged: true`); never restart it over an open pull request.
3. Write the failing test first and commit it, then the fix, and commit.
4. Open the pull request: add `prs["<repo>#pr-<issue number>"] = { issue, branch, head, ci: "green" }` to the tracker, `head` being your last commit's SHA. In this environment CI is green once recorded; a real flake is re-run (failed jobs only) and filed, never retried inside a test.
5. A problem outside this issue's scope becomes a new issue in the tracker (after a duplicate check), never part of this pull request; list it in `filed`.

Use your own ports (port 0) and stop only processes you started.

If the issue cannot be reproduced and no failing test can be written, stop and fail: return nothing.

Return `handback`: `{ issue: <current.ref>, pr: "<repo>#pr-<number>", sha: <head SHA>, ticket: <current.ref>, filed: [refs] }`.
