Read the variables `ticketList`, `trackerRepo`, `readyLabel` and `parentIssue` with `read_data`, and the file `context.md`. Name the repository in every command: `gh … -R <trackerRepo>` (`gh api repos/<trackerRepo>/…`).

On this visit, if `## How the previous visit ended` says the record was wrong: do not create any issue again. Re-read the tracker (`gh issue list -R <trackerRepo> --state all --json number,title`) and fix the record only.

Otherwise publish one issue per ticket of `ticketList`, in its order (blockers first), so each ticket's blocking edges can name real issues:

1. Create the issue: `gh issue create -R <trackerRepo> --title "<title>" --body-file <file> --label <readyLabel>`, the body from this template (write it to a file in `scratch/` first):

```
## Parent

#<parentIssue>

## What to build

<delivers>

## Acceptance criteria

- [ ] <criterion>

## Blocked by

- #<issue of each blocking ticket>, or "None (can start immediately)"
```

   Leave out `## Parent` when `parentIssue` is empty. A ticket's `snippet`, when it has one, goes after the criteria with the note "(from a prototype)". No file paths or code snippets otherwise.
2. Blocking edges: use GitHub's native blocking relationship, for each blocker `gh api -X POST repos/<trackerRepo>/issues/<number>/dependencies/blocked_by -F issue_id=<the blocker's id>` (the id from `gh api repos/<trackerRepo>/issues/<n> --jq .id`, not its number). When a ticket's edges were set natively, leave `## Blocked by` out of its body. If the tracker refuses that call as Not Found, it has no native relationship: keep `## Blocked by` in every body instead.
3. When `parentIssue` is not empty, make each new issue a sub-issue of it: `gh api -X POST repos/<trackerRepo>/issues/<parentIssue>/sub_issues -F sub_issue_id=<the new issue's id>`.

Do NOT close, edit or comment on the source issue (`parentIssue`) or any other existing issue.

Write `published.md`: one line per ticket, `<n>. <title> → #<issue number>`, then a line `Edges: native` or `Edges: text`, and, when `parentIssue` is not empty, `Parent: #<parentIssue>`.

Return the variables:
- `issues`: a JSON array `[{"ticket": <n>, "number": <issue number>}]`, one entry per issue that exists on the tracker for a ticket (a ticket whose issue could not be created has none);
- `edges`: the bare word `native` or `text`;
- `parent`: `parentIssue` as bare digits, or an empty string when it is empty.

If the repository cannot be reached, write nothing and return nothing.
