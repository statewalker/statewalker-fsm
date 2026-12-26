Judge every finding yourself, by the rubric.

Read with `read_data`: `findings`, `reproductionAsked`, `reproduction`, `mergingDoc`, `pullRequest`, `headSha`. Read the rubric in `mergingDoc`.

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (for example, calling a handler directly instead of going through the real transport) is not evidence for the fix.
- A reviewer's "below the gate" note is upgraded to high when it fails open. Cheap fail-open fixes ride along in the same pull request: mark them to fix.

If a fix's only evidence is such a test and `reproductionAsked` is false, output `event` = `reproductionAsked` and `reproduceAsk` = what the reviewer must reproduce through the shipped dependencies (one entry per fix).

Otherwise output `event` = `judged`. If `reproductionAsked` is true, use `reproduction`; where the reproduction did not come, judge the fix unproven and say so in the reason (and mark it to fix).

Write both `judgedFindings` and `reproduceAsk` on every visit: `judgedFindings` is `[]` when you ask for a reproduction, `reproduceAsk` is `[]` when you judge.

`judgedFindings` (for `judged`): one entry per finding id, `{ "id", "severity" (critical, high, medium, low), "rubricClass", "reason", "fix" (must this pull request fix it), "grantsAuthority", "failsOpen", "belowGate" }`; `[]` when there are no findings.

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when every finding has a judged severity and a reason, or a reproduction is asked for.
