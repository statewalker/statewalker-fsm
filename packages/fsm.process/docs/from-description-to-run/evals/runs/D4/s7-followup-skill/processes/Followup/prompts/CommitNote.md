Put handoff.md in its subject's handoffs/ folder and commit it in the session's root pull request. When rootTicket is not empty, comment one line on it linking the note. Return the links.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder with the process documents, the brief templates and the checkouts.
- `sessionBranch` (a start parameter, through `read_data`): The session's branch name, used in every repository.
- the file `handoff.md` (`Read` it): The handoff note.
- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n), empty when the human named only a list. It may be absent: then go on without it.

## What to produce

- Return the variable `noteUrl` through `submit_outputs`: The committed note's link. Plain text.
- Return the variable `noteCommentUrl` through `submit_outputs`: The comment on the root ticket linking the note. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteLinked`: The session's committed note passed the check. It needs `noteUrl`. The run checks: `(has(vars.rootTicket) ? vars.rootTicket : "") == "" || (has(outputs.noteCommentUrl) && outputs.noteCommentUrl != "")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
