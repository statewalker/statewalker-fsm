Publish `tickets` to the tracker `tracker` with the command `trackerCli` (run it with no arguments for its usage). Create one issue per ticket in dependency order, blockers first (work the frontier: any ticket whose blockers are all created), so that each issue can reference the real ids of its blockers:

```
<trackerCli> create --title "<title>" --body-file <file> --label <triageLabel> [--blocked-by <issue ids>] [--parent <parentIssue>]
```

- `--blocked-by` is the tracker's native blocking link: give it the issue ids created for the ticket's `blockedBy`, and leave the body's "Blocked by" section out.
- `--parent <parentIssue>` only when `parentIssue` is not empty: each ticket becomes a sub-issue of it.
- the label is `triageLabel`, or `ready-for-agent` when it is empty.
- the body (write it to a file in your folder) follows this template, with no file paths and no code snippets:

```
## Parent

#<parentIssue>   (omit this section when parentIssue is empty)

## What to build

<delivers>

## Acceptance criteria

- [ ] <one line per criterion>
```

Do NOT close, edit or comment on the parent issue or any existing issue. When the tracker command cannot be run or refuses an issue, stop: the step fails.

Return `published`: a JSON array `[{ "ticket": <ticket id>, "issue": <issue id> }]` in creation order.
