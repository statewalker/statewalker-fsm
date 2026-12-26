`item.md` holds the issue or PR in full. Explore the checkout at `codebase`, reading only: use the project's own terms from its glossary (`GLOSSARY.md`, when there is one) and respect the ADRs of the area.

Write `context.md` with these sections:

- `## Prior triage notes`: what earlier triage notes on the item established, which of their questions the reporter has answered since and how, and which are still unanswered. A resolved question is never asked again. "None" when the item has no triage notes.
- `## Redundancy`: whether the requested behaviour already exists. Search by domain concept, not only by the request's wording, and say where you looked. When it exists, say where it lives.
- `## Prior rejection`: read every file of `.out-of-scope/` in the checkout and name each that resembles this request, with its reason for the rejection. "None" when none does, or when there is no such folder.
- `## Codebase`: a brief summary of the code around the request, the terms and the ADRs that bear on it.

Return `searched` (a list: each path or term you searched), `alreadyAt` (where the requested behaviour already lives, as `path` or `path:line`, or an empty string), `resembles` (a list of the resembling files as `.out-of-scope/<name>.md`, empty when none) and `event`: `gathered`.

When there is nothing at `codebase`, write and return nothing.
