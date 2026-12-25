Read the tracker item numbered by the `issue` variable in full. `tracker <tracker> view <issue>` prints it as JSON (`<tracker>` is the `tracker` variable); its `kind` says whether it is an issue or a PR. An explicitly named PR is triaged whatever its author. If the item or the tracker does not exist, write nothing.

Map its labels back to canonical role names with the `labels` variable (canonical name → label string). Find any prior triage notes (comments holding `## Triage Notes`) and the reporter's replies after them, so resolved questions are not asked again.

Write `item.md` with these headings, in this order: `## Body`, `## Comments` (author, date, text), `## Labels` (each label and its canonical role), `## Author and dates`, `## Prior triage notes` (the notes, then the reporter's replies since, or `None.`), and for a PR `## Diff` with the diff.

Return the variables:
- `kind`: `issue` or `pr`.
- `itemStateRoles`: a JSON array of the canonical state roles it carries (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), possibly empty, possibly more than one.
- `category`: `bug`, `enhancement`, or an empty string.
- `priorNotes`: true when prior triage notes exist.
