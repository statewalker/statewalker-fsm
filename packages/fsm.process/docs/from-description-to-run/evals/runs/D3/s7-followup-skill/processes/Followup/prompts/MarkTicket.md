Label the root ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead. Return the label or the comment's URL.

## What to read

- the variable `rootTicket` (through `read_data`): The root ticket's owner/repo#n reference; `none` when the human named a list of issues.
- the variable `waitingList` (through `read_data`): The numbered list of what waits on the human, each with its exact steps, or `none`.

## What to produce

- Return the variable `ticketMark` through `submit_outputs`: What was put on the root ticket: the label, or the comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `ticketMarked`: The session marked the root ticket for the human. It needs `ticketMark`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
