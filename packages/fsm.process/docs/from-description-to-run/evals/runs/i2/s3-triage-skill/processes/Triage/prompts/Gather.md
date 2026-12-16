Work on `item` (on `tracker`) and the codebase at `repo` (clone or open it with `Bash`).

1. Read the whole item: body, all comments, labels, author, dates; for a PR, the diff too.
2. If `itemInfo.priorNotes`, parse the earlier triage notes: list what was established, which outstanding questions the reporter has answered since, and which are still open. Never re-ask a resolved question.
3. Explore the codebase using its domain glossary (`GLOSSARY.md` or similar) and respect ADRs in the area.
4. **Redundancy**: search for an existing implementation of the requested behaviour *by domain concept*, not only by the request's wording. Record every place you looked.
5. **Prior rejection**: read `.out-of-scope/*.md` and note any entry that resembles this request.

Write `context.md` with a section per point. Set `assessment` to `{ "implemented": bool, "implementedAt": "<path or null>", "priorRejection": "<.out-of-scope file or null>" }`.
