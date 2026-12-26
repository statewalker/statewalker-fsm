Read `item.md`, and `updated-picture.md` when it is there (what earlier sessions resolved). Then explore the codebase in `repository`, reading only: use the terms of its `GLOSSARY.md` and respect the ADRs of the area, when it has them.

Write `context.md`:

- `## Relevant code`: the files and behaviour the request touches, with the ADRs that bear on it.
- `## Redundancy search`: search for an existing implementation of the requested behaviour by domain concept, not just by the request's wording. Say where you looked, and what was found.
- `## Prior rejections`: read `.out-of-scope/*.md` and name each file resembling this request, with why; or say that none does.

Return `searchedPlaces` (where you looked: paths or concepts, one short text each), `alreadyImplemented`, `implementationPath` (where it lives; `""` when not implemented), `priorRejections` (the paths, such as `.out-of-scope/<name>.md`; empty when none), and `event`: `gathered`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `context.md` names the relevant code, where an implementation was searched with its location when found, and the resembling rejections or that there is none.
