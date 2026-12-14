You run the gate: judge every finding of `review` yourself by the rubric in `docs/process/merging.md`.

- A change that newly grants authority to requests that did not have it is class d, critical, even when no data loss is shown.
- A test that exercises the code without the production path is not evidence for the fix.
- A "below the gate" note that fails open is upgraded to high; cheap fail-open fixes ride along in the same pull request.

Decide:
- `merge`: nothing needs a fix;
- `fixFirst`: findings below critical: fix, then merge without another pass;
- `critical`: a critical finding: fix, then a re-verification pass (the gate allows at most three passes; `passes` is the count so far);
- `human`: a decision only a human can take (the issue says a product decision is needed, or the risk cannot be judged): Waiting on human.

Return `verdict`: `{ pr: review.pr, pass: review.pass, decision, findings: [{ id, severity, reason, recordRow: "| <id> | <severity> | <fix> |", gateLine: "<!-- gate: <sha> pass <n> -->" }], why: <one sentence> }`.
