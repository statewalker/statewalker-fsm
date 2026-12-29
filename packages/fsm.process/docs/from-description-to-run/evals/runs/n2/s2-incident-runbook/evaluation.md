# Evaluation: s2-incident-runbook, n2 (Formalize3)

Total **22 / 24**. C9: **pass**.

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The three deadline paths ran in copies made by `formalize3/compiler/short.ts` (only `15m` became `1500ms`: checked by diff). The evaluator added two paths of its own and three deliberate faults, each set in its own copy.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: Incident`, no warnings. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 31 of 34 generated paths pass with the library's own timers. The other three wait on the real 15 minutes (`NOT ENDED`) and pass with shortened timers, in both copies. Every expected end, route and loop is covered (table below). |
| C3 | 2 | All five steps, the people, both deadlines, the severity routing, the retry bound and the three ends are there. One addition costs a point: `TakeOver` (`process.fsm.json:1965`), a form the engineering manager must answer before the run ends `escalated`. It has no deadline. The source says "the incident is escalated to the engineering manager and the runbook stops there", so a silent manager keeps the run open. It is recorded as an assumption, but the owner was not asked, and the second review reported it (medium, left open). |
| C4 | 3 | People are `asks`, both pages have `after: 15m` (`:457`, `:597`), severity is a data decision, both agent states have a prompt, a stand-in and `Write`. No spawns are needed. Hierarchy, tiers and context: below. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. `check.sh` reports two events that join two facts: `Fix.restored` ("recorded the fix and confirmed the service is back") and `TakeOver.escalated` ("was given the incident and answered"). In the four generated steps (`PageOnCallLate`, `PageBackupLate`, `DiagnoseStopped`, `PostmortemStopped`) the goal and the acceptance criterion are the outcome repeated, up to a paragraph of literal values. |
| C6 | 3 | CEL event tables only, no trigger code. `cases: ok (15 table leaves, 2367 cases, 17 from cases.json)`, `routes: ok (42 pairs)`. Agent loops are bounded (`rounds.max: 3`), the diagnosis loop by a counter. The commander loop has no bound, but passes through people, and the owner asked for that (i2). |
| C7 | 3 | All 31 `*.trace.json` files and the 3 deadline ones are byte-identical between the copies. One instance per run and the same md5 for every file written. |
| C8 | 3 | 3 `Compile` (validate attempts), 3 `Check`, 519 s of machine time without the expert's wait, $3.12, 10 agent calls, no dead end. |
| C9 | pass | `check.sh <copy> claude real-commander-confirmed-sets-2`: `PASS (resolved)`, 28 s, one call per agent state, about $0.09. |

## Expectations

| expected | shown by |
| --- | --- |
| 15 minutes, then the backup, then escalated | `page-on-call-late-unanswered`, `page-backup-late-unanswered`, `page-on-call-page-backup-both-late` |
| timeout paths tested or explained | tested in shortened copies; RESULT.md says so and how to repeat it |
| Diagnose and Postmortem: prompt, stand-in, `Write`, outputs | `process.fsm.json`, `prompts/`, `scripted/`; `severity` is checked against the file's Severity section |
| three options; rediagnose carries the reason, twice at most | `diagnoses-twice`, `diagnoses-bound-sev1` (3 visits of Diagnose) |
| what follows the bound is recorded | owner's answer i1 in RESULT.md: `DecideLast` offers only mitigate and false alarm |
| SEV1 to the commander, SEV2 and SEV3 on the engineer's word | `commander-confirmed-sets`, `postmortem-revised` (SEV2), `resolved` (SEV3) |
| postmortem only for SEV1 and SEV2 | `resolved` ends after `Severity` without visiting `Postmortem` |
| ends: resolved, false alarm, escalated | all three, by several routes |

The evaluator's own paths pass: `probe-raise` (a SEV3 raised to SEV1 at `DecideLast` goes to the commander) and `probe-lower` (lowering SEV2 to SEV3 is asked again, then goes on as SEV2).

## Hierarchy, context, tiers

`Mitigate` is the one composite: a real phase (fix, route, confirm) with a description, an outcome and declared outputs that `Fix` and `Commander` write. The model's `Escalate` phase was dissolved by the compiler ("it shares 3 cell(s) inside while 10 cross it"), so `HandOver` and `TakeOver` sit under the root.

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | yes: judging a cause from an alert |
| `Postmortem` | normal | medium | yes: writing from given material |

Both agent states sit directly under the root, so their context from above is one line. From the real run's `agent.Diagnose.1.json`:

> ## Where this state sits
>
> - Process Incident — Take an alert from the page through diagnosis and mitigation to a closed or escalated incident. Expected outcome: The incident is resolved with the service confirmed back, closed as a false alarm, or escalated to the engineering manager in escalation.md.

That is enough here: the alert, the notes and the severity arrive as declared inputs. The prompts do repeat the input and output lists the engine already prints.

## The real agent's files

`diagnosis.md` has the three headings and begins its Severity section with SEV1, the value returned. It ties the cause to the release and says what the alert does not show. `postmortem.md` has its three sections, keeps to the sources, and records the commander's confirmation. It adds a "Follow-ups (suggested)" section nobody asked for. Real agents were tried on this path only, not on a rediagnosis.

## Do the path checks tell anything?

`check.sh` prints no `AMBIGUOUS` line, and paths sharing a route differ in a checked variable or visit count. Faults put into copies, run on the paths that go through the changed form:

| fault | result |
| --- | --- |
| `DecideLast` no longer saves the raised severity | **missed**, both paths that mitigate there pass |
| `DecideLast` accepts a lowered severity | **missed**, both paths and the rules layer pass |
| `Fix` no longer shows the line with the commander's reason | **missed**, all three `commander-not-back*` paths pass; the reason still shows under "Recorded so far", and no check on `fix#2` looks for it |

The library itself is right on these points; the checks would not notice a later change breaking them. Cause of the first two: the last diagnosis is always SEV1 in the stand-ins, and the only path that fills in the field answers SEV1 again. The acceptance criterion "The severity was not lowered" is therefore listed as proven, though no path tries it.

## What the model could not express

- **The one engineer who acknowledged** (declared): forms address roles, so either engineer may answer `Decide`, `DecideLast` and `Fix`; the message names the right one.
- **An unset severity** (declared): after a first diagnosis that fails, `severity` becomes `""`, outside its own `SEV1`–`SEV3` enum.
- **Telling someone without waiting for an answer** (not declared): the writer had to use a form for the escalation notice. This is the source of the C3 point.

Nothing the source asks for is missing from the library.

## Top three changes

1. `formalize3/writer/GUIDE.md` (and a notice in `model.schema.json` and `compiler/chart.ts`): a person who is only told of an end must not hold it.
2. `formalize3/compiler/routes.ts`: for a field compared with or replacing a cell, generate a value that differs and one the rule refuses.
3. `formalize3/compiler/completeness.ts` (`TWO_FACTS`, near line 570): also catch facts joined by "and", as the skill's `mapping.mjs:75` does.

## Findings

See `evaluation.json`. `LOG.md` has no `FRICTION:` lines (the driver writes it), so the findings quote the checks' output and the review logs.
