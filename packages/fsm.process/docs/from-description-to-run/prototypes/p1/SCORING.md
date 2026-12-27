# P1: completeness → questions, scored against D4

`alternatives/D-compiler/compiler/completeness.ts` run on the eight final D4 models (`evals/runs/D4/<s>/model.json`).
Its output per scenario is `<s>.txt` (one line each: kind, rule, model field, why) and `<s>.json`. No agent call.

**Ledger.** The gaps are the evaluators' findings and score notes (`evaluation.md`, `evaluation.json`) and the
`expectations.md` items they marked missing, **kept only when they are about the model's content** (a route, an
end, an event, an outcome, a check, a tier, a phase the model has or lacks). Compiler, path-generator, fixture and
harness faults are left out (phases the compiler dissolved, deadlines no path expires, `trace.mjs` killing live
agents, `checkFailed` compiled under the wrong name, a form not showing a reason the model gave). Those are P2's.

**Caveat.** The rules were written with these evaluations open. The hit rate is an upper bound for an unseen
model; P3/P4 ran the checker on fresh models (see `../RESULTS.md`).

**Kinds.** `hit`: the item names the gap (the field and the fault). `valid`: true and worth a line, but not in the
ledger. `useless`: true to the letter but no help to the owner or the writer, or false.

## Per scenario

### s1 purchase request (3 items)

| gap | item |
|---|---|
| decline carries no reason (false departure) | **hit** `departure departures[1]` |
| `AmountCheck`'s outcome states the route | **hit** `outcome-route AmountCheck` |
| the manager's second review does not show the question asked | miss |

