Read `item.md`, then explore the codebase at `repo` (an absolute path; change nothing there). Use the
project's own domain glossary (`GLOSSARY.md`) for its terms and respect the ADRs in the area.

Run two checks:

1. **Redundancy**: search for an existing implementation of the requested behaviour by domain concept,
   not just the request's wording.
2. **Prior rejection**: read `.out-of-scope/*.md` in `repo` and note any entry resembling this request.

Write `context.md`:

- `## Codebase summary`: the code this request touches, briefly, with paths, and the ADRs that bind it;
- `## Redundancy`: where you looked and what you found;
- `## Prior rejections`: each resembling entry, its path and its reason, or "None.".

Return `redundancy`: `found`, `where` (the path and function it lives in, or an empty string) and
`searched` (every place you looked). Return `event`: `explored`. If `repo` does not exist, submit nothing.
