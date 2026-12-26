Make the fixes asked for, in the same pull request, and push the new head.

Read with `read_data`: `fixFor`, `repository`, `checkout`, `activeBranch`, `pullRequest`, `priorHeadSha`, `verdictFixes`, `judgedFindings`, `gateRecord`, `failingChecks`, `failureNote`, `preventionDoc`, `laneBrief`, `prKind`. For the version pull request (`prKind` = `version`), push to its own branch.

- `fixFor` = `verdict`: fix every finding of `verdictFixes`, cheap fail-open fixes included, as `judgedFindings` and the last verdict in `gateRecord` say.
- `fixFor` = `checks`: fix the failure of the change behind `failingChecks`, as `failureNote` says.

Tests first, through the production path. A problem outside the issue's scope becomes a new issue after a duplicate check; it does not ride along. Never retry inside a test or push an empty commit. Use port 0, and stop only processes you started yourself, never by name. Do not merge.

Outputs:
- `headSha` = the newly pushed head
- `appliedFixes` = the finding ids fixed on it (`[]` for a check fix)
- `applyFiled` = issues you filed, `[]` when none
- `event` = `fixesPushed`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the pushed head holds every fix asked for.
