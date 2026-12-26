From lane-reports.md make: the table of issue, pull request and release; the gate findings fixed before merging; every issue filed along the way; the numbered list of what waits on the human, each with the exact steps they must take. Keep to what the next session needs. Give `none` for an empty list; the issues set aside go below the table with their reasons.

## What to read

- the file `lane-reports.md` (`Read` it): Every lane's report: its gates, filed issues, release and what waits.

## What to produce

- Return the variable `issueTable` through `submit_outputs`: A Markdown table of issue, pull request and release. Plain text.
- Return the variable `findingsFixed` through `submit_outputs`: The gate findings that were fixed before merging, or `none`. Plain text.
- Return the variable `filedList` through `submit_outputs`: Every issue filed along the way, or `none`. Plain text.
- Return the variable `waitingList` through `submit_outputs`: The numbered list of what waits on the human, each with its exact steps, or `none`. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `summarized`: The session's summary passed the check. It needs `issueTable`, `findingsFixed`, `filedList`, `waitingList`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
