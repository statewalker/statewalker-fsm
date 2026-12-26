# Evaluation: s1-purchase-request, Formalize export fz5

I reran everything on two fresh copies (`<scratch>/fzi/fz5/s1-purchase-request/eval/s1-purchase-request/a` and `b`) with a frozen copy of the skill's scripts and `FSM_CLI` set, plus a third copy `c` holding one extra probe path. There is no `LOG.md` (this is a Formalize export), so C8 is scored from `logs/metrics.json` and `logs/formalize-history.txt`. This library has no code at all. It is built from 7 table leaves, 17 CEL rules, 12 `${}` interpolations and one `defaults` map, and has no `triggers/` or `handlers/` (`logs/code-size.json`: `codeLines: 0`, `residue.json`: `states: []`).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` prints `valid: PurchaseRequest` with no warnings. `check.sh` prints `validate: ok; build: ok` on both copies. `check.sh --mapping a` prints `MAPPING.md: ok`. |
| C2 | 3 | 14/14 PASS on copy a and on copy b (39 s and 38 s). Every expected path is there. Small ordered: `ordered-at-threshold` (1000 €, `CheckAmount:financeNotRequired`, `!ReviewFinance`). Large ordered: `ordered-with-finance` (1000.01 €). `manager-rejects`, `finance-rejects`, and `sendback-once` (send back, then approve). Robustness: `same-question` sends back twice with the same question; the second `answerQuestion` value is identical to the first. It reaches `ReviewRequest` a third time (`visits` ReviewRequest 3, AnswerQuestion 2) and ends `rejected` as decided. `lower-threshold` pins the parameter (`financeThresholdEur: 500`, 800 € goes to finance). No `AMBIGUOUS` line. |
| C3 | 3 | Every source sentence has a row in MAPPING.md's Stages table and a state in the chart. The requester form has item, reason and amountEur. The manager has a 3-way enum plus a question. The send-back loop shows the question (`AnswerQuestion` message `${vars.managerQuestion}`, process.fsm.json:386) and pre-fills the request (`defaults`, :414-418). Finance gets approve/reject only (`approval`, no `sentBack`). "Above 1000" is a strict `>` on a parameter (:456). The order number is recorded, and the ends are `ordered`/`rejected`. The additions are marked `(engine)` and explained: declines go to `rejected`, a `CloseRejected` funnel, and `questionMissing`. No agent and no child. |
| C4 | 3 | People's steps are `asks` (`questions`; `approval` for finance). The amount decision is a table leaf over `vars.request.amountEur` and `params.financeThresholdEur`. No waits, agents or children are needed, and none are used. |
| C5 | 3 | Descriptions are imperatives and outcomes are checkable facts. Each event description states one fact ("The decision read the amount above the finance threshold."). The root outcomes are produced by `OrderRequest` (`orderNumber`) and `CloseRejected` (`reason: vars.rejection`), as MAPPING Goals says. One weak spot: ReviewRequest's outcome ("the manager's verdict … is given") is not stored in any variable. It is checkable only through the event. |
| C6 | 2 | No code. The "code" here is the rules, and they are idempotent: no counters, first-match order correct (`sentBack` with `trim(question) != ""` before `questionMissing`; `financeNotRequired` is `"true"` last), and every loop goes through a person. **But three form leaves can stall.** `filled`, `answered` and `ordered` require `trim(field) != ""` (:197, :425, :606), which is stricter than the schema's `minLength: 1`. None of these leaves has an answered-but-invalid rule. The probe path in copy c answers `fillRequest` with `item: " "`. The form is shown `answered user` and the run then waits forever (`check.sh` killed by `timeout 150`). authoring.md, Form states: "Any other state waits for its data to change." fz4 had `incomplete`/`numberMissing` re-asks for exactly these cases; fz5 kept that only for ReviewRequest (`questionMissing`). RESULT.md "Untested" notices that no event stands for blank values, but does not say the run hangs. |
| C7 | 3 | Copies a and b give identical PASS lists, and every `*.trace.json` route is identical. There are no children and no files. |
| C8 | 3 | Machine time 408 s (wall 422, expert wait 14). 14 agent calls, `reworkCalls: 1`: ListStates was sent back once by its check, "Check: a question lacks id, about or question" (history line 316). One Verify round (`model/verify.json`: `fault: none`), one question round with 2 questions. The repeated `Cast/ListRoles` 2 and `States/ListStates` 3 calls are the planned re-analysis after the answers plus that one rework. No dead end. |
| C9 | n/a | No agent states. |

**Total: 23/24.**

## Expectations

- People's steps: yes. FillRequest (item/reason/amountEur), ReviewRequest (approve/reject/sendBack + question), ReviewFinance (approve/reject), OrderRequest (orderNumber).
- Amount > 1000 goes to finance and ≤ 1000 to ordering: yes (`ordered-at-threshold` at 1000, `ordered-with-finance` at 1000.01).
- Loop, with the question shown: yes. `sendback-twice` checks that `answerQuestion#2` shows the second question and not the first (`"!Is a cheaper model enough?"`), and that `reviewRequest#3` shows the edit.
- Ends ordered (both routes), rejected by manager, rejected by finance: yes.
- No agents, no children: yes.
- Robustness (same question twice, unchanged resubmit): `same-question` passes.

