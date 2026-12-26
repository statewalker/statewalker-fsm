Gather what a triage of `item` needs. Run tracker commands only on the repository `repo` (`cd` there, and name the repository where the tool takes it: `gh … -R <owner/name>`, taken from the config). The tracker config is `trackerConfig` inside `repo`. Change nothing in the tracker or the repository.

1. Read the item whole: body, comments, labels, author, dates, and for a `pr` the diff.
2. When `priorNotes` is true, read the earlier triage notes: what was established, which questions are resolved, which the reporter has answered since, and which are still open.
3. Explore the codebase in the terms of the project's domain glossary (`GLOSSARY.md`), respecting the ADRs of the area.
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not just by the request's wording.
5. Prior rejection: read `.out-of-scope/*.md` in the repository and pick out any that resembles this request.

Write `context.md` with these headings: `## Request`, `## Prior triage` ("None." without notes), `## Codebase`, `## Redundancy` (where you looked and what you found), `## Prior rejections` ("None." when none).

Return `searched` (each concept or place you searched), `implementedAt` (the `path` or `path:line` that already does what is asked, `""` when none does), `priorRejections` (the resembling files' paths, `[]` when none) and `event`: `gathered`.
