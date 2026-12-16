The tracker is the folder in `tracker` (`config.json`; `items/<number>.json` with `type` issue or pr,
`state`, `title`, `author`, `created`, `labels`, `body`, `diff` for a PR, `comments`). `labels` maps
canonical roles (bug, enhancement; needs-triage, needs-info, ready-for-agent, ready-for-human,
wontfix) to the tracker's label strings. The codebase is the git repository in `repo`
(`GLOSSARY.md`, ADRs in `docs/adr/`, rejected requests in `.out-of-scope/*.md`).

Resolve `item` (`#<number>`) to `items/<number>.json`; if there is none, write nothing and stop.

1. Read the whole item: body, comments, labels, author, dates; for a PR, the diff.
2. Parse earlier triage notes (comments with `## Triage Notes`): which questions the reporter has
   answered since, which are outstanding. Do not re-ask answered questions. Set `priorNotes` to
   `{ "found": true, "answered": <bool>, "outstanding": [<questions>] }` when there are notes.
3. Explore the codebase with the domain glossary, respecting the ADRs of the area.
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept,
   not only by the request's words. Record where you looked. If it exists, set `implemented` to
   where it lives and recommend `wontfix` with `wontfixReason` `implemented`.
5. Prior rejection: read `.out-of-scope/*.md`; set `priorRejection` to the path of one that
   resembles this request.
6. State roles: `currentState` is the item's canonical state role, `unlabeled` when it has none, or
   `conflict` when it carries several; then set `roleConflict` to the list of those roles.
7. Recommend a category and a state with reasoning: `recommendation` =
   `{ "category", "state", "wontfixReason"?: "implemented" | "rejected", "reasoning" }`. Set
   `needsGrilling` true when the request needs fleshing out before anyone can act on it.

Write `context.md` (the item, the codebase summary, "Where we looked", already implemented or not,
prior rejection, prior notes) and `recommendation.md` (the recommendation and reasoning for the
maintainer, a brief codebase summary including whether it is already implemented, an updated
picture of prior notes, conflicting roles). Change nothing in the tracker or the repository.
