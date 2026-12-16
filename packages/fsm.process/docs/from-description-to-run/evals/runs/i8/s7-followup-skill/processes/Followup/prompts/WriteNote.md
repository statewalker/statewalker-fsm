The workspace (`workspace` variable, an absolute path) holds the outside systems:

- `docs/`: the process documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`);
- `tracker/<owner>/<repo>/issues/<n>.json`: the issue tracker, one JSON file per issue or ticket (`state`, `labels`, `claim`, `comments`); post a comment by appending `{ "author": "session", "body": "..." }` to `comments`;
- `tracker/<owner>/<repo>/pulls/<n>.json`: pull requests;
- `repos/<name>.git`: each repository's origin; `bin/`: the CI, publish and npm tools the documents name.

Write a handoff note for the root ticket `rootTicket`, following `docs/process/handoffs.md`, in the subject's `handoffs/` folder of the root ticket's repository (`repos/<name>.git`; clone it to `<workspace>/clones/<name>` if needed), and commit it on the session branch `branch` (the session's root pull request). Keep it to what the next session needs to continue, linking what the pull requests and issues already say. It holds, from `summary`:

```
| Issue | Pull request | Release |
| --- | --- | --- |
| owner/name#n | #pr | released / waiting / none |

## Gate findings fixed
- <ref>: <severity>: <finding>

## Issues filed
- <ref>: <title>

## Waiting on human
1. <ref>: <the exact steps>
```

Copy the note to `handoff.md`, return its path in the repository as `notePath`, and comment one line on the root ticket linking the note.
