`target` is a bare `#n`: resolve it to an issue or a PR through the tracker named by `tracker` (its
config says how). If no such item exists, or the tracker cannot be read, stop with an error saying so.

A PR is an issue with attached code: same roles, same states. Map the tracker's labels to roles with
`labelMap` (role → label string).

1. Read the full item: body, comments, labels, author, dates; for a PR the diff too.
2. Parse prior triage notes (comments with "## Triage Notes"): what was established, what was asked,
   and whether the reporter has answered since. Do not plan to re-ask resolved questions.
3. Explore the codebase in `repo` (when given) using its domain glossary (`GLOSSARY.md`) and the ADRs in
   the area.
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept,
   not only by the request's wording; record where you looked (`lookedIn`) and what you found
   (`implementedAt`, a file path, when found).
5. Prior rejection: read `repo/.out-of-scope/*.md` and list the entries resembling this request (`outOfScope`).
6. Recommend a category (`bug` or `enhancement`) and a state (needs-triage, needs-info,
   ready-for-agent, ready-for-human, wontfix) with reasoning. Already implemented or out of scope
   means `wontfix`. Set `needsGrilling` when the request is too thin to hand over as it is.
   Set `roleConflict` when the item carries more than one state role.

Write `context.md` for the maintainer (an updated picture when prior notes exist), and return
`context` = `{ item, kind, title, author, external, body, category, states, roleConflict, priorNotes,
reporterReplied, implementedAt, lookedIn, outOfScope, needsGrilling, recommendation: { category, state, reason } }`.
