# Evaluation: s12-house-building, h6 (Formalize3)

**Total 20 / 24. C9: pass.** Everything below was rerun on fresh copies with a frozen copy of the skill's scripts. The library covers every path the scenario asks for. Its faults show only off the generated paths: I found them with four probes of my own.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok`; `valid: Clearance, House, SiteTrack`, no warnings. |
| C2 | 3 | Every expected path is covered (table below). 70 of 70 scripted paths pass with shortened timers (`compiler/short.ts`: 65 `waits`, 5 `deadlines`). As delivered, 62 pass on both copies and the other 8 wait on the source's real timers (1 to 60 days), as `RESULT.md` says. |
| C3 | 2 | Every stage, person, decision, wait and parallel group is present. The point is lost because an optional change request holds the site until the client answers, and a lost condition does not cancel at once (faults 2 and 3). |
| C4 | 2 | People are forms, decisions are tables, waits are timers, simultaneous work is children. But `SiteTrack` is five unrelated processes behind a router, and the four stages are four pairs of near-identical states in the parent. |
| C5 | 2 | Most goals are imperatives with checkable outcomes. Not so: "What holds when nobody answered Pay is recorded." (also `ObjectLate`, `TownAnswerLate`, `CorrectLate`, `PayRemindedLate`). `Record*` promise that `site-log.md` holds price, delay and signed changes; it holds only the last stage's line, and no step reads it. |
| C6 | 2 | Rules are CEL tables; `cases: ok (85 table leaves, 8409 cases)`; loops without a person are bounded (3 agent calls). But a spawn key built from a person's text can repeat, and then the run fails (fault 1). |
| C7 | 3 | Copies `a` and `b`: 70 traces compared (end, steps, visits, children, files, vars, forms), 0 differences. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, no dead end. 2 agent calls, 1075 s of machine time, $3.191. |
| C9 | pass | `check.sh c claude real-handed-over`: `PASS real-handed-over (handedOver)`; both agent states ran on `claude`, one call each. |

## Faults found with probes

**1. Two similar reservations fail the run after the keys are handed over.** With the reservations `Scratched door!; scratched door`:

```
FAIL  same-slug (expected handedOver, got failed)
the entry of SettleHandover failed: spawn (item 2).key: "site-track-reservation-scratched-door-v1" is the key of an earlier item
```

The same path with two distinct reservations passes. The last invoice is never sent. Cause: `"reservation-" + slug(r)` (`processes/House/process.fsm.json:4346`); the guide asks for "a unique string per item", and nothing checks it.

**2. An unanswered change form stops the site.** The happy path without an answer to the foundations' change form:

```
NOT ENDED  change-silent
    root: House/Construction/BuildFoundations (running, House)
    root.3: - (completed, SiteTrack)
    root.4: SiteTrack/Changes/AskChange (running, SiteTrack)
```

The foundations are accepted, but the walls cannot start and the invoice is not sent. In the source the client *can* ask. `MAPPING.md` does state that a stage closes once the client says there is no further change, but not that silence stops the work. The form has no deadline.

**3. A lost condition cancels only when its sibling ends.** The client refuses the special foundations while objections are still open:

```
NOT ENDED  cost-refused-while-objections-open
    root: House/ClearSite (running, House)
    root.1: Clearance/Objections/Object (running, Clearance)
    root.2: - (completed, Clearance)
```

The run waits up to two months to cancel a contract the client has already cancelled. The join is written that way on purpose (`compiler/chart.ts:612`: "every child ends first, so one child stopping cancels no other child's work"), and no departure says so. The same rule keeps a stopped stage waiting for the invoice followed up beside it.

A fourth probe came out right: three bad days at the foundations and three at the roof write `notices/roof-delay-6.md`.

## Expectations

| expected | result |
| --- | --- |
| Permit: documents once, one resubmission, deposit; silence is a question | Met. The question was asked; after two months the town is reminded. |
| Posting and soil survey side by side; a lost objection cancels | Met, except how late it cancels (fault 3). |
| Special foundations priced, accepted or cancelled | Met. |
| Work plan: agent, reviewed | Met. Trades come back as data too, checked against the file. |
| One child type, four times in turn; name, checklist and share as parameters | Partly. The child is shared and the order is right. The checklist is no parameter: the form says "against the checklist of the stage" (stated as an assumption). The share goes to the payment child. |
| Weather for foundations and roof only | Met (`WeatherBound`). |
| Two failed inspections; foundations never accepted | Met. `FoundationsRule` skips the manager's form, so there is no such option. |
| Total delay, client told above five days | Met, also across stages. |
| Invoices 20, 25, 20, 15, 20; reminder, stop | Met. Work stops at the end of the round, a stated departure. Earlier invoices are not corrected when the price changes, so the shares then do not add up to the final price (stated as an assumption). |
| Three trades, certificates, joined; then finishing in order | Met. |
| Changes until the roof, priced, signed or dropped, town for the outside | Met as routes; the wait is fault 2. |
| Reservations: 30 days, confirmed one by one, 5% held back | Met: 15% at handover, 5% once cleared. Similar texts break it (fault 1). |
| House file with five parts | Met, each a checked heading. |
| Ends | Met: `handedOver`, `cancelled` with its reason. |

