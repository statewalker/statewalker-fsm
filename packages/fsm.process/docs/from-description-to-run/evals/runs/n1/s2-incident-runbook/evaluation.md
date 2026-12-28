# Evaluation: s2-incident-runbook, n1 (Formalize3)

Total **22 / 24**, C9 **pass**. Everything was rerun on fresh copies (`a`, `b`, `c`, and `a-late`, `b-late` with shortened deadlines) with a frozen copy of the skill's scripts.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on every copy; the session's strict run says `valid: Incident` (`logs/validate-strict.txt`). |
| C2 | 3 | 36 of 41 paths PASS as they are. The other 5 wait on the real 15 minutes (NOT ENDED), and all 5 PASS in copies made with `formalize3/compiler/short.ts … deadlines`. RESULT.md:67-71 says this openly. |
| C3 | 2 | Every stage, person, wait and route of the source is there. One addition: the engineering manager gets a form with its own 15-minute deadline (`Manager`, `ManagerLate`), so an escalated run can stay open where the source says "the runbook stops there". It is recorded as an assumption. |
| C4 | 3 | People are `asks` with one addressee each, deadlines are `after: 15m`, routing is CEL tables, and both agents have a prompt, a stand-in, `Write` and a fitting tier. |
| C5 | 2 | `PostmortemNeeded`'s outcome names an event the chart does not have (`minor`). `recorded` joins two facts, in two states (lint warnings). Decision states repeat one sentence as goal, outcome and acceptance. |
| C6 | 3 | No trigger code: event tables only. `Diagnose` has 9 rounds at most and `Postmortem` 3; the rediagnose counters stop at 2. `cases: ok (21 table leaves, 9432 cases)`, `routes: ok`. |
| C7 | 3 | Traces (steps, visits, forms, variables), instance counts and final files are identical on 41 of 41 paths (`a`/`b`) and 5 of 5 (`a-late`/`b-late`). |
| C8 | 3 | 3 `Compile`, 3 `Check`, no abandoned approach. 701 s of machine time, $3.364, 10 agent calls, 1 question round. The second `Fix` (152 s) spent part of its time on a file search across `/tmp` that it stopped itself. `logs/tries` counts 8 of the writer's own model checks, not scored. |
| C9 | pass | See below. |

## Expectations

| Expectation | Result |
| --- | --- |
| 15 min for on-call, then backup, then escalated | Met. `page-on-call-page-backup-both-late` lets both deadlines pass and ends `escalated`. |
| Diagnose and Postmortem as agents, with stand-in and `Write` | Met. |
| Three options; rediagnose at most twice, with the reason; the exit recorded | Met (question `i1`, RESULT.md:179). After two, the form still lists `rediagnose`; only a sentence says it is used up. Choosing it reopens the form. |
| SEV1 to the commander, SEV2/3 to the engineer; postmortem only for SEV1/2 | Met. SEV1: `commander-service-back-sets*`. SEV2: `postmortem-revised`. SEV3: `resolved`. |
| Ends resolved, false alarm, escalated | Met, plus `workStopped` when the assistant gives no postmortem (marked `(engine)`). |
| Timeout paths tested or explained | Met: tested with shortened timers, and explained. |

## C4: hierarchy, context, agents

- `Decide` and `Mitigate` are real phases: one purpose each, with a description, an outcome and declared outputs their leaves write. The paging steps (`PageOnCall`, `PageBackup`, `Manager`, `Escalate` and three `…Late` states) sit flat at the root, though they form a phase too.
- `DecideOnCall`/`DecideBackup` and `RecordOnCall`/`RecordBackup` are copies that differ only in the addressee and the counter. The model addresses roles only.

| agent state | tier | effort | judgement |
| --- | --- | --- | --- |
| `Incident/Diagnose` | normal | medium | fits: judging an alert and writing |
| `Incident/Postmortem` | normal | medium | fits: writing from given material |

`Diagnose`'s prompt in the run (`a/.home/rediagnoses-on-call-twice/…/jobs/agent.Diagnose.1.json`):

> ## Where this state sits
>
> - Process Incident — Take an alert from the page through diagnosis and mitigation to its end. Expected outcome: The incident is resolved with the service confirmed back, closed as a false alarm, or escalated to the engineering manager.

