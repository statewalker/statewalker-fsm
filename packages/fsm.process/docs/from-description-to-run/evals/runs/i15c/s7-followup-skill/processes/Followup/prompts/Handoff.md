Read `summary.json` and the variables `request`, `docsDir` and `status` with `read_data`. Read `docsDir/docs/agents/issue-tracker.md` ("Checkpoints") and `docsDir/docs/process/handoffs.md` ("When to write a note").

`summary.json` holds the issue → pull request → release `rows`, the `fixedFindings`, the `filed` issues, the `waiting` entries (each with its exact steps), the `setAside` issues and the `blocked` lanes. When `status` is `declined`, the human gave no branch for the blocked lanes: each of their `remaining` issues is also waiting on human ("needs another branch name before work can start").

The root ticket is `request` when it is one `owner/repo#n` reference; with a list of references there is none: post nothing on a ticket, `checkpoint` is then `none`. With `gh` on the PATH, in this order:

1. Checkpoint the root ticket first: one comment starting `Progress:` with the table `issue | pull request | release`, then one line `Waiting on human: <ref>: <steps>` per waiting entry.
2. Write a handoff note `handoffs/followup.md` only when the issues cannot hold what is left (handoffs.md); it holds the table, the findings fixed before merging, every issue filed and the numbered Waiting on human list. Comment one line on the root ticket linking it.
3. If the Waiting on human list is not empty: label the ticket `ready-for-human` (`gh issue edit <ref> --add-label ready-for-human`), unless it is a Wayfinder ticket (its title starts with `Wayfinder` or it has the `wayfinder` label), which takes no triage label: comment `Waiting on human: …` on it instead.

Write `report.md` for the human, leading with what is blocked on them:

```
## Waiting on human

1. <ref>: <the exact steps>

## Progress

| issue | pull request | release |
| --- | --- | --- |

## Fixed before merging

## Filed

## Set aside
```

Leave out `## Waiting on human` when nothing waits.

Return the variables `checkpoint` (the Progress comment's id), `wayfinder` (`true` or `false`), `labelled` (`true` when you added `ready-for-human`, else `false`) and `notePath` (`handoffs/followup.md`, or `""` when you wrote no note).
