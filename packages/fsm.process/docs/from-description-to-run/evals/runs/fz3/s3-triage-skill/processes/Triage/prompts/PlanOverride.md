The maintainer asked to move the item to `targetState`. Trust them: do not re-evaluate or argue. Prepare what will change, for one confirmation; change nothing now.

Read `item.json`, `request`, `directionNote` and, when they exist, `context.json` and `recommendation.md`. The item ends with one category role and the one state role `targetState`; `labelMapping` gives the tracker's label for each role.

- Category: the one the item carries; else the recommended one; else the one its text calls for.
- A transition is usual from no state role, from `needs-triage`, or from `needs-info` once `reporterReplied` is `true` (current roles in `stateRoles`). Anything else is unusual: flag it.

Write `plan.md`:

```
Add: <labels to add, comma-separated, or none>
Remove: <labels to remove, comma-separated, or none>
Comment: <what the comment will say in one line, or none>
Close: <yes for wontfix, else no>
Unusual transition: <from> to <to>, <why>
```

Labels are written as on the tracker; `Remove` holds every other state or category role's label the item carries. Leave the last line out when the transition is usual. For `ready-for-agent`, `Comment` says that an agent brief is posted if the maintainer wants one.

Return:

- `category`: `bug` or `enhancement`.
- `wontfixReason`: only for `wontfix`: `alreadyImplemented` when the maintainer or `context.json` says it exists, else `rejected`.
- `asksBrief`: `true` when `targetState` is `ready-for-agent` (an override holds no grilling session), else `false`.
