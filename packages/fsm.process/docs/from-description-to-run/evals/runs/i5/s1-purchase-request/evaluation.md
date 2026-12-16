# Evaluation — i5 / s1-purchase-request

Evaluator reran everything on copies, with a frozen copy of the scripts: `/tmp/claude-0/s/095379950585/scratchpad/eval-i5/s1-purchase-request/{scripts,a,b}`, `FSM_CLI=packages/fsm-process.core/scripts/cli.mjs`, `scripts/check.sh <copy>` on `a` and then on `b` (each about 16 s).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | Rerun `logs/check/validate.txt`: `valid: Purchase`, no warnings; `build.txt`: `Purchase 1a40713a…` (build ok) in both copies. |
| C2 | 3 | Every expected path has a file and passes in the rerun: small `small-ordered` (ordered), large `large-ordered` (ordered), manager rejects `manager-reject` (reject), finance rejects `finance-reject` (reject), send back once then approve `sendback-ordered` (ordered), robustness `sendback-unchanged` (sent back twice with the same question, resubmitted unchanged, `visits` Request 3 / Manager 3, ends `reject` as the manager decided). Also: `at-limit-ordered` (1000 € goes without finance), 4 decline paths. 11/11 PASS. |
| C3 | 2 | All stages, the three-way manager decision, the > 1000 € data decision, finance (approve/reject, no send-back), the send-back loop and ordering with an order number are in the chart (MAPPING.md:7-16, process.fsm.json). No agent, no child: no scope creep. One point off: two ends the source does not name, `withdrawn` (requester's decline, process.fsm.json:8) and `cancelled` (orderer's decline, :13), and a root outcome widened to "withdrawn by the requester, or not ordered" (:4), although the source names every end ("ordered or when anyone rejects it"). The skill's decline rule (patterns.md:10) is partly to blame (see findings). |
| C4 | 3 | People are `asks` (request, review, finance `approval`, order); threshold is a trigger on `var:request` (triggers/purchase.ts:33-39); the send-back reason travels by `facts: { reason }` to `previousReason` (triggers:27, handlers:11-17) and the form is pre-filled with the previous request. No waits, agents or children needed. |
| C5 | 2 | Composite outcomes are produced by their children (MAPPING.md:35-45; `Approval` outcome served by Manager/Threshold/Finance/Approved). Gaps: `Threshold` and `Finance` descriptions are not imperatives (process.fsm.json:93 "Requests above 1000 euros also need finance.", :104); events `Manager:reject`/`Finance:reject` name two facts ("rejected (or declined the form)", :65, :109); the root outcome's "or not ordered" is barely checkable. |
| C6 | 3 | Each trigger reads only its `watch` key, returns one event, imports only `@statewalker/fsm-process.core/triggers` (triggers:1); handlers open forms with fixed ids, no counters; the only loop is person-driven. Minor: `Threshold` returns nothing for a non-numeric amount (triggers:35), which the form schema prevents. |
| C7 | 3 | Both copies: 11/11 PASS with the same ends; every `logs/check/*.trace.json` identical between `a` and `b` after masking timestamps and run ids; no children, no files. |
| C8 | 3 | LOG.md:10,12,14,23-26: 2 validate runs (the first expected P1 only) + 1 inside check.sh, 1 check.sh run, no dead ends, about 2.5 minutes. |
| C9 | n/a | No agent states. |

Total C1-C8: **22 / 24**.

## Path checks

No `AMBIGUOUS` or `VACUOUS` line in either rerun. Each path pins what makes it distinct: decline paths are told from explicit rejections by `managerDecision`/`financeDecision` = `declined` (manager-declines.json, finance-declines.json); small vs large by `!Finance` and `route` var; the at-limit path by `request.amountEur: 1000` and `!Finance`; loops by `visits` and by `forms` (`request#2`/`request#3` show the manager's question). The robustness path checks only the third request form's message, not the second's (the second is checked in `sendback-ordered`), which is adequate.

## Expectations

- People's steps with the expected fields and outcomes: met (process.fsm.json:25-40, 75-89, 117-123, 143-153).
- Data decision > 1000 / ≤ 1000: met (triggers:36; `at-limit-ordered`).
- Send-back loop with the question shown: met (`sendback-ordered` forms check, rerun txt: "Your manager asks: Which project is this for? Answer by editing the request.").
- Ends ordered (two routes), rejected by manager, rejected by finance: met; plus two extra ends (`withdrawn`, `cancelled`), see C3.
- No agent states or sub-processes: met.
- Robustness path: met (`sendback-unchanged`).

## Findings

1. **skill, medium** — `reference/patterns.md:10` and `SKILL.md:44` let a session invent ends for declines even when the source names its ends. The session: "the source names ends only for approvers (ordered/rejected). Did: approver declines → `reject`; requester decline → new end `withdrawn`; orderer decline → new end `cancelled`" (LOG.md:11). Fix: when the source names its ends, every decline goes to one of them (here `reject`); a new end only when the source names none, and at most one (`cancelled`).
2. **skill, low** — `reference/chart.md`: say that a decline folded into an existing event is described by their shared fact ("The manager did not approve.") and show a data decision's description as an imperative ("Route by amount: …").
3. **skill, low** — `reference/code.md`: state whether P2 counts strings in `assign`/`facts` (LOG.md:18: "unclear on whether string values inside `assign` count"); `reference/patterns.md`: add a person acting in an outside system and reporting a result is a form (LOG.md:16).
4. **scenario, low** — `expectations.md` says nothing about declines, which the skill forces every session to model; add how they are judged.
