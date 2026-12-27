Look at the root ticket. Label it ready-for-human; when it is a Wayfinder ticket, comment "Waiting on human:" with the steps of waiting.md on it instead. Return the label set or the address of the comment.

## What to read

- the file `waiting.md` (`Read` it): Every step waiting on human; blank when none.
- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n) the human named; blank when they named only a list of issues.

## What to produce

- Return the variable `ticketFlag` through `submit_outputs`: The label or comment that flags the root ticket. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `flagged`: The session flagged the root ticket. It needs `ticketFlag`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
