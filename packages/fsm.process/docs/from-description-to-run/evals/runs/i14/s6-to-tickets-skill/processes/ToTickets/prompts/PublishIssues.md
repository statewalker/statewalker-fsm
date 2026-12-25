Publish the approved tickets in `ticketList` to the issue tracker in the folder `tracker`, with the
`tracker` command on the PATH (`tracker --dir <tracker> help` lists its commands;
`tracker --dir <tracker> info` says whether it has native blocking links and sub-issues).

Publish one issue per ticket in ticket order (blockers first), so each ticket's blocking edges can
reference the issue numbers already created. For each ticket:

- write its body to a file in your folder (`bodies/<n>.md`) from this template, then create it with
  `tracker --dir <tracker> create --title <title> --body-file bodies/<n>.md --label <readyLabel>`,
  adding `--parent <parentIssue>` when `parentIssue` is not empty (each ticket is a sub-issue of the
  issue the work came from):

```
## Parent

#<parentIssue>   (omit this section when parentIssue is empty)

## What to build

<delivers>

## Acceptance criteria

- [ ] <criterion>   (one line per criterion)

## Blocked by

- #<issue number of each blocking ticket>, or "None (can start immediately)"   (omit this section when the blockers were set as native links)
```

- when the tracker has native blocking links, set one per blocker with
  `tracker --dir <tracker> block <issue> --by <blocking issue>` and leave the "Blocked by" section out;
  otherwise keep the "Blocked by" section in the body.

Apply the `readyLabel` label to every issue. Do NOT close or modify any parent issue, nor any issue
that existed before you started.

If the tracker refuses a call, do not retry it and do not create further issues: stop and report
what was created.

Write `publish.md`: one line per tracker call you made, with its result.

Return the variable `published`: a JSON array `[{ "ticket": <ticket number>, "issue": <issue number> }]`,
one entry per issue actually created, in ticket order. Return the variable `edges`: `native` when the
blockers were set as native links, `text` when they are in the bodies.

When done, `publish.md` exists and `published` and `edges` are returned.
