Commit handoff.md, unchanged, in its subject's handoffs/ folder, in the session's root pull request. Then, when rootTicket is set, comment one line on rootTicket linking it.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and this skill's briefs.
- the file `handoff.md` (`Read` it): The handoff note: only what the next session needs, linking the rest.
- the variable `rootTicket` (through `read_data`): The root ticket, owner/repo#n; empty when the human named only a list. It may be absent: then go on without it.

## What to produce

- Return the variable `noteUrl` through `submit_outputs`: The committed handoff note's address. Empty when no note was needed. Plain text.
- Return the variable `noteComment` through `submit_outputs`: The address of the one-line comment linking the note. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteCommitted`: The session committed the handoff note. It needs `noteUrl`. The run checks: `vars.rootTicket == "" || (has(outputs.noteComment) && outputs.noteComment != "")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