## Path checks

Each path pins what makes it distinct. It names its own `state:event` pairs, excludes states (`!OrderRequest`, `!ReviewFinance`), counts `visits` where a loop could hide, and checks form texts (`ordered-at-threshold` checks `!edited it to answer` on the first review, so the re-review text cannot leak into a first visit). The `vars.rejection` checks shared by the three requester-decline paths tell nothing on their own, but their routes separate them. There are 14 paths for 6 required: five are decline paths, one per form. No path tries a blank or whitespace-only value, which is why the stall above went unseen. Coverage (`untaken: []`) cannot see it either, because a stall is a missing event, not an untaken one.

## Expert answers

- `cast:who-orders` → "the requester" (assume). Honoured: `OrderRequest` roles and addressee are `requester` (process.fsm.json:547, :583), and MAPPING Cast and RESULT Assumptions say so.
- `states:decline-after:OrderRequest` → "rejected, no notOrdered end" (fact). Honoured: `OrderRequest declined → CloseRejected → rejected` (:91-95), path `requester-declines-ordering`. The library extends the same rule to declines at every other form. RESULT.md "Ambiguities" calls that a modelling choice. It extends the answer and does not override it.

No answer was overridden.

## Tables

**Correct, with one gap.** The rules are ordered first-match as they must be. Each `declined` rule tests its own status. The decision ends on `"when": "true"`. Every one of the 17 rules is taken by some path (`coverage.json`). The gap is the missing catch-all on three form leaves (C6).

**Readable.** Each rule is one line of CEL that a reviewer can check against the source. Form texts show the data being judged (`What/Why/Amount`, the threshold as `${string(params.financeThresholdEur)}`, never a literal 1000). The one hard-to-read spot is ReviewRequest's message (:260): an escaped ternary `${vars.managerQuestion != \"\" ? \"\\n\\n…\" + vars.managerQuestion : \"\"}` inside a JSON string. There is also the usual repetition, `forms.X.status == "answered"` in 10 rules.

**Nothing set and never read.** This fixes fz4's finding 5.
- `request` is read by every later message and by CheckAmount.
- `managerQuestion` is set to `""` by `filled` and to the question by `sentBack`. AnswerQuestion's and ReviewRequest's messages read it.
- `rejection` is set by every refusal and decline and read by `CloseRejected`'s `reason`.
- `orderNumber` is the end's outcome.

fz4's dead `managerVerdict`, `financeVerdict`, `status` and `note` are gone.

## Against fz4

| | fz4 | fz5 |
| --- | --- | --- |
| machine time | 470 s | 408 s (−62 s, −13 %) |
| cost | $2.78 | $2.31 (−17 %) |
| code lines | 43 (4 handlers) | 0 |
| rules / table leaves | 20 / 7 | 17 / 7 |
| paths | 15 | 14 |
| score | 24 | 23 |

The 3 rules fz5 lost are exactly the blank-value re-asks (`incomplete` twice, `numberMissing`), and their loss is the one point lost. Chart fell from 135 s to 91 s ($0.57). Paths, at 124 s and $0.55, is now the slowest stage, ahead of Chart.

## Findings

1. **skill (Formalize Chart prompt), high.** "Form leaf: one rule per answer, the decline its own" (`formalize/processes/Formalize/prompts/Chart.md:32`, and the same in `.claude/skills/fsm-process-from-description/reference/tables.md:26`) never says that the answered rules must cover every value the schema accepts. The chart guards `filled`/`answered`/`ordered` with `trim(...) != ""` and leaves no rule for the rest, so a whitespace answer hangs the run (probe in copy c). **Fix:** add "a form's answered rules must cover every answer its schema allows: guard only on what the schema guarantees, or end with a re-ask rule (`"event": "incomplete", "when": "forms.x.status == \"answered\""`, a self-transition, with a `set` the message shows)". Make ChartTexts' lint flag a form leaf whose answered rules carry value conditions and lack a status-only catch-all.
2. **skill (Formalize Paths prompt), medium.** WritePaths writes a `question-missing` path for the one guarded form that has a re-ask, but none for the guards without one. The stall passed Verify and coverage. **Fix:** in `formalize/processes/Paths/prompts/WritePaths.md`, require one invalid-value path per `when` that tests a field beyond `status`/an enum (a blank or whitespace value), expected to end as the chart's re-ask leads. In `check.sh`/`trace.mjs`, report `NOT ENDED: waiting with an answered form and no event` instead of a timeout.
3. **skill (Formalize time), medium.** Paths is now the critical stage: 124 s and $0.55 on Opus for 14 paths, five of them plain decline paths. **Fix:** in `formalize/processes/Formalize/process.fsm.json` (Paths' model) run WritePaths on Sonnet, or generate the decline paths from the table mechanically (one per `declined` rule) and leave the agent only the source's paths. The fz4/fz5 path files are regular enough that a template covers the declines.
4. **engine, low.** A form leaf whose answered status matches no rule waits silently forever. The validator could warn (form leaf: some answered values reach no rule), or the engine could re-open the ask, which would turn this whole class of stalls into re-asks. Files: the table trigger and validator in `packages/fsm.process` (authoring.md "Form states").
