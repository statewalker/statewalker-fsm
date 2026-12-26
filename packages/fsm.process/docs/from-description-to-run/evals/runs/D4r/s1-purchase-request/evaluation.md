# Evaluation: s1-purchase-request, D4r (alternative D, compiler)

Rerun on two fresh copies with a frozen copy of the skill's scripts. **Total 24/24; C9 not applicable (no agent states).**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: PurchaseRequest`, exit 0, no warnings. `build` ok (`PurchaseRequest d0dda9b9…`). Recompiling `model.json` gives identical `processes/`, `paths/` and `MAPPING.md`. |
| C2 | 3 | 8 of 8 paths PASS on both copies. All expected routes are covered; see the table below. |
| C3 | 3 | All five numbered steps, the four people, the threshold and both ends are in the chart. Declines go to `rejected`, an end the source names. "Their manager" as a role is a recorded departure (`MAPPING.md`, Departures). No agent or child process invented. |
| C4 | 3 | Five `asks`, one data decision (`Amount`), no spawn, timer or agent, and none is needed. Flat chart of 6 leaves; root has a description, an outcome and the output `orderNumber`, written by `Order`. No composite is needed at this size. Agent tiers and "Where this state sits": not applicable, no agent states or prompts. |
| C5 | 3 | Imperative descriptions, one fact per event, both ends mapped to the root outcome in `MAPPING.md` Goals. Nit: `Amount`'s outcome (`process.fsm.json:485`) states a route, not a fact held in a cell. |
| C6 | 3 | No trigger code: CEL tables only, one event per evaluation, `set` assigns values with no increments. Every loop passes through a person. |
| C7 | 3 | All 8 trace files are byte-identical between the copies (`cmp`); same ends and variables; no children or output files. |
| C8 | 3 | `LOG.md`: 2 `compile.ts --check` runs, 2 writer `check.sh` runs, no dead end; 101 s wall, 10 s expert, 91 s machine; $0.98. The first check already said `model: ok`; the second followed a voluntary simplification of the threshold expression. |
| C9 | n/a | No agent states. |

## Expectations

| expected | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` (exactly 1000) | PASS |
| large, both approve, ordered | `amount-above-threshold` (1500) | PASS |
| manager rejects | `review-rejected` | PASS |
| finance rejects | `finance-rejected` | PASS |
| send back once, then approve | contained in `edit-edited`, which goes round twice; the evaluator's own once-only path also passes | PASS |
| send back twice, same question, second resubmission unchanged | `edit-edited`: `Review` 3 visits, `Edit` 2, `Question 1` both times | PASS |
| requester sees the question | `edit#1`: "Your manager asks: Question 1 Edit your request to answer it." | PASS |

## Evaluator's probes

- Behaviour, 8 of 8 PASS: send back once; edit raises the amount over 1000 (goes to Finance); edit lowers it under 1000 (skips Finance); 1000.01 (goes to Finance); send back with no question (asked again with "Write the question the requester must answer."); blank item (asked again); manager declines the form; `financeThreshold` 500. Run with `CHECK_LAYERS=0`: the last path's parameter otherwise fails a hand case, see finding 6.
- Faults put into copies of the chart:

| fault | caught by |
| --- | --- |
| `>` to `>=` | rules layer, and 3 paths |
| question removed from the Edit form | `edit-edited`, `edit-rejected` |
| Edit no longer saves the amount | `edit-edited` |
| Finance's decline rule removed | rules layer (`RULE DECLINE`) |
| Edit's `defaults` (the pre-filled request) removed | **nothing: all 8 paths pass** |

## Are the path checks meaningful?

Mostly. Each path pins its exact route, and the rerun prints no `AMBIGUOUS` line. Weak points:

- `finance#1` pins `"approve"` in both Finance paths. It matches only as part of the fixed words "The manager approved": Finance neither reads nor shows `managerVerdict`. The check is vacuous.
- `order-rejected` and `ordered` differ only in the last step, which the route pins.
- The five `reask` pairs are listed as unproved. The rules layer covers their rules; no path shows the re-ask text.
- The recorded assumption (an edited amount meets the threshold again) has no path where the edit changes the branch.

## What the model could not express

- **Departure, recorded:** the request goes to the `manager` role, not to the requester's own manager. A role assignment outside the process must pick the right person.
- Nothing else the source asks is missing from the library. The purchaser role is an assumption, marked as such in `MAPPING.md` Cast and answered by the expert.

## Findings

1. **engine, medium.** `cli sequence` reports a loop that does not exist: `RESULT.md` shows `again: Finance —approved→ Order`. `reachOrder` (`packages/fsm.process/src/definitions/scopes.ts:1062`) notes any transition to an already ordered state, so a join of two forward branches counts as a loop. Fix: note only transitions whose target can reach the source again.
2. **compiler, medium.** Generated paths do not pin a form's pre-filled values, so losing `defaults` goes unseen. Fix in `compiler/simulate.ts`: evaluate the entry's `defaults` and add them to the path's `forms` pins. The skill's `scripts/trace.mjs:210` already compares pre-filled values, so nothing else changes.
3. **compiler, medium.** No generated path has an edit that changes a later decision. Fix in `compiler/routes.ts` (`coveringRoutes`) and `compiler/artifacts.ts` (`formAnswers`): when a loop rewrites a cell a later decision reads, add a route whose first round takes one branch's example and whose edit takes the other's.
4. **compiler, low.** Coincidental pins: `compiler/simulate.ts:94` pins any variable whose text occurs in the message. Fix: pin only cells the message expression reads.
5. **compiler, low.** Paths answer `question: "Question 1"` even when the manager approves or rejects. Fix in `compiler/artifacts.ts` (`formAnswers`): leave out optional fields the chosen answer neither requires nor sets.
6. **skill, low.** `scripts/cases.mjs:375` applies the first path's `params` to the hand cases, so adding a path with another threshold fails a correct case ("expected withinThreshold, got aboveThreshold … financeThreshold=500"). Fix: evaluate hand cases with the manifest's defaults and `_params` only.
7. **skill, low.** The case count depends on earlier runs: 421 on a fresh folder, 1243 once `logs/check/*.trace.json` exists (`cases.mjs:414` takes up to three traces). `RESULT.md`'s 1243 is a rerun's figure. Fix: print how many traces seeded the cases.

There are no `FRICTION:` lines to quote: this is not a skill session, and the transcripts show no failed check.

## Top three changes to the compiler, schema or guide

None would raise this score, which is already the maximum. These would strengthen the evidence behind it: finding 2 (`compiler/simulate.ts`), finding 3 (`compiler/routes.ts` with `compiler/artifacts.ts`), finding 4 (`compiler/simulate.ts:94`).
