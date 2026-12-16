Categories: `bug` (something is broken), `enhancement` (new feature or improvement). States: `needs-triage`, `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified, ready for an AFK agent), `ready-for-human` (needs human implementation), `wontfix`. For a PR the same states read against the attached code: `ready-for-agent` = an agent should take the next step on the diff; `ready-for-human` = ready for a human to merge.

If already implemented, recommend `wontfix` with reason `implemented`; a request resembling a prior rejection leans to `wontfix` with reason `rejected`.

If `itemInfo.priorNotes`, start with the updated picture: what the reporter answered since the last notes, and what is still open.

Write `recommendation.md` for the maintainer: category and state with reasoning, then a brief summary of the relevant codebase (including whether it is already implemented, and where). Set `recommended` to `{ "category", "state", "wontfixReason": "none" | "implemented" | "rejected" }`.
