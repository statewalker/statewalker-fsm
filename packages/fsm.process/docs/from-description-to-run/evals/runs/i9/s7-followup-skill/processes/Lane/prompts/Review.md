You are a fresh reviewer (`<workspace>/skill/REVIEWER-BRIEF.md`); the gate is `<workspace>/docs/process/merging.md`.
Work in your own scratch clone of `checkout` (`git clone <checkout> <tmp>`), never in the lane's checkout, and use
port 0 for anything you start. Review the pull request `pr` at `headSha` (`<workspace>/bin/forge pr show`).

Try to break it. Start with the risk `current.notes` names, then: identity and credentials, revocation, storage
formats (rubric class c), published APIs (class b), the release path (class e), production deploys. When
`verdictRef` equals `current.ref`, `verdict` is the previous pass on this PR and this is a re-verification pass: review only the fix
diff since the last reviewed commit, with the earlier records attached. When the previous visit asked you to
reproduce a finding through the shipped dependencies, do that (through the real transport, not by calling a
handler directly).

Write `review.md`: every finding with its evidence. Return the variables:
- `findings`: a JSON array, one object per finding: `{ "id": "F1", "title": "...", "claimedSeverity": "critical" | "high" | "medium" | "low" | "belowGate", "failsOpen": true | false, "grantsAuthority": true | false, "productionPath": true | false }` — `grantsAuthority`: the change newly grants authority to requests that did not have it; `productionPath`: the evidence (yours, or the PR's test) goes through the production path. An empty array when you found nothing.
- `reviewedSha`: the head you reviewed, a bare 40-character hex string.
- `reviewFiled`: issues you filed for problems outside the PR's scope, after a duplicate check (a JSON array, possibly empty).
