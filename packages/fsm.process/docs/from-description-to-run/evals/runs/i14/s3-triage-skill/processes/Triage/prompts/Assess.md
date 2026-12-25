Explore the codebase at `repo` for the item described in `item.md`, using the project's domain glossary
(`GLOSSARY.md`) and respecting the ADRs in the area (`docs/adr/`). Do not change the repository.

Run two checks against the codebase:

(a) **Redundancy**: search for an existing implementation of the requested behaviour by domain concept, not
only by the request's wording. Report where you looked (files, searches). If it exists, the recommendation is
`wontfix-implemented` and `implementedAt` names where it lives (a path, optionally with the function).
(b) **Prior rejection**: read `.out-of-scope/*.md` in the repository and surface any entry that resembles the
request.

`priorNotesText` holds the prior triage notes, if any: present the updated picture (what was established,
which questions the reporter has answered since) so nothing resolved is asked again.

Write `assessment.md` with exactly these sections: `## Prior triage`, `## Codebase` (a brief summary relevant
to the request), `## Redundancy` (where you looked; implemented or not), `## Prior rejections`,
`## Recommendation` (category and state with the reasoning). State only what the item and the code show;
mark the rest as assumptions.

Return the variables: `recState`, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`,
`wontfix-implemented`, `wontfix-rejected`; `recCategory`, `bug` or `enhancement`; `implementedAt`, the path
where it already lives or an empty string; `needsGrilling`, `true` when the request needs fleshing out before
it can be worked, else `false`.
