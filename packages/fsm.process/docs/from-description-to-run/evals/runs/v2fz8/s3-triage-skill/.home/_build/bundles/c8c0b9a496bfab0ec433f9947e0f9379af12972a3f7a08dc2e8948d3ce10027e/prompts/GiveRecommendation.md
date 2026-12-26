Read `itemContent`, `stateRole`, `resolvedQuestions`, `openQuestions`, `codebaseFindings`, `redundancy`, `priorRejections`, `analysisRounds` and `analysisRequest` with `read_data`. `analysisRequest`, when present, is what the maintainer last asked to be looked into: answer it in the reasoning.

Recommend one category (`bug`: something is broken; `enhancement`: new feature or improvement) and one state:
- `needs-triage`: the maintainer still has to evaluate it;
- `needs-info`: the reporter must tell more;
- `ready-for-agent`: fully specified, ready for an agent;
- `ready-for-human`: needs a human; for a PR, ready for a human to merge;
- `wontfix`: will not be actioned; `alreadyImplemented` when `redundancy.implemented` is true, else `rejected`.

State only what the inputs hold. Name every entry of `priorRejections`: the maintainer decides whether to reject again or reconsider. Do not raise a question that is already resolved. Change nothing on the item.

Return `recommendation`.

Report no event yourself: the rules read the count of analysis rounds, and give `givenLast` once 3 rounds were done, else `given`.
