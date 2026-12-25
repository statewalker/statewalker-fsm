Triage item `itemNo` (an issue or a PR, `kind`) on the tracker in the `tracker` folder (`items/<number>.json`; read only). The project's codebase is the folder in the `repo` variable (read only; it has `GLOSSARY.md`, ADRs in `docs/adr/`, and rejected requests in `.out-of-scope/`). `labels` maps canonical roles to the tracker's label strings; `currentState` is the item's current state role (`none` when it has none).

1. **Gather context.** Read the whole item: body, comments, labels, author, dates, and for a PR the diff. Parse any prior triage notes (comments with `## Triage Notes`): say which questions they asked and which the reporter has since answered, so they are not asked again. Explore the codebase with the domain glossary's terms, respecting the ADRs in the area.
2. **Redundancy check.** Search the codebase for an existing implementation of the requested behaviour by domain concept, not only by the request's wording. Report every place you looked. If it exists, the item is an already-implemented `wontfix`: set `implementedAt` to where it lives (`path` or `path:function`).
3. **Prior rejection.** Read every `.out-of-scope/*.md` and name any that resembles this request.
4. **Recommend** a category (`bug`: something is broken; `enhancement`: a new feature or improvement) and a state (`needs-triage`, `needs-info`, `ready-for-agent`: fully specified for an AFK agent, `ready-for-human`: needs a human, or for a PR ready for a human to merge, `wontfix`), with your reasoning and whether it is already implemented.

Write `assessment.md` with exactly these sections, in this order: `## Item`, `## Prior triage notes` (say "None." when there are none), `## Codebase` (a brief summary relevant to the request), `## Redundancy` (where you looked, what you found), `## Prior rejection`, `## Recommendation`.

Return the variables `recommendedCategory`, `recommendedState` (spelled as above), `implementedAt` (the path, or an empty string), `needsGrilling` (`true` when the request needs fleshing out with the maintainer before a brief can be written, else `false`).

If the `repo` or `tracker` folder does not exist, write nothing and return nothing.
