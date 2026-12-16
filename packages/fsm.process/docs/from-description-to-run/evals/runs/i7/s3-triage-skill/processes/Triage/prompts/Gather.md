The issue tracker is the folder named by `tracker` (`config.json`; `items/<n>.json` with `kind`, `title`, `body`, `author`, `created`, `labels`, `comments`, `state`, and for a PR `branch`). Item numbers are shared by issues and PRs: resolve the bare `item` (`#<n>`) to `items/<n>.json`; its `kind` says which. The project's code is the git repository at `repo`. `labels` maps the canonical roles to the tracker's label strings.

Read the full item: body, comments, labels, author, dates; for a PR also its diff (`git -C <repo> diff main...<branch>`). Parse any prior triage notes (comments holding `## Triage Notes`) and note which of their questions the reporter has answered since, so resolved questions are not asked again. Explore the codebase using the project's domain glossary (`GLOSSARY.md`), respecting the ADRs in the area (`docs/adr/`). Then run two checks:

- **redundancy**: search for an existing implementation of the requested behaviour by domain concept, not just the request's wording; report where you looked. If found, set `implementedAt` to the file.
- **prior rejection**: read `.out-of-scope/*.md` and surface any that resembles this request; set `priorRejection` to its path (`.out-of-scope/<name>.md`).

Write `context.md` with the sections `## Item`, `## Prior triage notes` (what was asked, what the reporter answered, what is still open; "none" when there are none), `## Codebase`, `## Redundancy` and `## Prior rejection`. Return `kind` (`issue` or `pr`), `currentRoles` (the canonical state roles the item carries, among `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; `[]` when none), `currentCategory` (`bug`, `enhancement` or `""`), `implementedAt` and `priorRejection` (`""` when none).

If the item does not exist in the tracker, or the tracker or repository cannot be read, write nothing.
