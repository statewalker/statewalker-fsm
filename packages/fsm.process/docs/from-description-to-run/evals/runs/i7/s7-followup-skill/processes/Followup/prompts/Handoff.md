Read `docs/agents/issue-tracker.md` ("Checkpoints") and `docs/process/handoffs.md` ("When to write a note") in the `docs` folder; the `tracker` folder's `README.md` says how to comment on and label an issue.

`results.json` (the `results` input) holds, per lane: `ledger` (each issue merged: issue, pull request, merge commit, findings fixed, issues filed), `release` (status, versions, steps) and `waiting` (each Waiting on human item: ref and steps). `setAside` holds the issues set aside.

1. When `rootTicket` is not null, checkpoint it first: one `Progress:` comment with the issue → pull request → release table, and one `Waiting on human: <ref>: <steps>` line per waiting item.
2. Write a handoff note only when the issues can't hold what is left; return its path as `notePath` and comment one line on the root ticket linking it.
3. When the waiting list is not empty, label the root ticket `ready-for-human`; a Wayfinder ticket (labelled `wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead.
4. Write `report.md` for the human, in this order:

```
## Waiting on human
1. <ref>: <exact steps>
(or the single line "None.")

## Issues
| Issue | Pull request | Release |
| --- | --- | --- |

## Gate findings fixed
- <finding> (<severity>), <issue>

## Issues filed
- <owner/repo#n>: <title>

## Set aside
- <ref>: <reason>
```

Return `checkpoint`: the root ticket's `owner/repo#n` that got the `Progress:` comment, or `none: no root ticket`.
