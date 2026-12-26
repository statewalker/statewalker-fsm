# Evaluation: s1-purchase-request, Formalize export fz3

Evaluator reran everything on two fresh copies (`.../eval/s1-purchase-request/a` and `b`) with a frozen copy of the skill's scripts and `FSM_CLI` set. No `LOG.md` (Formalize export): C8 is scored from `logs/metrics.json` and `logs/formalize-history.txt`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: PurchaseRequest`, no warning; `check.sh` prints `validate: ok; build: ok` on both copies. |
| C2 | 3 | 15/15 PASS on copy a and copy b. Every expected path is there and passes: small ordered (`order-at-threshold`, 1000 € exactly, `CheckAmount:financeNotRequired`), large ordered (`order-with-finance`, 1000.5 €), manager rejects (`manager-rejects`), finance rejects (`finance-rejects`), send back once then approve (`sendback-once`), robustness (`same-question`: two send-backs with the same question, the second edit identical to the first, `visits` ManagerReview 3, ends `ordered`). No `AMBIGUOUS` line. |
| C3 | 3 | Every source sentence maps to a state (MAPPING.md Stages table): requester form, manager 3-way choice, send-back loop with the question shown (`AnswerQuestion` handler shows `Question: …` and defaults the form to the request), finance approve/reject with no send-back, threshold strictly above 1000 (`amount <= threshold` → no finance), order by "whoever orders" = requester (the expert's answer), ends `ordered`/`rejected`. Additions are explained, not silent: declines → `rejected` (allowed), the `(engine)` `Rejected` state, re-asks of blank fields. No agent or child invented. |
| C4 | 3 | People are `asks` (questions / approval); the amount decision is a trigger (`CheckAmount` watches `var:request`, `var:financeThresholdEur`); no agents, children or waits needed, none used. Threshold is a parameter (`financeThresholdEur`, pinned by `threshold-parameter`). |
| C5 | 3 | Descriptions imperative ("Ask the manager to review…"); outcomes are facts (`orderNumber holds…`, `rejectedBy names…`); each event one fact; root's two outcomes produced by `Order` and `Rejected` (MAPPING.md Goals). Minor noise: `route`, `managerDecision`, `financeDecision` are written but nothing reads them. |
| C6 | 3 | Each trigger reads only its `watch` keys and returns one event; no counters; every loop goes through a person; only `@statewalker/fsm.process/triggers` imported; handlers only open forms. |
| C7 | 3 | Copies a and b: identical PASS lists; all `*.path.json` byte-identical; all `*.trace.json` identical after removing run ids and times. No children, no files. |
| C8 | 3 | `metrics.json`: machine 358 s (wall 367 s, expert 9 s), 14 agent calls, `reworkCalls: 0`, one Verify round (one check run), one question round. Repeated calls: `Cast/ListRoles` 2, `States/ListStates` 2 — the planned re-analysis after the expert's answer (history: `Record` → `Analyse` visit 2 → `Gaps` `settled`), not a send-back. Cost $2.64 (Opus $2.07, Sonnet $0.57, Haiku $0.002). |
| C9 | n/a | No agent states. |

**Total: 24/24.**

## Expectations

- People's steps with the right outcomes: yes (`FillRequest` item/reason/amountEur; `ManagerReview` enum approve/reject/sendBack; `FinanceReview` approval; `Order` orderNumber).
- Amount > 1000 → finance; ≤ 1000 → order: yes (`order-at-threshold` at exactly 1000, `order-with-finance` at 1000.5).
- Loop with the question visible: yes; `sendback-twice` checks `edit#2` shows the new question and not the old (`"!Who will use them?"`), `review#3` the edited item.
- Ends: ordered (both routes), rejected by manager, rejected by finance: yes.
- No agent states, no sub-processes: yes.
- Robustness (same question, unchanged resubmit): `same-question` passes.

## Path checks

All paths pin a route with their distinguishing events plus `!State` exclusions and `visits`; no AMBIGUOUS. Shared `vars` checks (`managerDecision: approve` in four paths) tell nothing alone but the routes separate those paths. 15 paths for 6 required: 5 are decline paths that all reach `Rejected` (see findings).

## Expert answers

`cast:who-orders` → "The requester" (assume): honoured (`Order` roles and addressee `requester`; MAPPING.md Cast). No answer overridden.

## Findings

1. **skill (Formalize Report), medium.** Report cannot see the paths and always suggests a real-agent run: RESULT.md:72 "written without opening the path files … not confirmed here" (yet `blank-answers` takes every re-ask route), RESULT.md:79 suggests `real-sendback-then-rejected`, which does not exist, for a process without agents. Fix `formalize/processes/Formalize/prompts/Report.md` (line 27) and feed it a generated coverage file (state:event per path from `logs/check/*.trace.json`); make the next step conditional on agent states.
2. **skill (Formalize Paths), medium.** Paths cost 131 s / $0.69 (26 % of the run) for 15 paths. `Paths/prompts/WritePaths.md:38` says one decline path "per place declines lead", but :60/:64 demand `decline:<state id>` per state. Count declines by target in the prompt and in the coverage check.
3. **skill (Formalize States/Chart), low.** Decline at `Order` after all approvals ends `rejected` without asking (ListStates.md:30's rule); RESULT.md itself says "This was not asked as a question; confirm it." Raise a gap question when a decline's end contradicts the route so far; and set end facts by `assign` instead of a funnel state (`Rejected`) in `Formalize/prompts/Chart.md`.
