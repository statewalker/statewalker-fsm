Write comment.md: it starts with "Waiting on human:", then gives the failed job or refused merge and its error from problem, the issue in filedIssues that holds the defect if there is one, and the exact next steps for the human up to the release. A blank mergeSha means the pull request is not merged. Return the same steps in waitingSteps, one line each: "- <owner/repo>#<pull request>: <the exact step>".

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- the variable `pullRequest` (through `read_data`): The version pull request's number.
- the variable `problem` (through `read_data`): What stopped the release: the failed job or refused merge, and its error.
- the variable `filedIssues` (through `read_data`): The issues filed during the release, one per line; blank when none.
- the variable `mergeSha` (through `read_data`): The merge commit; blank while the pull request is not merged.
- the file `comment.md` (`Read` it): The Waiting on human comment for the version pull request. It may be absent: then go on without it.

## What to produce

- Write the file `comment.md`: The Waiting on human comment for the version pull request. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `waitingSteps` through `submit_outputs`: The steps the human must take, one line each: - <owner/repo#n>: <step>. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `failureDrafted`: The session's comment on the failure passed the check. It needs `comment.md`, `waitingSteps`. The run checks: `files["comment.md"].startsWith("Waiting on human:") && outputs.waitingSteps.startsWith("- ") && lines(trim(outputs.waitingSteps)).all(l, l.startsWith("- "))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
