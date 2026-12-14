Map `request` to exactly one action:

- `attention`: "show me anything that needs my attention" and the like;
- `readyList`: "what's ready for agents to pick up?" and the like;
- `triage`: the maintainer names one issue or PR to look at ("let's look at #42");
- `override`: the maintainer names one issue or PR and the state it must move to ("move #42 to ready-for-agent").

Resolve a bare `#42` to an issue or a PR on `tracker` (PRs only when `prsInScope`), and set `item` to `issue #42` or `PR #42`. For `override`, set `targetState` to the canonical state role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`).

If the request maps to none of these, fail: do not guess.

When done: `intent` is set; `item` too for `triage` and `override`; `targetState` too for `override`.