The inputs follow with their values and descriptions, so the context comes from the chart. The brief and the generated "What to read" then list the same inputs again.

## C9: real agent

`check.sh c claude real-commander-service-back-sets-2` gave `PASS … (resolved)`, both agent states run by `claude`, one call each. `diagnosis.md` has the three parts, starts its severity with SEV1 and marks guesses as guesses. `postmortem.md` has the four parts, calls the cause "not confirmed" and adds no outside fact. The path takes no agent loop, so rediagnosis with a real agent was not tried.

## The path checks

- No `AMBIGUOUS` line. Each path pins its route, visits, forms and variables, so the checks do tell paths apart.
- Weak spots: the `escalation.md` check has the same strings on every escalated path and never the manager's answer, though `taken`, `declined` and `unanswered` differ (the variable `managerAnswer` does pin it). `diagnosis.md` and `postmortem.md` are checked for headings only.
- 10 paths named `…-sets…` mostly test whether an optional comment is present. No path takes SEV1 or SEV2 through the backup engineer.

## What the model could not express

- RESULT.md lists no departures. Three limits show all the same:
  - A form for "whoever acknowledged": solved by doubling two steps and the counter. The engine can address one actor (`packages/fsm.process/README.md:874-884`, `to`).
  - A choice that disappears once its bound is spent: only the message text changes.
  - A message to a person that needs no answer: solved with a form and an invented deadline.
- Nothing the source asks for is missing from the library.

## Top three compiler changes

1. **Message without an answer.** `formalize3/model.schema.json` and `compiler/chart.ts`: add a step that tells a person and goes on at once. This would have raised C3.
2. **Renamed events in texts.** `formalize3/compiler/model.ts` (about line 1184): when an event is renamed to its end, rename it in the step's outcome and acceptance too. In `compiler/completeness.ts` (about line 570), also catch "and confirmed", which the skill's lint reports and the compiler does not. This would have raised C5.
3. **Forms for whoever took the work, and spent choices.** `formalize3/writer/GUIDE.md:41` and `model.schema.json:724`: let a form name the actor by a cell, and let a loop's bound remove its option. This would have saved a high finding, part of a fix round and two doubled steps.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill | high | The guide tells the writer to list every role an earlier acknowledger may hold (`also`). The first draft did so, two reviewers rated it high (the wrong engineer could answer), and the fix split two steps into four states. | `formalize3/writer/GUIDE.md:41`, `model.schema.json:724`: replace `also` for this case by an actor held in a cell. |
| skill | medium | Telling the manager needs a form, so the run waits up to 15 minutes after "the runbook stops there". | `formalize3/model.schema.json`, `compiler/chart.ts`: a step that tells a person without waiting. |
| skill | medium | `PostmortemNeeded`'s outcome says "SEV3 on `minor`" but the chart sends `resolved`. `Postmortem.drafted` in the acceptance rows is a missing event too. | `formalize3/compiler/model.ts`: apply the rename to outcomes and acceptance. |
| skill | medium | RESULT.md:115-121 lists five findings as "Open, each worth an issue". Four were fixed later: the manager is told, forms go to one engineer, Postmortem reads `standingRejection`, `commanderNote` leaves `Mitigate`. Line 125 then says "None is open". | `formalize3/compiler/review.ts:208`: list only the last round's open findings, or mark earlier ones as not re-read. |
| skill | medium | After two rediagnoses the form still offers `rediagnose`, against the recorded answer "Rediagnose is no longer offered". | `formalize3/compiler/chart.ts`: leave a spent option out of the form. |
| skill | low | The lint reports `recorded` ("recorded … and confirmed") twice; the compiler's own check looks only for "or". | `formalize3/compiler/completeness.ts`: use the lint's rule. |
| skill | low | The checks on `escalation.md` are the same for all three answers of the manager. | `formalize3/compiler/routes.ts`: include the values that differ between paths in the file checks. |

The folder has no `FRICTION:` lines. The nearest is the writer's note in LOG.md: "The slow part was my own file search across `/tmp`, which isn't needed, so I'm stopping it."
