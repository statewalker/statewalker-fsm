Commit the note and link it.

1. Commit `handoff.md` in the session's root pull request `rootPullRequest`: clone its repository into `scratch/` of your folder (`gh repo clone <owner/name> scratch/<name>`), check out the pull request's branch, copy the note into the `handoffs/` folder of its subject (`docs/process/handoffs.md` under the folder `project` says where and how to name it), commit it and push the branch. When `rootPullRequest` is empty, use the branch `sessionBranch` in the root ticket's repository and open the pull request.
2. Comment one line on the root ticket `rootTicket`, linking the note (`gh issue comment <n> -R <owner/repo> --body "…"`).

Do neither twice: when the note is already committed or linked, keep what is there.

Return the variables:

- `event`: `linked`.
- `note`: `{ path, commit, commentUrl }`: `path` the note's path in the repository; `commit` the 40-character commit; `commentUrl` the comment's link.
