Read `item.md`, then the project in the folder `codebase`, in the words of its domain glossary (`GLOSSARY.md`) and respecting the ADRs of the area. Change nothing there.

Make two checks:

1. **Redundancy.** Search for an existing implementation of the requested behaviour, by domain concept, not just by the wording of the request.
2. **Prior rejection.** Read `.out-of-scope/*.md` of the codebase and note each entry that resembles this request.

Write `context.md`, on every round:

- `## Codebase summary`: what a maintainer needs to know about the code this request touches, briefly;
- `## Where I looked`: the files and folders of the redundancy search, and what it found;
- `## Prior rejections`: each resembling entry, with its file and why it resembles; or `None.`.

Return `lookedAt`, the places you searched, and `implementedAt`: where the requested behaviour already exists (file and function), or an empty string when it does not. A bug report is not implemented because the broken code exists.

When you are sent back, read `context.md` before rewriting it.
