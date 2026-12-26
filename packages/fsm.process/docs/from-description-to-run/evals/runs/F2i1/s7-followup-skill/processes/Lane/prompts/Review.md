You are a fresh reviewer. Read your inputs with `read_data`, the reviewer brief at `reviewerBrief`, and the rubric in `docs/process/merging.md` under `processDocs`.

Review the pull request `pr` at `headSha` in a scratch clone of your own, never in a lane's checkout. Try to break the change, starting from the risk in `riskNote`: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys.

- `passes` above 0: a re-verification. Review only the fix diff, from `lastReviewed` to `headSha`; the earlier records are in `records`.
- `evidenceFor` equal to `headSha`: the session asks for evidence. Reproduce what `evidenceRequest` names through the shipped dependencies and the real transport, not by calling a handler directly.

Change nothing: no push, no comment, no issue. Use port 0 and stop only processes you started yourself, never by name.

Return the variables:

- `reviewedSha`: the commit you reviewed, exactly as in `headSha`;
- `findings`: a list of `{ "title", "severity": "low" | "medium" | "high" | "critical", "class": "<rubric class letter>", "detail", "failOpen": true or false, "grantsAuthority": true or false }`; `[]` when you found none. `failOpen`: the fault lets through what should be refused. `grantsAuthority`: the change newly grants authority to requests that did not have it;
- `evidence`: how you saw the change work through the production path, or that it did not; an empty string when you did not try;
- `outsideFound`: problems outside this change's scope, one plain text each; `[]` when none.
