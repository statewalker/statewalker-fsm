Label rootTicket `ready-for-human`. If it is a Wayfinder ticket, add no label: comment `Waiting on human: …` with the items of waiting instead. Return the label or the comment's URL.

## What to read

- the variable `rootTicket` (through `read_data`): The root ticket as owner/repo#n, or `none` when the human named only a list.
- the variable `waiting` (through `read_data`): What waits on a human, one item each with the exact steps. It may be absent: then go on without it.

## What to produce

- Return the variable `humanMark` through `submit_outputs`: What marks the root ticket for a human: the label added, or the comment's URL on a Wayfinder ticket. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `marked`: The session marked the ticket for a human. It needs `humanMark`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
