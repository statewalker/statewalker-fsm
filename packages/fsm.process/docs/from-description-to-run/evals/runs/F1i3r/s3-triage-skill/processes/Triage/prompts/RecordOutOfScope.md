The outcome rejects an enhancement. Record it in the `.out-of-scope/` knowledge base of the
repository (the `repository` parameter), before any comment links to it.

The knowledge base holds one Markdown file per rejected concept, not per item, named
`.out-of-scope/<kebab-case-concept>.md`. Read the existing files first.

- A file already covers the concept: add this item under its `## Prior requests`.
- None does: create one, with `# <Concept>`, then `## Why this is out of scope` (the durable reason
  from `outcome.reason`: project scope, technical constraints or strategy, not a passing
  circumstance), then `## Prior requests`.

List the item as `- #<number>: <title>`. Change nothing else in the repository.

Write `record.md` as a copy of the record as it now stands. Return `recordPath`, relative to the
repository, and `event`: `recorded`, or `failed` when the repository cannot be written.
