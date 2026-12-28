# Evaluation: s1-purchase-request, n1 (Formalize3)

Total **23 / 24**. C9 does not apply: the process has no agent states.

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The library was also tested with six deliberate faults and four paths of the evaluator's own.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: PurchaseRequest`, no warnings. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 17 of 17 paths pass on both copies, and every expected end and loop is covered (table below). |
| C3 | 3 | All five numbered steps, the three people, the amount rule and both ends are in the chart. The additions (withdrawing, `undecided`, `notYet`) are routes for a declined form, settled by the owner (i2 to i4) and leading to an end or a form the source names. The limit as a parameter is declared as a departure; see finding 6. |
| C4 | 3 | People are `asks`, the amount is a CEL decision, and there are no children, agents or timers, as expected. Details below. |
| C5 | 2 | Descriptions are imperatives and outcomes name cells. The event `rejected` of Review and Finance says "did not approve the request", which is also true of `sentBack` and `undecided`. |
| C6 | 3 | No trigger code: CEL event tables only, first match wins. `cases: ok (6 table leaves, 1147 cases)`. Each loop passes through a person. |
| C7 | 3 | All 17 `*.trace.json` files (end, steps, visits, forms, final variables) are byte-identical between the two copies. One instance per run, no files written. |
| C8 | 3 | 3 `Compile`, 3 `Check`, 260 s of machine time, $1.721, 10 agent calls, no dead end. `logs/tries` also records 5 draft checks the writer ran inside its own turns; the scoring rule given for this run does not count them. |
| C9 | n/a | No agent states, so there are no tiers, efforts or prompts to judge and no "Where this state sits" section to quote. |

## Expectations

| expected | shown by |
| --- | --- |
| small, approved, ordered | `ordered` (1000 euros, exactly at the limit) |
| large, approved by both, ordered | `finance-finance-approved-sets` (1001), `as-given` (1200) |
| manager rejects | `review-manager-rejected` |
| finance rejects | `finance-finance-rejected` |
| send back once, then approve | `edit-edited`, which sends back twice. No path sends back exactly once and then approves. |
| same question twice, resubmitted unchanged | `edit-edited`: the second Edit resubmits the same three values, Review opens a third time, the run ends `ordered` |
| the requester sees the question | `edit#1` checks "Comment 1"; removing the question from the Edit message fails 3 paths |
| no agent, no child process | none |

The evaluator's own paths, run with `CHECK_LAYERS=0` (they replace the generated paths, and one changes the limit), all pass:

- a 500 euro request edited to 5000 goes to finance, which rejects it;
- the manager rejects after an edit;
- a 1500 euro request sent back twice, resubmitted unchanged both times, is approved by both and ordered, and the Order form shows both notes;
- a 3000 euro request started with `financeThreshold` 5000 is ordered without finance.

## Hierarchy

`Approval` (Review and Edit) is the only composite. It is a real phase with one purpose, a description, an outcome and a private cell, `question`. Its declared outputs (`item`, `reason`, `amount`, `managerVerdict`, `managerNote`, `rejectedBy`, `rejectionNote`) are all written by its leaves. The root's outputs `rejectedBy`, `rejectionNote` and `orderNumber` are written by its leaves too.

## Do the path checks tell anything?

`check.sh` prints no `AMBIGUOUS` line, but that does not show the checks are strong. Each fault was put into a copy of the chart:

| fault | result |
| --- | --- |
| `>` changed to `>=` in Amount | caught by the rules layer |
| Edit no longer shows the question | caught, 3 paths fail |
| Review no longer shows the question | **missed, 17 of 17 pass** |
| Order no longer shows finance's note | **missed, 17 of 17 pass** |
| Edit no longer saves `reason` | **missed, 17 of 17 pass** |
| Edit no longer pre-fills its fields | **missed, 17 of 17 pass** |

The library itself is right on all four missed points (read in the forms the runs printed). The checks would not notice if a later change broke them.

## Findings

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver, and its "What the writer said" lines are empty.

1. **skill, high.** Generated form checks can match by accident. `review#2` expects "ask", which is found inside "You asked:", and the question is cut off by the limit of four values. All comments are "Comment <visit>", so the manager's and finance's notes look the same. Fix: `compiler/simulate.ts:317-336` and `compiler/artifacts.ts` (`baseAnswer`).
2. **skill, high.** `writer/GUIDE.md:41` says an approver's decline rejects, against the owner's answer i4 ("Silence never approves, rejects or passes it on."). It cost two high review findings and a share of the first Fix call. Fix: make asking again the default, and let an owner's answer win.
3. **skill, medium.** Paths edit only the first text field of a pre-filled form and never check the pre-filled values. Fix: `compiler/artifacts.ts:568-580`.
4. **skill, medium.** `RESULT.md` lists a fixed fault as "Open, each worth an issue". Fix: `compiler/review.ts:208`, which collects the open findings of every round.
5. **skill, medium.** The descriptions of `rejected` were not updated when the decline route changed. Fix: `writer/GUIDE.md:55`.
6. **skill, medium.** The guide makes the 1000 euro limit a start parameter, and the requester starts the run. Fix: `writer/GUIDE.md:9`.
7. **skill, low.** Forms go to roles only. That Edit goes to any requester, not to the one who asked, is not among the departures. Fix: `model.schema.json` and `compiler/chart.ts`.
8. **skill, low.** The 17 paths take 11 distinct routes (six repeat another's, differing only in a comment or the amount), while `Finance:reask` and an edit that raises the amount above the limit are on no path. Fix: `compiler/artifacts.ts`.

## What the model could not express

- **"Their manager"**: the review goes to the role manager, not to this requester's manager (declared).
- **"Goes to the requester again"**: Edit goes to the role requester, not to the person who made the request (not declared). The engine can name actors through `ctx.form`'s `to`; the model cannot.
- The other three declared departures are choices, not limits of the model: the decline of Order, the decline of Review and Finance, and the limit as a parameter.
- The source asks for nothing else that the library lacks.

## Top three changes

1. `formalize3/writer/GUIDE.md` (lines 41 and 55): an approver's decline asks again unless the source or the owner says otherwise, and a reject alone is described as "rejected". This is the only change that would have raised the score (C5), and it would have avoided the two high review findings.
2. `formalize3/compiler/simulate.ts` and `compiler/artifacts.ts`: whole-word checks on the cells a message names, and sample text unique to each step. No score change; the paths would catch the missing question and the missing finance note.
3. `formalize3/model.schema.json` with `compiler/chart.ts`: a form addressed to a particular person (who started the run, or who answered an earlier step). No score change; it would remove one departure in part and one undeclared gap.
