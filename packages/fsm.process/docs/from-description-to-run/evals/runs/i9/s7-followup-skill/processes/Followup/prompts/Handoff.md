Read `<workspace>/docs/agents/issue-tracker.md` ("Checkpoints") and `<workspace>/docs/process/handoffs.md`
("When to write a note"); the variables hold what the lanes and the releases did.

Write `progress.md`, the checkpoint comment for the root ticket. It starts with `Progress:` and holds:
- a table issue → pull request → release (one row per issue of `results`, with its PR, its status and the release
  of its repository from `releases`);
- the gate findings that were fixed before merging (each finding's id and title, per issue);
- every issue filed along the way;
- the numbered **Waiting on human** list: one numbered line per item of `waiting`, each starting
  `Waiting on human:` and giving the item's reference, its PR and the exact steps the human must take.

Write `report.md`, the report to the human: lead with what is blocked on them (the same numbered list), then
what is done. When nothing waits, say so in the first line.

Write `handoff.md` only when the issues and the root ticket cannot hold what is left (handoffs.md); return
`noteNeeded` true when you wrote it, false otherwise.

Return `labelAction`: `label` when the Waiting on human list is not empty (the root ticket gets
`ready-for-human`), `comment` when it is not empty and the root ticket is a Wayfinder ticket (`rootKind`), which
takes no triage label, and `none` when the list is empty or there is no root ticket.

Post nothing: the next step posts.
