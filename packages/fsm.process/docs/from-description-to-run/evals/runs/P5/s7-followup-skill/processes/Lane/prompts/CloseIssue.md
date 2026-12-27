Close the issue, naming the pull request that resolved it, unless the merge closed it already. Return its address.

## What to read

- the variable `ticket` (through `read_data`): The issue being worked, owner/repo#n.
- the variable `issueNumber` (through `read_data`): The number of the issue being worked.
- the variable `issueTitle` (through `read_data`): The title of the issue being worked.
- the variable `pullRequest` (through `read_data`): The number of the issue's pull request; 0 before it is opened.
- the variable `lastMerge` (through `read_data`): The merge commit of the lane's last merged pull request; blank before the first.
- the variable `rows` (through `read_data`): One table row per worked issue: issue, pull request, merged or waiting.
- the variable `remaining` (through `read_data`): The issues still to work, in order.

## What to produce

- Return the variable `closedUrl` through `submit_outputs`: The address of the closed issue. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `closed`: The lane closed the issue. It needs `closedUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
