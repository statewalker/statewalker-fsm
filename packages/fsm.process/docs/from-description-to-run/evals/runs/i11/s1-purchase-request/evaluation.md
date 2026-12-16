# Evaluation — i11 / s1-purchase-request

The evaluator reran everything on two copies of the work folder with a frozen copy of the skill's scripts:
`/tmp/claude-0/s/095379950585/scratchpad/eval-i11/s1-purchase-request/{scripts,a,b}`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. Before each run it removed `logs/check` and `.home` from the copy.

**Total: 24 / 24.** C9: n/a (the process has no agent states, which is correct for this scenario).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: PurchaseRequest`, no warnings; `check.sh` → `validate: ok; build: ok` on both copies. |
| C2 | 3 | Both copies: 13/13 `PASS`, no `AMBIGUOUS`. Every expected path is covered: small ordered (`small-ordered`, plus `boundary-1000-ordered`), large ordered (`large-ordered`), manager rejects (`manager-rejects`), finance rejects (`finance-rejects`), send back once then approve (`sendback-then-ordered`, also through finance), and the robustness path (`sendback-same-twice-rejected`: the same question twice, the request resubmitted unchanged, `visits Request 3, Manager 3`). |
| C3 | 3 | MAPPING.md:9-29 quotes every sentence of the source. The chart has the requester form (item, reason, amountEur), the manager's 3 outcomes, the send-back loop to a pre-filled request with the question in the message (handler `Request`, lines 79-89), the `Amount` decision `> 1000`, finance approve/reject without send-back, the order number, and the ends `ordered`/`rejected`. Nothing is invented. The declines (withdraw, not ordered) go to the source's `rejected` end with `status`, which the rubric allows. `Approved`/`Rejected`/`Unfinished` are pass-through leaves. The blank-text loops are input checks the skill asks for (chart.md:44, patterns.md:25), not new stages. No agent and no child process. |
| C4 | 3 | Each person is an `asks` form: requester `questions`, manager `questions` with an `enum`, finance `approval`, purchaser `questions`. The amount is a trigger (`Amount`, triggers:37-41). There are no children, agents or waits, which is correct. |
| C5 | 3 | Descriptions are imperatives ("Ask the requester…", "Get every approval…", "Route by amount…"). Outcomes are checkable (`managerDecision is …`, `orderNumber holds non-blank text…`). The `Approval` outcome is produced by Manager/Amount/Finance/Approved/Rejected (MAPPING.md:67-79). Minor: two event descriptions bundle reject and decline ("rejected it or declined the form"), which is the documented pattern. |
| C6 | 3 | Each trigger reads only its `watch` key (`form:request`, `form:review`, `var:request`, `form:finance`, `form:order`; the pass-through leaves read nothing) and returns one event. The handlers only open forms: no spawns, no counters. Every loop is person-driven. The only import is `@statewalker/fsm.process/triggers`. |
| C7 | 3 | Copies a and b: every `logs/check/*.txt` and `*.trace.json` is identical once run ids and timestamps are masked (same end, same route, same visits, same vars; `children: {}`, `files: {}`). |
| C8 | 3 | LOG.md:13,16,18,36-39: 2 validate runs (the first expected to give only P1 errors), 1 check.sh run (13/13), about 4 minutes wall time (12:09:05 → 12:12:59), no dead end. A negative control was run outside the work folder. |
| C9 | n/a | No agent states (RESULT.md:39-41). |

## Expectations

- People's steps: requester form with item, reason and amount (process.fsm.json:36-49); manager with 3 outcomes (:91-104, triggers:21-34); finance approve/reject (:135-139); order number (:174-183). ✔
- Data decision: `amount > 1000` → `large` → Finance; otherwise `small` → Approved (triggers:40). `boundary-1000-ordered` pins that exactly 1000 does not go to finance. ✔
- Send-back loop: the requester sees the question and the pre-filled request, and the manager sees the edit. `sendback-then-ordered` checks `request#2` for "Which model" and "Laptop", and `review#2` for "Laptop, ThinkPad X1". ✔
- Ends: ordered by two routes (small, large), rejected by the manager, rejected by finance. ✔
- No agents or children. ✔
- Robustness path: in `sendback-same-twice-rejected`, the run reached the manager a third time (`root/Manager/3`) and ended `rejected`. ✔

## Quality of the path checks

- Each path pins what makes it distinct, through `route` (inner states with events), `visits` and `vars`. check.sh printed no `AMBIGUOUS`.
- Some single checks are vacuous. `orderNote: ""` (order-blank-number), `managerNote: ""` (sendback-without-question) and `question: ""` (sendback-then-ordered) hold at the end of every `ordered` path, so they prove nothing on their own. These paths are still told apart by their `route`/`visits`. check.sh's AMBIGUOUS test compares whole paths, so it cannot see this.
- In `forms` checks that list two texts (`request#3: ["Who will use it", "Drawing tablet"]`), the second text matches the pre-fill alone. The first one (the question) does the real work.
- The finance decline has no path of its own. testing.md:29 allows this (it goes the same way as the manager's decline), and RESULT.md:53 records it.
- Not required, but worth noting: on a second review the manager sees the edited request but not the question they asked.

## Findings

1. **skill, medium**: `reference/chart.md:44` does not say whether the text-of-spaces check is required. The session added a blank-text loop to every free-text field, so 3 of 13 paths exist only for that (LOG.md:28, "FRICTION: … The skill does not say whether that check is required or only allowed."). **Fix:** in chart.md:44 and patterns.md:25, require the check only for a field that one choice needs and the schema cannot require (the send-back question). Say that it is optional, with no loop row or path, for a field the schema already requires with `minLength`.
2. **skill, medium**: `reference/patterns.md:10` does not say what to do when the non-success end names an act ("anyone rejects it") and a decline does not fit that act. That happens when the purchaser declines the order form (LOG.md:27, "FRICTION: A declined order form has no fitting end."). The session's choice is right (`rejected`, `status: notOrdered`). **Fix:** add a sentence to patterns.md:10: such a decline still goes to that end, the status variable says what happened, and no new end is added.
3. **skill, low**: testing.md and code.md have three gaps that shaped the checks:
   - a `forms` check also matches the pre-fill (LOG.md:32);
   - a `vars` value every path with the same end shares proves nothing, and the AMBIGUOUS test misses it;
   - it is unclear whether `previousReason` survives a self re-ask (LOG.md:29).

   **Fix:** add one sentence for each to testing.md:26, testing.md:28 and code.md:128. Optionally, `trace.mjs ambiguous` could warn per `vars` key whose value is the same at the end of every path with that end.

No engine or scenario findings.
