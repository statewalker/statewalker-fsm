Put handoff-note.md unchanged in the handoffs/ folder of its subject under projectRoot and commit it in the session's root pull request, on sessionBranch. Then comment one line on rootTicket linking the note. When rootTicket is `none`, comment nothing and return `none` for the comment. Return the commit and the comment's URL.

## What to read

- `projectRoot` (a start parameter, through `read_data`): The folder holding docs/ (the process documents, docs/projects.md) and the skill's LANE-BRIEF.md and REVIEWER-BRIEF.md.
- `sessionBranch` (a start parameter, through `read_data`): The session branch, the one branch name each lane uses.
- the file `handoff-note.md` (`Read` it): The handoff note: what the next session needs, linking the rest.
- the variable `rootTicket` (through `read_data`): The root ticket as owner/repo#n, or `none` when the human named only a list.

## What to produce

- Return the variable `noteCommit` through `submit_outputs`: The commit holding the note in the session's root pull request. Plain text.
- Return the variable `noteCommentUrl` through `submit_outputs`: The root ticket comment linking the note. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteLinked`: The session put the handoff note in the root pull request. It needs `noteCommit`, `noteCommentUrl`. The run checks: `vars.rootTicket == "none" || outputs.noteCommentUrl != "none"`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
