Record the rejected enhancement in the knowledge base of the working copy at `repository`, so that the same request is recognised next time. Do not commit: the maintainer approves that next. Change nothing on the tracker.

Read the guide at `outOfScopeGuide` (a relative path is looked for in `repository`), `item.json`, `closing-comment.md` (it holds the reason) and `context.json` when it exists. Then read `.out-of-scope/*.md` in `repository`:

- the concept already has an entry (a `priorRejections` entry with `sameConcept: true`, or one you find): add this item to that file and keep the rest of it;
- else create `.out-of-scope/<concept-in-kebab-case>.md`, one file for the concept.

The guide sets the format. Whether it is there or not, the entry has a `# <concept>` heading, the reason in sentences, and a list of links to the requests with this one, written `- #<itemNumber>: <title>`. On a later visit correct the same file; never add the item twice.

Write `rejection-entry.md`, an exact copy of the whole entry file.

Return `rejectionPath`: its path relative to `repository`, such as `.out-of-scope/dark-mode.md`.

If `repository` does not exist, write nothing and return nothing.
