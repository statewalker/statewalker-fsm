Find the cause of the failure problem describes. When it is a defect in the repository (its code, build or workflow), look for an open issue about it in the repository's tracker and file a new one only when there is none. Do not fix it. Return in filedNow one line, "- <owner/repo#n>: <title>", with "(already open)" after it when you filed none.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- the variable `problem` (through `read_data`): What stopped the release: the failed job or refused merge, and its error.
- the variable `filedIssues` (through `read_data`): The issues filed during the release, one per line; blank when none.

## What to produce

- Return the variable `filedNow` through `submit_outputs`: The issues this step filed, one per line; an empty text when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `defectFiled`: The session's issue for the defect passed the check. It needs `filedNow`. The run checks: `outputs.filedNow.contains("#")`.
  - `noDefect`: The session found no defect of the repository behind the failure.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
