Gather everything the triage of this item needs. Change nothing on the tracker or in the repository.

Read with `read_data`: `item`, `setup`, `currentRole`, `issueTracker`, `trackerConfig`, `codebase`,
`outOfScopeDir` and `domainDocs`. Read the tracker config at `trackerConfig` to learn which
command-line tool reaches the tracker.

1. Read the full item `item.ref`: body, comments, labels, author and dates. For a PR, read the diff too.
2. Parse any prior triage notes (comments with a `## Triage Notes` heading under the AI disclaimer),
   so that resolved questions are not asked again. Check whether the reporter has answered each
   outstanding question.
3. Explore the repository at `codebase`, using the domain glossary of `domainDocs` and respecting
   the decision records of the area (either may not exist).
4. Redundancy check: search for an existing implementation of the requested behavior by domain
   concept, not only by the request's wording.
5. Prior rejection check: read the `*.md` files in `outOfScopeDir` (the folder may not exist) and
   note each one that resembles this request.

Write `context.md` with these headings:

- `## Item`: body, comments, labels, author and dates.
- `## Diff` (PR only): what the diff changes.
- `## Redundancy check`: whether the behavior already exists, where it lives if it does, and where
  you looked.
- `## Prior rejections`: each resembling entry with its path, or "none".
- `## Prior triage notes`: resolved questions, answered and unanswered ones, or "none".

Return `alreadyImplemented` (true when the redundancy check found the behavior) and `event`:
`gathered`.

On a send-back, change only what `## How the previous visit ended` names.

Done when context.md holds the item's content, the redundancy check with where it looked, every
resembling prior rejection and the state of any prior triage notes.
