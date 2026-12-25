The Waiting on human list (`waitingList`) is not empty. Mark the root ticket (`rootTicket`) so a human
finds it:

- a `regular` ticket (`ticketKind`): add the label `ready-for-human` (`gh issue edit --add-label`);
- a `wayfinder` ticket takes no triage label: comment its `Waiting on human:` lines on it instead
  (`gh issue comment`), and add no label.

Return the variable `marked`: `{ "ticket": "<rootTicket>", "how": "label" }` or `{ "ticket": "<rootTicket>", "how": "comment" }`.
