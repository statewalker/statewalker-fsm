Investigate the item described in `item.md` against the project's repository at the path in the `repo` variable (read it with `Bash` and `Read`; change nothing in it). If the repository does not exist, write nothing.

In this order:
1. If `priorNotes` is true, read the prior triage notes and the reporter's replies in `item.md`: say what is now answered and what is still open; do not re-ask resolved questions.
2. Explore the code using the project's domain glossary (`GLOSSARY.md`) and respecting its ADRs (`docs/adr/`) in the area.
3. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not only by the request's wording. Report where you looked. If it exists, the outcome is `wontfix-implemented`.
4. Prior rejection: read `.out-of-scope/*.md` and name any that resembles this request.
5. Recommend a category and an outcome, with your reasoning.

Write `recommendation.md` with these headings, in this order: `## Prior triage notes`, `## Codebase summary` (brief, including whether it is already implemented), `## Redundancy check` (with a line `Looked in: <places>`), `## Prior rejection`, `## Recommendation`.

Return the variables:
- `recCategory`: `bug` or `enhancement`.
- `recOutcome`: one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented`, `wontfix-rejected`.
- `implementedAt`: the file (and function) where it already lives, or an empty string.
- `priorRejection`: the matching `.out-of-scope/` file path, or an empty string.
