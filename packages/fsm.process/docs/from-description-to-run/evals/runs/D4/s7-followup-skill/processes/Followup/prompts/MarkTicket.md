Label the root ticket ready-for-human. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead, with the list. Return the label added or the comment's URL.

## What to read

- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n), empty when the human named only a list. It may be absent: then go on without it.
- the file `waiting.md` (`Read` it): The Waiting on human list, empty when nothing waits.

## What to produce

- Return the variable `labelRecord` through `submit_outputs`: The label added to the root ticket, or the comment made on a Wayfinder ticket. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `ticketMarked`: The session marked the root ticket for the human. It needs `labelRecord`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
