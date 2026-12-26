Read `item.md`, `updatedPicture` (when there), `repoPath`, `doneSoFar`.

In `repoPath`, use the project's domain glossary and respect the ADRs of the area. Run two checks:

1. Redundancy: search for an existing implementation of the requested behavior by domain concept, not only by the request's wording.
2. Prior rejection: read `.out-of-scope/*.md` and note every record that resembles this request. A repository without that folder has none.

Change nothing.

Return:

- `codebaseSummary`: the code relevant to the request, in a few sentences.
- `alreadyImplemented`: true or false; `lookedIn`: where and by which concepts you looked; `implementedAt`: where it lives, `""` when it does not exist.
- `priorRejections`: `[{ "record": ".out-of-scope/<name>.md", "resemblance": one sentence }]`, `[]` when none.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: the codebase or existing `.out-of-scope/` records cannot be read.
  - `checksDone`: both checks were run, whatever they found.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
