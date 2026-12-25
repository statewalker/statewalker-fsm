The outside world is the folder in `world`; put `<world>/bin` first on your `PATH` and use `forge` (`forge help`). The checkpoint rules are in `<world>/docs/agents/issue-tracker.md` ("Checkpoints"), the note rules in `<world>/docs/process/handoffs.md` ("When to write a note"). `results.json` says what every lane did: per issue `merged`, `waiting` (with its comment), `setAside` or `not reached`; per lane its release.

In this order:

1. **Checkpoint the root ticket** (`request`) first: post a comment that starts with `Progress:`, then the table `| issue | pull request | release |` (one row per issue), then one line `Waiting on human: <ref or repo> — <exact steps>` per item that is not merged, and per release that did not end released. Save the exact text you posted as `progress.md`.
2. **Write a handoff note** only when the issues cannot hold what is left (handoffs.md). The note, `handoff.md`, holds: `## Issues` (the table issue → pull request → release), `## Fixed before merging` (the gate findings fixed, from `fixed`), `## Filed` (every issue filed along the way, from `filed`), `## Waiting on human` (a numbered list). Keep it to what the next session needs; link what the pull requests and issues already say. Commit it with `forge note commit handoff.md`, then comment one line on the root ticket linking it.
3. If anything waits on a human, label the root ticket `ready-for-human`; a Wayfinder ticket (`type: wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead.
4. Write `report.md`, the report to the human: when anything waits, its first line is `Blocked on you: <count> item(s)` followed by the numbered list; otherwise its first line is `Nothing is blocked on you.` Then what merged and released.

Return the variable `handoff`: `{ "progressPosted": true, "note": <true when you wrote handoff.md>, "label": "ready-for-human" | "wayfinder-comment" | "none" }`.
