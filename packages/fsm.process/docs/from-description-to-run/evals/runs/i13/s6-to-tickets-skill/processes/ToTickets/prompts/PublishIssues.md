Publish the tickets in `issueBodies` to the issue tracker with its command line, `trackerCommand` (run `<trackerCommand> help` with `Bash` first to see its operations).

In the order of `issueBodies` (blockers first):
1. Create one issue per ticket: its `title` and its `body` exactly as given (write the body to a temporary file for `--body-file`), with the label `readyLabel`.
2. Link it natively to the issues created for each ticket number in its `blockedBy` (the tracker's blocking relationship).
3. When `parentIssue` is not empty, make it a sub-issue of that issue.

Do NOT close or modify the parent issue or any other existing issue: only create issues and add links.

If a command fails, retry it once; if it still fails, stop creating and report what exists.

Return the variable `posted`: a JSON list with one `{ "number": <ticket number>, "issue": <the tracker's issue number> }` per issue you created.
