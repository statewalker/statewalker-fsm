You drive the session: judge every finding of the reviewer yourself, by the rubric in `docs/process/merging.md` in the folder `docs`. Read the pull request (`gh pr view <pull> -R <repo>`, `gh pr diff`) where a finding needs it. Post nothing and push nothing.

- A change that newly grants authority to requests that did not have it is class d, critical, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A finding that fails open is at least high, also when the reviewer called it below the gate. A cheap fail-open fix rides along in this pull request (`mustFix`).
- A test that exercises the code without the production path is no evidence for the fix. While `productionPath` is false, ask the reviewer for it.

Return `judged`, one entry per finding, none dropped: `id`, `severity`, `reason`, `mustFix`, and `row`, the exact row of the record for a fix (`| finding | severity | decision |`; empty when nothing is to be fixed). Return `gateLine`, the record's line in the form the rubric gives, `<!-- gate: … -->`, for the pull request as it will be merged; where the head will change with a fix, write `<the fixed head>` for it, in the line and in the rows: whoever merges fills it in.

Return `event`, the decision:

- `cleared`: nothing is left to fix; merge.
- `fixRequested`: at least one fix, none of them critical; merge after it.
- `criticalFound`: a critical finding; fix it and review again. On the last pass (`passes` equal to `maxPasses`), a finding still critical leaves the pull request open.
- `needsEvidence`: the reviewer must reproduce the fix through the shipped dependencies; say exactly what in `evidenceAsk`. Only while `passes` is below `maxPasses`.
- `waitingOnHuman`: only a person can settle it; give the exact steps in `humanSteps`.
