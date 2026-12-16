Publish the tickets in `issueDrafts` to the issue tracker, one issue per ticket, using the tracker's command line: `sh <trackerCmd> ...` (`trackerCmd` is an input variable; `sh <trackerCmd> help` lists its commands).

- Create the issues **in the order of `issueDrafts`** (dependency order, blockers first), so each one's blockers already have identifiers.
- For each draft run `create` with its `title` and its `body` exactly as given (write the body to a temporary file and pass `--body-file`), `--label <readyLabel>`, `--parent <parentIssue>` when `parentIssue` is given (the issues become its sub-issues), and `--blocked-by` with the issue identifiers created for the ticket numbers in its `blockedBy` (comma-separated), so the blocking edges are the tracker's native links.
- Do NOT close, edit or comment on the parent issue or any other existing issue.
- If the tracker refuses a create, do not retry it under another title: record the refusal and go on with the next draft (a ticket blocked by a refused one is created without that edge).

Write `posted.md`: one line per `create` you ran, with the command and its result (`created #<id>` or the error).

Return the variable `posted`: a JSON array `[{ "n": <ticket number>, "id": "<created issue number>" }]`, one entry per issue the tracker created.
