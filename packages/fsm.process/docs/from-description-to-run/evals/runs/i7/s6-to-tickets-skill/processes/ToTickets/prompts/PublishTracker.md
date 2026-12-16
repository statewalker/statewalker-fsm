Publish the approved tickets in `breakdown.json` to the issue tracker at `trackerPath`, with Bash:
`<trackerPath>/tracker.sh create --title <title> --body-file <file> --label <label> [--parent <n>] [--blocked-by <n,n>]`
prints the new issue's number (`tracker.sh list` and `tracker.sh view <n>` read the tracker).

- Create one issue per ticket in ticket order (blockers first), so each ticket's blockers already have
  issue numbers; pass them with `--blocked-by` (the tracker's native blocking link).
- When `parentIssue` is given, make each issue its sub-issue (`--parent <parentIssue>`).
- Label each issue with `readyLabel`, or `ready-for-agent` when it is not given.
- Do NOT close or modify any parent issue, or any issue that existed before.
- Write each body (in a temporary file in your folder) from this template, omitting `## Parent` when
  there is no `parentIssue` and `## Blocked by` (the blockers are native links):

```
## Parent

#<parentIssue>

## What to build

<the ticket's delivers>

## Acceptance criteria

- [ ] <criterion>
```

When the tracker cannot be reached (`tracker.sh` missing or failing), write nothing and stop.

Write `published.md`, one line per issue: `<ticket n>. #<issue number> <title>`. Set `issues` to an
object mapping each ticket number (as a string) to its issue number (a number): `{ "1": 8, "2": 9 }`.
