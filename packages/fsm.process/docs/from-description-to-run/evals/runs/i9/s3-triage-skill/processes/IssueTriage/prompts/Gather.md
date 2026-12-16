Triage starts here: gather context on item `item` (an issue or a pull request: on this tracker both share one number sequence, so `#N` is whichever exists). The tracker is the folder `tracker` (its `README.md` says how to read an item, with `tracker.sh show N`); the codebase is the git repository `repo`. `labelMap` maps canonical roles to the tracker's label strings.

1. Read the whole item: body, comments, labels, author, dates; for a pull request, its diff too (`git -C <repo> diff main...<branch>` for the branch the item names).
2. Parse any prior triage notes (comments with `## Triage Notes`): what was established, what was asked, and whether the reporter has answered since, so nothing resolved is asked again.
3. Explore the codebase using its domain glossary (`GLOSSARY.md`), respecting the ADRs in the area (`docs/adr/`).
4. Redundancy: search the codebase for an existing implementation of the requested behaviour by domain concept, not only by the request's wording, and say where you looked.
5. Prior rejection: read every `.out-of-scope/*.md` in the repository and name any that resembles this request.

Do not change anything on the tracker or in the repository.

Write `context.md` with the sections `## Item`, `## Prior triage notes`, `## Codebase`, `## Redundancy` (where you looked, what you found) and `## Prior rejections`.

Return the variables `kind` (`issue` or `pr`), `stateRoles` (an array of the canonical state roles the item carries now, among `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, read through `labelMap`; empty when it has none), `priorNotes` (true or false), `alreadyImplemented` (true when the requested behaviour already exists) and, when it does, `implementedAt` (the repository path where it lives).

If the tracker or the repository folder does not exist, or item `item` is not on the tracker, write nothing and stop.