Other: `departures[0]` (manager role, not the requester's own manager) valid. Useless 0.
Expert questions: `who-orders`, `give-up`: not reproduced (0/2; the final model routes both already).

### s2 incident runbook (10 items)

| gap | item |
|---|---|
| a rediagnosis passes on the previous diagnosis.md and severity | **hit** `stale-evidence Diagnose` |
| `escalated` merges the decline and the 15-minute deadline | **hit** `merged-event Incident.ends.escalated` |
| `Diagnose`'s check finds the severity anywhere in the file | miss |
| monitoring has no fake (MAPPING says it does) | **hit** `system-fake monitoring` |

Other: `no-phase` (the evaluator calls the chart flat), two `outcome-route` (Confirmer, PostmortemNeeded),
`agent-failure Postmortem`, `loop-exhausted rediagnoses`, `departures[0]`: valid.
Useless 1: `end-output resolved.postmortem.md` (the source wants a postmortem for SEV1/SEV2 only).
Expert questions: `rediagnoseSpent` reproduced by `loop-exhausted`; `serviceNotBack` not (1/2).

### s3 triage skill (13 items)

| gap | item |
|---|---|
| `Apply` accepts any two labels | **hit** `check-counts Apply` |
| the root outcome "else nothing was changed" is false after Apply/Close fail | **hit** `outcome-false-on-failure` |
| five decision outcomes describe routing | **hit** `outcome-route` ×3 (ByRequest, Transition, ByOutcome; ByMode and Finish missed) |

Other: `agent-failure` (16 steps), `system-failure` repository and issue tracker, `stale-evidence Grill`, two
departures: valid. Useless 2: `system-failure triage docs` (documents, not a service), `cancel-anytime` (the
source's "override at any time" restated, already a departure).
Expert questions: none of the four (who decides after verification, skipping verification, the unlabeled
transition, the override's comment) reproduced (0/4): they are readings of the text, not missing elements.

### s4 code-review skill (8 items)

| gap | item |
|---|---|
| no phases, though the fixed-point and spec stages share cells | **hit** `no-phase CodeReview` |
| FixedPoint, Tracker, Axis outcomes state a route | **hit** `outcome-route` ×3 |
| an empty diff shares `noDiff` with a bad ref | miss |

Other: two `agent-failure`, `child-failure Reviews`, `departures[0]`: valid. Useless 0.
Expert questions: `trackerMissing`, `specUnanswered`: not reproduced (0/2).

### s5 report generation (8 items)

| gap | item |
|---|---|
| Draft's brief has two starting points in a redo | miss |

The other s5 losses are the compiler's (`checkFailed` to a named end, a reopened form not showing the reason, the
dropped speculative path).
Other: two `outcome-route`, `child-failure WriteSections`, two `stale-evidence` (Frame, Draft): valid.
Useless 3: `end-output abandoned.report.md` and `incomplete.report.md` (a report from an earlier round is left
over, not promised), `check-counts ProposeOutline` (one section per question *is* a count).
Expert questions: `section-not-written` reproduced by `child-failure WriteSections` (1/1).

### s6 to-tickets skill (10 items)

| gap | item |
|---|---|
| Draft's check accepts a contract blocked by any one migrate ticket | miss |
| PublishIssues compares only the number of blockers | **hit** `check-counts … size(i.blockedBy) == size(t.blockedBy)` |
| local ticket files are not declared outputs | miss |
| the root outcome "else nothing is published" is false after a partial publish | **hit** `outcome-false-on-failure` |
| `setupMissing` joins two facts | **hit** `two-facts` |

Other: `agent-failure` (PublishIssues first), `system-failure` codebase and tracker, `outcome-route Setup`,
`child-failure WriteTickets`, `departures[0]`: valid. Useless 1: `check-counts size(outputs.issues) ==
size(vars.tickets)` (the `.all(… exists …)` beside it checks the items).
Expert questions: `reference-not-found`: not reproduced (0/1).

### s7 follow-up skill (20 items)

| gap | item |
|---|---|
| a side step's failure (CommitNote) or one lane's failure throws the report away | **hit** `agent-failure Followup` (CommitNote listed), `child-failure RunLanes` |
| Collect never compares humanNeeded with setAside | miss |
| tiers follow the role: 16 of 24 on big/high | **hit** `tier-by-role` session, lane |
| the gate written twice, in the lane, unexplained | **hit** `departures[3]` |
| decision outcomes describe routing; root outcome false on failure ends | **hit** `outcome-route` RootKnown, RouteRelease |

Other: `agent-failure Lane`, `system-failure github`, `stale-evidence Lane`, two `no-phase` (both charts flat),
`loop-exhausted` for the two assumed bounds, three departures: valid. Useless 3: `loop-exhausted` reviewPasses and
versionPasses (the source says what follows the third pass), `check-counts BriefLanes` (one brief per lane is a
count).
Expert questions: none of seven reproduced (0/7).

### s8 onboarding (17 items)

| gap | item |
|---|---|
| withdrawal "at any point before day one" only partly modelled | **hit** `cancel-anytime` (9 waiting steps), `departures[0]` |
| three waits with nobody to answer are form text | **hit** `wait-untimed` SendWelcome, Survey; `departures[1]`, `[2]` |
| the withdrawal box cannot be answered alone | **hit** `answer-alone` ×4 |
| `unconfirmed` merges expiry, decline and withdrawal; `complete` is an event and an end | **hit** `merged-event unconfirmed`, `event-is-end-name complete` |
| root outcome "the survey is in" false after surveyDeclined | miss |
| AssignBuddy offers withdrawal after day one | miss |

Other: `outcome-route CheckContract`, `reopen-why PickLaptop`, `departures[3]`: valid. Useless 2:
`child-failure Prepare` (form-only children cannot fail), `no-phase Preparation` (three teams' steps, no shared
stage).
Expert questions: `offer-withdrawn` reproduced by `cancel-anytime`; `moved-date-reconfirm`, `survey-unanswered`
not (1/3).

## Totals

| | s1 | s2 | s3 | s4 | s5 | s6 | s7 | s8 | all |
|---|---|---|---|---|---|---|---|---|---|
| model gaps in the ledger | 3 | 4 | 3 | 3 | 1 | 5 | 5 | 6 | **30** |
| caught | 2 | 3 | 3 | 2 | 0 | 3 | 4 | 4 | **21 (70%)** |
| items | 3 | 10 | 13 | 8 | 8 | 10 | 20 | 17 | 89 |
| useless or false | 0 | 1 | 2 | 0 | 3 | 1 | 3 | 2 | **12 (max 3 a model)** |
| expert questions asked | 2 | 2 | 4 | 2 | 1 | 1 | 7 | 3 | 22 |
| reproduced | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 1 | **3 (14%)** |

**What it misses:** semantic faults inside a CEL check (s6 "any one migrate", s2 "severity anywhere", s7
humanNeeded vs setAside), prose (s5's brief), a fact the outcome claims in words rather than by cell name (s8
"the survey is in"), and what a form shows on a revisit of its own question (s1).

**What the expert was asked that it cannot ask:** readings of the text (who decides, does a count include the
first pass, must a lane wait for another, is X skipped). The writer's own questions stay; code adds the
structural minimum.
