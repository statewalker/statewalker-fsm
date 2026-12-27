# Evaluation: s2-incident-runbook, f1 (Formalize3)

**Total 20 / 24. C9: pass.**

Everything was rerun on fresh copies with a frozen copy of the skill's scripts. `check.sh` ran twice on the folder as shipped (copies a and b). The two deadline paths also ran twice in copies whose 15-minute timers were cut to 1.5 s with the compiler's own `short.ts`; a diff shows only those two timers changed.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: Incident`, no warning; build ok; routes ok (50 pairs), cases ok (907 cases). |
| C2 | 2 | 21 of 23 scripted paths pass as shipped. `page-on-call-not-acknowledged` and `page-backup-not-acknowledged` are NOT ENDED at the 300 s limit, as real 15-minute timers must be, and both pass with shortened timers. Two expected routes have no path: both deadlines passing in turn, and SEV2 confirmed by the engineer then given a postmortem. |
| C3 | 2 | Every stage, person, timer and choice of the source is in the chart. One point off: a failed diagnosis ends a live incident as `failed` or `checkFailed`, not one of the source's three ends. |
| C4 | 2 | Forms, timers, decisions, code writes and agent states are the right kinds. One point off: five forms go to an invented role; also, the postmortem stage has no phase. |
| C5 | 2 | Descriptions are imperatives and most outcomes can be checked. One point off: two decision outcomes are always true, and four different facts share the event name `resolved`. |
| C6 | 3 | CEL tables only; the diagnosis loop is bounded; loops through a person need no bound; each code write replaces its whole file. |
| C7 | 3 | Traces of the 21 ended paths are identical in a and b; instance counts and final files match on all 23. The deadline paths match across the two shortened copies. |
| C8 | 3 | `logs/metrics.json`: 3 compiles, 2 checks, 1 question round, 1 fix, no dead end. 351 s machine time, $1.458. |

No path was reported AMBIGUOUS.

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines, on-call, then backup, then escalated | Met: `after: {"15m": "notAcknowledged"}` on both pages. The full chain has no path; the evaluator's own (`PageOnCall:notAcknowledged`, `PageBackup:notAcknowledged`, `HandOver:escalated`) passes twice. |
| Diagnose and Postmortem agents, prompt, stand-in, `Write` | Met: tools `read_data`, `Read`, `Write`; severity returned and compared with the file's Severity section. |
| Three choices; rediagnose at most twice, with the reason; exit recorded | Met: one return to `Diagnose`, a second to `DiagnoseLast`, then `DecideLast` offers only mitigate or false alarm. The owner's answer is in RESULT.md. |
| SEV1 to the commander, SEV2 and SEV3 to the engineer; postmortem for SEV1 and SEV2 | Met in the chart. SEV2 through to its postmortem has no path; the evaluator's own passes. |
| Ends resolved, false alarm, escalated | Met, plus the engine's `failed` and `checkFailed`. |
| Timeouts tested or explained | Met: tested in a shortened copy, and labelled so in RESULT.md. |

## C3: a failed diagnosis abandons the incident

`Diagnosis` sends `failed` and `checkFailed` straight to the end. `paths/failed.json` pins it: `PageOnCall:acknowledged`, `Diagnose:failed`, end `failed`, with no file written. The evaluator's path for `DiagnoseLast:failed` also ends `failed`. The source says the incident "ends as resolved, false alarm, or escalated", and the owner answered that a responder giving up goes to the manager.

The compiler saw half of it. `logs/findings.json` holds an open `owner` question about `DiagnoseLast`, `Diagnose` is not named (`compiler/completeness.ts:487` skips a step with no earlier result to lose), and the check still ended `check: ok`.

## C4: primitives, hierarchy, tiers

**The role.** `Decide`, `DecideLast`, `Mitigate`, `EngineerConfirm` and `PostmortemByHand` are addressed to `responding engineer`. The engine refuses an actor who does not hold an addressed role (`src/core/engine.ts:188`), so the engineer who acknowledged is locked out unless the host grants the extra role. The skill's `reference/people.md` gives the answer: address every role that person may hold. The model's schema allows one role per step.

**The hierarchy.** `Diagnosis` and `Mitigation` are real phases, each with a purpose, an outcome and outputs its leaves write (`diagnosis.md` and `severity`; `mitigationNotes`). The four postmortem steps and the two paging steps sit at the root. `DiagnoseLast` and `DecideLast` repeat `Diagnose` and `Decide` so that the last form can drop rediagnose; this is recorded and correct.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | yes |
| `DiagnoseLast` | normal | medium | yes |
| `Postmortem` | normal | medium | yes |

No vendor model is named.

**Context**, from the C9 run (`agent.Diagnose.1.json`):

> ## Where this state sits
>
> - Process Incident — Take a monitoring alert through paging, diagnosis, mitigation and postmortem. Expected outcome: The incident is resolved (service confirmed back, with a postmortem asked for SEV1 and SEV2), closed as a false alarm, or escalated to the engineering manager with handover.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer who acknowledged decide on the diagnosis, trying again at most twice when they find it wrong. Expected outcome: diagnosis.md and severity hold the diagnosis, and engineerDecision what the engineer chose on it.
>   - variable `acknowledgedBy` = "on-call engineer" — Which engineer acknowledged the page; nobody when the one paged turned it down.

The context comes from the ancestors, as it should. `Postmortem` gets the root's line only. Its generated "What to read" and "What to produce" sections repeat the engine's Inputs and Outputs, and the Outputs section calls required outputs "(optional)".

## C5: goals and events

- `Confirmer`: "The severity is known to be SEV1 or a lower one." `PostmortemNeed`: "The severity is known to be SEV3 or a higher one." Neither can be false. `writer/GUIDE.md:42` teaches this shape.
- `notNeeded`, `drafted`, `notWritten` and `saved` were all compiled to `resolved` (`logs/data.txt`).

## The path checks

- Route and visits make the paths distinct: `diagnose-revised` differs from `resolved` only by `visits.Diagnose: 2`, which is enough.
- `postmortemStatus` separates drafted, written by hand, not written and not needed. The `handover.md` checks pin real content.
- The heading checks on `diagnosis.md` say little: they hold on every path that has the file. Every stand-in diagnosis has the same text apart from its severity, so the scripted paths cannot show that a rediagnosis changed anything.
- `DiagnoseLast:failed`, `DiagnoseLast:checkFailed` and the re-ask of each form are taken by no path (12 unproved pairs, listed by the checker).

## C9: real agents

`check.sh <copy> claude real-resolved`: `PASS real-resolved (resolved)`. `Diagnose` and `Postmortem` each passed on their first call. The diagnosis has the three headings, SEV1 alone on its line, and guesses marked as guesses. The commander confirmed, and the postmortem uses only the alert, the diagnosis and the notes; it adds that the notes do not show whether the rollback or the restart fixed the service.

The session's path does not reach `DiagnoseLast`, so the evaluator also ran a loop with two different reasons. It ended `resolved`, with `Diagnose` run twice and `DiagnoseLast` once. The cause moved from the deploy, to orders-db, to the payment provider's retries, each following the engineer's reason.

## What the model could not express

1. **The engineer who acknowledged** (recorded departure). The engine can address both roles; the model cannot.
2. **`postmortem.md` as an output of `resolved` for SEV1 and SEV2 only** (recorded departure). `postmortemStatus` stands in for it.
3. **A last form without the rediagnose option.** It needed two duplicate steps (recorded as an assumption).

Missing from the library, and not recorded as a departure: a hand-over when the diagnosis itself fails.

## Top three changes

1. **Several roles per step**: `formalize3/model.schema.json` (step `role`), `formalize3/compiler/chart.ts:387` and `:415`, and the roles paragraph of `formalize3/writer/GUIDE.md`. Raises C4.
2. **Agent failures go to the hand-over**: `formalize3/compiler/completeness.ts:487` (`agent-failure`) names every such step and asks for a fix when the source has an end that hands the work on. Raises C3.
3. **Paths for the source's own sequences**: `formalize3/compiler/routes.ts` adds a route where consecutive deadlines all pass, and one success route per value a decision reads. Raises C2.

Next would be the example sentence in `formalize3/writer/GUIDE.md:42` (C5).

## Findings

The full list, with fixes, is in `evaluation.json`. This run has no `FRICTION:` lines: `LOG.md` is written by the driver.
