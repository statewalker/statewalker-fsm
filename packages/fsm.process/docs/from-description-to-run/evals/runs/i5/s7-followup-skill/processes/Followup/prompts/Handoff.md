You hand off the session. `progress.json` holds each lane's result: its issues (pull request, status,
gate findings fixed, issues filed, Waiting on human steps) and its release; `failedLanes` lists lanes that
returned nothing. Read `docs/agents/issue-tracker.md` ("Checkpoints") and `docs/process/handoffs.md`
("When to write a note") in `workspace`.

1. Checkpoint the root ticket first (when `scope.refs` names one): append a comment starting `Progress:`
   with the table issue → pull request → release, then one `Waiting on human: ...` line per item.
2. Write a handoff note in `<workspace>/handoffs/<subject>/` only when the issues cannot hold what is
   left. It holds the table issue → pull request → release, the gate findings fixed before merging, every
   issue filed along the way, and the numbered Waiting on human list; link what PRs and issues already say.
   Then comment one line on the root ticket linking the note, and set `notePath`.
3. If the Waiting on human list is not empty, add the label `ready-for-human` to the root ticket; a
   Wayfinder ticket (label `wayfinder`) takes no triage label: comment `Waiting on human: ...` on it instead.
4. Write `report.md` for the human: first a section `## Blocked on you` with the numbered Waiting on human
   list (or "Nothing."), then `## Progress` with the table, `## Fixed by the gate`, `## Filed`, `## Set aside`.

Set `waitingOnHuman` to the number of items on the list.
