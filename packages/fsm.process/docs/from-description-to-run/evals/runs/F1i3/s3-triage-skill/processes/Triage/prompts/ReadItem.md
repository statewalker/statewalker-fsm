Read the issue or PR named by `item` (`number`, `kind`) with the CLI of the tracker in `tracker`.

Read all of it: body, every comment, labels, author and dates. For a PR, read the diff too.

Then parse any prior triage notes (comments headed `## Triage Notes`) and what was said after them,
so that no resolved question is ever asked again. `labels` gives the tracker's string for each
canonical role. Change nothing in the tracker.

Return:

- `summary`: what the item asks or reports, in the project's terms, with enough detail to search the
  code for it (behavior wanted, reproduction steps of a bug). For a PR, also what the diff does.
- `established`: each point the prior notes recorded as established, plus each one the reporter's
  later replies resolved. Empty when there are no prior notes.
- `openQuestions`: each question of the prior notes that no reply has answered yet. Empty when there
  are no prior notes.
- `reporterReplied`: `true` when the reporter (`item.author`) has posted or changed something since
  the last triage notes, `false` otherwise, and `false` without prior notes.
