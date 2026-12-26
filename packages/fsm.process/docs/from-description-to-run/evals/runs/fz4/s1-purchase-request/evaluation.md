# Evaluation: s1-purchase-request, Formalize export fz4

The evaluator reran everything on two fresh copies (`<scratch>/fzi/fz4/s1-purchase-request/eval/s1-purchase-request/a` and `b`) with a frozen copy of the skill's scripts and `FSM_CLI` set. There is no `LOG.md` (a Formalize export), so C8 is scored from `logs/metrics.json` and `logs/formalize-history.txt`. This is the first library written with declarative event tables (CEL `events` on every leaf, no `triggers/`).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` gives `valid: PurchaseRequest`, no warnings, rc 0. `cli build` succeeds. `check.sh` prints `validate: ok; build: ok` on both copies. |
| C2 | 3 | 15/15 PASS on copy a and copy b (44 s each). Every expected path is there: small ordered (`small-ordered`, 45 €; `threshold-exact`, 1000 €, `CheckAmount:financeNotRequired`), large ordered (`finance-ordered`, 2400 €), manager rejects, finance rejects, send back once then approve (`sendback-once`). Robustness: `same-question` (two send-backs with the same question, second edit identical, `visits` ManagerReview 3, ends `rejected` as the manager decided). `threshold-lowered` pins the parameter (`financeThresholdEur: 500`, 640 € goes to finance). No `AMBIGUOUS` line. |
| C3 | 3 | Every source sentence is in MAPPING.md's Stages table and the chart: requester form (item, reason, amountEur), the manager's 3-way choice, the send-back loop (`EditRequest` shows `The manager's question: …` and defaults the form to the request, handler line 34–37), finance approve/reject with no send-back (MAPPING row "they do not send requests back"), "above 1000" as strict `>` on a parameter, order number, ends `ordered`/`rejected`. Additions are allowed and explained: declines → `rejected` with `status` naming who, `(engine)` `Rejected` funnel, re-asks of blank fields. No agent, no child. |
| C4 | 3 | People are `asks` (`questions`, `approval` for finance); the amount decision is a table leaf over `vars.request.amountEur` and `params.financeThresholdEur`; no waits, agents or children needed, none used. |
| C5 | 3 | Descriptions imperative, outcomes checkable facts, one fact per event ("The decision read the amount above financeThresholdEur."); texts name the parameter, not 1000. Root outcomes produced by `Order` and `Rejected` (MAPPING Goals). Noise as in fz3: `managerVerdict`, `financeVerdict` are written by `set` and never read (and ManagerReview's outcome is worded on that dead variable); `FillIn`'s `incomplete` sets `note`, which no handler shows (FillIn has none; its static message covers the case). |
| C6 | 3 | No trigger code. The four handlers (`handlers/main/purchase-request.ts`, 43 lines) only call `ctx.form` with a message and a default: idempotent, no counters, no imports. Every loop goes through a person. |
| C7 | 3 | Copies a and b: identical PASS lists; every `*.path.json` byte-identical; every `*.trace.json` identical after removing ids and times. No children, no files. |
| C8 | 3 | Machine 470 s (wall 483, expert 13), 15 agent calls, `reworkCalls: 1` (Events sent back once by its text check: history line 98, `revise` with "Check: CheckAmount.financeNotRequired …"), one Verify round, one question round. Repeated calls `Cast/ListRoles` 2 and `States/ListStates` 2 are the planned re-analysis after the answer. Within the 3-point band, but 31 % slower and $0.14 dearer than fz3 (see Time). |
| C9 | n/a | No agent states. |

**Total: 24/24.**

## Expectations

- People's steps with their outcomes: yes (`FillIn` item/reason/amountEur; `ManagerReview` enum approve/reject/sendBack plus question; `FinanceReview` approval; `Order` orderNumber).
- Amount > 1000 → finance, ≤ 1000 → order: yes (`threshold-exact` at 1000, `finance-ordered` at 2400).
- Loop with the question shown: yes; `sendback-twice` checks `request#3` shows the second question and not the first (`"!Which model exactly?"`).
- Ends: ordered on both routes, rejected by the manager, rejected by finance: yes.
- No agent states, no sub-processes: yes.
- Robustness: `same-question` passes (the table fires again on an unchanged answer, `visits` ManagerReview 3).

## Path checks

Each path pins its route with distinguishing `state:event` pairs, `!State` exclusions and `visits`; forms checks name the shown texts (`review#3` holds the edited item and amount). Shared `vars` checks (`managerVerdict: approve` on five paths, `status: ordered`) tell nothing alone, but the routes separate the paths. 15 paths for 6 required: five are decline paths (one per form), as in fz3.

## Expert answers

`cast:who-orders` → "A separate purchasing role" (assume): honoured (`Order` roles and addressee `orderer`; MAPPING Cast; RESULT "Assumption of the result"). No answer overridden. (fz3's expert answered "the requester"; both libraries follow their own answer.)

## Tables

Correct: every leaf's rules are ordered first-match as they must be: the specific answered case before the catch-all (`submitted` before `incomplete`, `sendBack` with `has(...question) && trim(...) != ""` before `questionMissing`, `ordered` before `numberMissing`), `declined` on its own status, the decision ending on `"when": "true"`. All 20 rules are taken by some path (rerun traces). Readable: each rule is one line of CEL a reviewer can check against the source; the cost is repetition (`forms.X.status == "answered"` in 13 rules), JSON-escaped string literals in `set` (`"\"declined by the manager\""`), and `set`s that write labels nobody reads (`status` mid-run, `managerVerdict`, `financeVerdict`). The chart grew from 14.1 KB to 19.3 KB while the code fell from 142 to 43 lines.

Residue (`logs/residue.json`, 4 leaves, all `code`): each is a form whose message must show run data (the request judged, the manager's question, a note) or a default (EditRequest pre-filled). That is right under the engine as it is: "A table leaf with `asks` and no handler opens each ask as the chart words it" (`packages/fsm.process/docs/authoring.md`, Form states), so a static `message` cannot show `vars.request`. None could have been a table today; all four could with an engine feature: a CEL-valued ask message and default (for example `"message": { "expr": "..." }` or a `messageFrom`/`defaultFrom` pair evaluated on entry), which would leave this library with no code at all.

## Time against fz3

fz4 took 470 s machine time against 358 s (+112 s). From the step timestamps of both histories:

| stage | fz3 | fz4 | why |
| --- | --- | --- | --- |
| Chart | 57 s | 135 s | It now writes the 20 CEL rules with their `set`s (out 9.1k tokens vs 6.3k, on Opus) and reads more models first (cacheRead 252k vs 148k: `reference/tables.md`, the Proposal example, the skill's trigger-based example charts it must translate, `Trip`). The history shows ~40 s of reads, then ~90 s of writing the 19 KB chart (06:48:41 → 06:50:14). |
| Build (Paths ‖ Code) | 132 s | 113 s | fz3 ran Paths and Code in parallel; fz4's Build runs Paths alone. |
| BuildCode | — | 22 s | Code now runs after Paths, serially (BuildCode spawns it from the paths' output), so its 22 s adds to the wall instead of hiding under Paths. |
| Events | 12 s | 21 s | one send-back by the text check (+10 s). |
| Report | 34 s | 50 s | longer report (out 8.0k tokens vs 5.3k), much of it explaining the empty coverage file. |

The trigger work moved from Code (58 s) into Chart (+78 s), which is on the critical path, and Code lost its overlap with Paths. Net: Chart+Code 115 s → 157 s; the rest is the Events rework and the longer Report.

## Findings

1. **skill (Formalize Measure/Verify), high.** `logs/coverage.json` is empty (`"paths": {}`, all 20 pairs `untaken`) although 15 paths pass and take all 20. `Measure` (`formalize/processes/Formalize/handlers/main/formalize.ts:637`) reads `out/logs/check/<name>.trace.json` through `ctx.files`, but Verify declares only `out/logs/check/summary.txt` and `model/verify.json` as outputs, so the traces check.sh writes are not kept (the export's `logs/check/` holds only `summary.txt`). Report then spends a section guessing (RESULT.md "Coverage": "The path files were not opened to confirm it"). Fix: declare `out/logs/check/*.trace.json` among Verify's outputs in `formalize/processes/Formalize/process.fsm.json`, and make Measure fail loudly when a passing path has no trace.
2. **skill (Formalize Chart, time), medium.** Chart became the slowest stage (135 s, $0.72) because it now authors every table on Opus after reading four sets of models, two of them trigger-based charts it must translate (`formalize/processes/Formalize/prompts/Chart.md`, line 3). Fix: point Chart at `reference/tables.md` and one table example only (drop the trigger-based `<skillDir>/example/...` and `Trip` reads unless the model has children or waits), and move rule writing for form and decision leaves into the Events stage's model (`model/events.json` already holds each event's fact: add its `when`/`set` there on Sonnet), so Chart only assembles.
3. **skill (Formalize Build order), medium.** BuildCode waits for Paths although the residue (`out/logs/residue.json`) is known after Chart: Code no longer depends on the paths for form-only handlers. Fix: in `formalize/processes/Formalize/handlers/main/formalize.ts` (`Build`/`BuildCode`) spawn Code beside Paths when the residue has no `standin` entry (it needs only the chart and the residue), as fz3 did; that takes back ~22 s of wall.
4. **engine, medium.** All 43 remaining lines exist because a table leaf's ask has only a static message. A CEL-valued `message` and `default` on `asks` (evaluated on entry over `vars`, `params`, `state.visit`) would turn the four residue leaves into tables and this library into zero code. File: the engine's table trigger / form opening (`packages/fsm.process`, authoring.md "Form states").
5. **skill (Formalize Chart tables), low.** Rules `set` variables nobody reads (`managerVerdict`, `financeVerdict`, mid-run `status`, FillIn's `note`). Add to `Chart.md`'s Tables section: "set only a variable a later state, an end's outcome or a form reads", and have the ChartTexts lint flag a `set` target no input or outcome names.
6. **skill (carried from fz3), low.** A decline at `Order` after every approval still ends `rejected` without a question (RESULT.md "ambiguity" row); fz3's finding 3 is unaddressed (`States/prompts/ListStates.md`).