| expected path | result |
| --- | --- |
| Straight through | `visit-house-accepted` |
| Additional documents | `documents-documents-sent-once` |
| Refused once; twice | `town-answer-refused-sets`; `refusals-bound` |
| Objection won; lost | `handed-over`; `clear-site-site-lost` |
| Special foundations accepted; refused | `clearance-special-foundations-special-needed`; `clearance-accept-cost-cost-refused-elsewhere` |
| Two failed inspections, foundations; another stage | `site-track-foundations-rule-never-with-defects-twice`; `site-track-manager-choice-reduced-accepted` (walls) |
| Bad weather once; beyond five days | `site-track-forecast-weather-bad`; `site-track-delay-told-long-delay` |
| Reminder, work stopped, paid | `site-track-pay-stopped-never-paid-twice`; by the clock, `site-track-pay-reminded-deadline-passed-late` |
| Change signed and outside; dropped | `site-track-town-change-town-agreed-twice`; `site-track-sign-change-change-dropped-twice` |
| Reservations | `handed-over`; with the 5%, `visit-house-held-back` |

## Hierarchy and agents

The phases of `House` (`Permit`, `Planning`, `Construction`, `Finishing`, `Acceptance`, `FilePapers`) are real, each with one purpose, an outcome and outputs its leaves write. `SiteTrack` is not one thing: its outcome is "The stage is accepted, the invoice paid, the certificate given, the changes settled or the reservation confirmed". The schema allows one process per spawn step, so work of different kinds done side by side must share one. The cost shows in the chart: eight parameters for every kind, an amount of 0 for "other tracks", and `handoverStopped` and the stopped branch of `ReleaseHoldback`, which can never fire (the model says so itself).

| agent state | tier, effort | fit |
| --- | --- | --- |
| `DraftPlan` | normal, medium | Fits: a plan written from given data. |
| `HouseFile` | normal, medium | Fits: a file assembled and a schedule written. |

No vendor model is named. From the prompt of `DraftPlan` in the real run:

> ## Where this state sits
> - Process House — Take one family house from the signed building contract to the handover of the keys. Expected outcome: house-file.md holds the house file and the keys are handed over; else the contract is cancelled and cancelReason says why.
> - Inside House › Planning — Prepare the work plan and have the project manager review it, revising until approved; the project manager writes it when the assistant cannot. Expected outcome: work-plan.md holds the plan the project manager approved or wrote.

The context comes from the ancestors, not from hand-written text. The real agents' files meet their outcomes: `work-plan.md` lists the trades in order with days, materials and lead times; `house-file.md` has the five sections, copies the three certificates and writes "to be attached" where it had no document.

## The path checks

- They pin their case: route, visits, forms, files, variables and child counts. The delay path pins `notices/foundations-delay-6.md`; the signed changes pin the invoices at 65000 euros.
- One `AMBIGUOUS` line: `handed-over` also passes on five paths whose extra loops are inside children. Its own checks tell little; the five others are pinned.
- Every generated item is distinct and every form is answered, so no path could meet faults 1 to 3.
- `BRANCH … ordinarySoil: no path takes this decision branch` is false. It is printed before the paths run; `check.sh --paths-needed` after the run says `22 taken by a path`. `RESULT.md` repeats the false line.

## What the model could not express

Stated as departures: stopping work in the middle of a stage, closing the change request when the roof is accepted, addressing one trade or one neighbour, calendar mornings and working days, ordering materials ahead of a stage.

Not stated, and asked by the source:

- cancelling at once when one of two parallel conditions is lost;
- a request a person may make at any time, which holds nothing up when they make none;
- children of different kinds side by side.

## Top three changes to the compiler, its schema or the guide

1. **Leave a spawn at the first lost child.** `formalize3/model.schema.json`: `spawn.missing.when: "first" | "all"`. `formalize3/compiler/chart.ts:612`: for `first`, drop `children.all(…)` from the rule and stop the other children, as the guide says `cancel` does. A path generated with the sibling still open.
2. **Several spawns in one step, some of them optional.** `formalize3/model.schema.json` and `compiler/chart.ts`: `spawn` as a list, each with its own process, and `optional: true` for a child the join does not wait for and stops when the others are done. It removes the `Track` router and the dead branches, and answers fault 2.
3. **Hold spawn keys to being unique.** `formalize3/compiler/children.ts` and `compiler/model.ts`: refuse an `itemKey` made by `slug` of free text without its position, and play the list with two items of the same slug. `formalize3/writer/GUIDE.md`: say it under **spawn**.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill | high | Two reservations with the same slug fail the run after the keys are handed over. | `compiler/children.ts`, `compiler/model.ts`, `writer/GUIDE.md`: unique keys, checked with a repeated item. |
| skill | high | An unanswered optional change form stops the site. | `model.schema.json`, `compiler/chart.ts`: optional children. Until then `writer/GUIDE.md`: a form a person *may* fill in has a deadline or its wait is a departure. |
| skill | high | A lost condition waits for its sibling before the contract is cancelled. | `model.schema.json`, `compiler/chart.ts:612`: `missing.when: "first"`. |
| skill | medium | `SiteTrack` holds five kinds of work, with dead branches. | `model.schema.json`, `compiler/chart.ts`: several spawns per step. |
| skill | medium | The compiler's `…Late` steps have outcomes that state no fact. | `compiler/model.ts:935`: name the cells the deadline sets, or the event's description. |
| skill | medium | `site-log.md` is written four times, holds less than its outcome says and is never read. | `compiler/completeness.ts`: report a file no step, form or end reads, and an outcome naming facts the content lacks. |
| skill | low | Four pairs of near-identical stage states. | `writer/GUIDE.md`: show a sequential walk over a list (a spawn of one item, a decision for the next). |
| skill | low | The false `BRANCH` line reaches `RESULT.md`. | `scripts/check.sh`, `scripts/layers.mjs`: print the branches after the paths. |
| scenario | low | "Not four copies" does not say whether four spawn states sharing one child count as copies. | `expectations.md`: say which is meant. |

There are no `FRICTION:` lines: this folder was made by the compiler, not by a session of the skill.
