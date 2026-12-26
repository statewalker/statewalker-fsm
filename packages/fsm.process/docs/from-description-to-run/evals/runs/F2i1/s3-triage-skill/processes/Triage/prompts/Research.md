Read `item.md`, then explore the project at the path in `repo`, using its domain glossary (`GLOSSARY.md`) and respecting the ADRs in the area. Change nothing there.

Run two checks:

- **Redundancy**: search for an existing implementation of the requested behaviour by domain concept, not only by the request's wording.
- **Prior rejection**: read `.out-of-scope/*.md` in the repository and surface any entry that resembles this request.

Write `context.md` with these sections:

- `## Relevant code`: the files and behaviour that matter to the request, in the project's terms.
- `## Where I looked`: the places and concepts searched for an existing implementation, and what was found.
- `## Prior rejections`: the entries that resemble the request, with their paths; "None." when there is none.

Return `event`: `researched`, and `implementedAt`: the path where the requested behaviour already exists, in the same words as in `context.md`; empty when it does not exist.
