Publish the approved tickets in `ticketList` to the issue tracker, one issue per ticket, with the tracker's CLI `<trackerDir>/tracker.sh` (Bash; `tracker.sh` with no arguments prints its usage).

1. Create the issues in ticket order (blockers first), so each ticket's blockers already have issue numbers when it is created: `tracker.sh create --title <title> --body-file <file> --label <readyLabel> --blocked-by <issue numbers of its blockers>`; it prints `created #<n>`. The `--blocked-by` option is the tracker's native blocking relationship: use it, and leave the "Blocked by" section out of the body.
2. When `parent` is an issue number (not `none`), add `--parent <parent>` so each ticket is a sub-issue of it.
3. The body of each issue (write it to a file in your folder first):

```
## Parent

#<parent>   (omit this section when parent is none)

## What to build

<delivers>

## Acceptance criteria

- [ ] <criterion>
```

4. Do NOT close, edit or comment on the parent issue or any other existing issue.

Write `posted.md`: one line per issue created, `#<issue> <title> (ticket <n>; blocked by <issues or none>)`.

Return the variable `published`: a JSON array `[{ "ticket": 1, "issue": 8, "blockedBy": [] }, …]`, one entry per ticket, `blockedBy` holding the blockers' issue numbers.

When the tracker refuses an issue, stop, and return `published` with the issues that were created.
