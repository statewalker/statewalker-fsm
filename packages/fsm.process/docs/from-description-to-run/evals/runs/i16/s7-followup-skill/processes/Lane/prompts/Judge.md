Read the variables `reviewFindings`, `passes`, `subject`, `head`, `repo`, `gateRecords` and `docs` with `read_data`, then `<docs>/docs/process/merging.md` (the gate, its rubric, the record row and the gate line).

Judge every finding yourself, by the rubric:
- a change that newly grants authority to requests that did not have it is class d, even when no data loss is shown;
- a test that exercises the code without the production path is no evidence for the fix: ask the reviewer to reproduce it through the shipped dependencies;
- a "below the gate" note is high when it fails open; cheap fail-open fixes ride along in the same pull request.

File each finding outside the issue's scope as a new issue in `repo` after a duplicate check (`gh issue create -R <repo> ...`); it never rides along.

Decide: `merge` (after the listed fixes; no critical finding open), `reverify` (after a critical fix; a re-verification pass follows), `reproduce` (with the question for the reviewer) or `waitingOnHuman` (with the exact steps the human must take).

Return the variable `verdict`:

```
{ "head": "<head>", "decision": "merge | reverify | reproduce | waitingOnHuman",
  "findings": [{ "id": "F1", "severity": "critical | high | medium | low", "class": "a | b | c | d | e | none", "reason": "...", "failsOpen": true|false, "grantsAuthority": true|false, "productionPath": true|false }],
  "fixes": [{ "id": "F1", "row": "<the exact record row, starting with |>", "gateLine": "<!-- gate: ... -->" }],
  "filed": ["owner/repo#n"], "question": "<for reproduce, else empty>", "waiting": "<for waitingOnHuman, else empty>" }
```
