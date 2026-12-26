Label rootTicket ready-for-human. If it is a Wayfinder ticket, set no label: comment `Waiting on human: …` with waitingList on it instead. When rootTicket is empty, do nothing outside and return `no root ticket`.

## What to read

- the variable `rootTicket` (through `read_data`): The root ticket, owner/repo#n; empty when the human named only a list. It may be absent: then go on without it.
- the variable `waitingList` (through `read_data`): What is blocked on the human, one exact step each; empty when nothing is. It may be absent: then go on without it.

## What to produce

- Return the variable `ticketMark` through `submit_outputs`: What marks the root ticket as waiting: the label set, or the comment's address on a Wayfinder ticket. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `ticketMarked`: The session marked the root ticket as waiting on the human. It needs `ticketMark`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
