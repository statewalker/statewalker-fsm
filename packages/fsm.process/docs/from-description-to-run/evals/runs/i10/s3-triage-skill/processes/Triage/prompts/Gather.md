The issue tracker is reached with `node <tracker>/tracker.mjs` (`config`, `list`, `show <n>`);
`labels` maps each canonical role to the tracker's label string (`role=label` per line). The
codebase is the git repository at `repo` (read it with `Bash`/`Read`; change nothing).

1. Read item `item` in full with `show`: body, comments, labels, author, dates; for a pull request
   also its diff and branch. Resolve whether it is an issue or a pull request from the tracker.
2. Parse any prior triage notes (comments holding `## Triage Notes`): what was established, what was
   asked, and whether the reporter has answered since. Do not re-ask resolved questions.
3. Explore the codebase using the project's domain glossary (`GLOSSARY.md`), respecting the ADRs
   (`docs/adr/`) in the area.
4. **Redundancy**: search for an existing implementation of the requested behaviour by domain
   concept, not only the request's wording. Report every place you looked.
5. **Prior rejection**: read `.out-of-scope/*.md` and name any that resembles this request.

Write `context.md` with the sections `## Item`, `## Prior triage notes`, `## Redundancy` (where you
looked; found or not, with the file when found) and `## Prior rejection`.

Return the variables: `kind` (`issue` or `pr`), `title`, `currentState` (the item's canonical state
role, `unlabeled` when it has none, or `conflict` when it carries more than one), `conflicting` (the
canonical state roles it carries, comma-separated, when `conflict`), `implementedAt` (the file where
the requested behaviour already exists, or empty), `replied` (`true` when the reporter commented after
the last triage notes, else `false`).

If the item does not exist or the tracker cannot be read, write nothing and return nothing.
