# Evaluation: s2-incident-runbook, e0b (Formalize3)

Total **22/24**, C9 **pass**. Everything was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `validate --strict`: `valid: Incident`, no warning; `cli build` exits 0. |
| C2 | 3 | All 30 scripted paths reproduced: 27 pass as delivered; the 3 deadline paths print `NOT ENDED` there (the real 15 minutes) and pass in copies made by `formalize3/compiler/short.ts … deadlines`. Every expected end and loop is covered: SEV1, SEV2 and SEV3 resolved, false alarm, escalated, rediagnose once, twice and past the bound, both timeouts. |
| C3 | 2 | Every stage, decision, wait and end is there. One point off: "the engineer who acknowledged" is not enforced; six forms accept either engineer (process.fsm.json:750, 904, 1110, 1410, 1672, 2098). Declared as a departure, but the engine's `to` could do it. The added steps (OwnDiagnosis, RecordDiagnosis, DecideLast, OwnPostmortem, RecordPostmortem, handedOver to Escalate) come from the expert's answers, so they are not inventions. |
| C4 | 3 | People are `asks`; severity routing is decision tables; the timers are `after: 15m` (process.fsm.json:233, 318); both agents have prompts, stand-ins and `Write`. Hierarchy and tiers below. Fault noted, no point taken: `assistantStopped` as an agent output. |
| C5 | 2 | Imperative descriptions and mostly checkable outcomes. The three composites' outcomes do not hold on their `handedOver` exits, and events renamed to `resolved` keep another fact's description (PostmortemNeed: "The decision read the severity as SEV3"). |
| C6 | 3 | Rules are ordered CEL tables, one event each; file writes are idempotent; the agent checks are bounded (`rounds.max: 3`) and rediagnose is bounded at 2 by `rediagnoses`. The only loop without a bound goes through a person (not back). No engine code is imported beyond the generated stand-in player. |
| C7 | 3 | Two fresh homes: 27 of 27 traces are the same in end, steps, visits, children, files and variables; so are 3 of 3 deadline paths in two shortened copies. |
| C8 | 3 | `logs/metrics.json`: 2 Compiles, 1 Check, no dead end; 203 s machine time, $1.014, 2 agent calls, 1 question round. |
| C9 | pass | `check.sh c claude real-as-given`: `PASS real-as-given (resolved)`, both agents `claude` (claude-sonnet-5-6). |

## Expectations

- Timers, on-call then backup then escalated: met.
- Diagnose and Postmortem with files, severity variable, prompt, stand-in, `Write`: met.
- Three options; rediagnose with the reason, at most twice; the exit recorded: met. The third diagnosis goes to DecideLast (mitigate or false alarm); question and answer are in RESULT.md.
- SEV1 to the commander, SEV2/3 to the engineer; postmortem only for SEV1/SEV2: met.
- Ends resolved, false alarm, escalated: met.
- Timeout paths: tested in shortened copies and explained in RESULT.md ("Shortened timers"): met.

## Hierarchy and agent states (C4)

Diagnosis, Mitigation and PostmortemWriting are real phases with one purpose, a description, an outcome and declared outputs their leaves write. The paging steps (four leaves) stay loose at the root; a Paging phase would read better.

| state | tier | effort | fit |
| --- | --- | --- | --- |
| Diagnosis/Diagnose | normal | medium | fits: judging an alert and writing |
| PostmortemWriting/Postmortem | normal | medium | fits: writing from given facts |

No `agent.model` is set. "Where this state sits", as given to Diagnose in the C9 run:

> - Process Incident — Take a monitoring alert through paging, diagnosis, mitigation and postmortem. Expected outcome: The incident is resolved with the service confirmed back, closed as a false alarm, or escalated to the engineering manager with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, trying again when it is wrong. Expected outcome: diagnosis.md and severity hold the diagnosis, and decision what the engineer chose on it.
>   - variable `acknowledgedBy` = "on-call" — Which engineer acknowledged the page; nobody while none has.
>   - variable `assistantStopped` = null — Why the assistant gave no diagnosis or no postmortem, when it stopped.

The context comes from the ancestors, not from hand-written text.

## C9 files against the outcomes

- `diagnosis.md`: probable cause (deploy v214 exhausted the orders-db pool, with guesses marked), affected services, `## Severity` starting `SEV1`; the variable is `SEV1`. Outcome met.
- `postmortem.md`: alert, diagnosis with SEV1, mitigation as the engineer recorded it. Outcome met.
- Each agent was called once. This path has no rediagnose, so the agent loop was not tried with a real agent.

## The path checks

Every path pins its route and visits, and `trace.mjs ambiguous` reports nothing on the 27 traces. Two pairs share a route and differ only in visits (as-given / postmortem-revised, resolved / diagnose-revised), which is enough. The `vars` and `files` checks are weak on their own: seven pairs of paths have the same ones.

## What the model could not express

- Declared: a form for the one person who acknowledged. The engine has it; the model and compiler do not.
- Assumed, not a limit of the library: nobody notifies the engineering manager; `escalation.md` is written and the run ends. The source does not say how the manager is told.
- Nothing else the source asks is missing from the library.

## Top three compiler changes

1. `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`: a form addressed to the person who answered an earlier one (C3).
2. `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`: phase outcomes that hold on every exit, with a finding when they do not (C5).
3. `formalize3/compiler/chart.ts`: do not rename a leaf's event to the end while keeping its old description (C5).

## Findings

There are no `FRICTION:` lines to quote: LOG.md is written by the driver.

1. **skill, high.** Any holder of either role can act for 'the engineer who acknowledged': Decide, DecideLast, OwnDiagnosis, Mitigate, EngineerConfirm and OwnPostmortem are addressed to roles [on-call, backup]. An on-call engineer who missed the page can close the incident the backup took. The model declares this as a departure, but the engine supports it: ctx.form's `to` narrows a form to an earlier `answeredBy` (packages/fsm.process/README.md, ctx.form).
   Fix: formalize3/model.schema.json: add to a form step something like `sameActorAs: ["PageOnCall","PageBackup"]`. formalize3/compiler/chart.ts (formAsk): keep the answering actor in a variable and open the form with `to` through a handler. Then drop 'a form for one particular person' from the departures in formalize3/writer/GUIDE.md. Such a form needs a deadline or a hand-over, as the README warns.
2. **skill, medium.** When the assistant stops, the engineer's form shows internal check text, twice. own-diagnosis-handed-over shows 'The assistant stopped: The first line under `## Severity` in diagnosis.md must be the severity you return in severity. Sent back, the step must change diagnosis.md where the reason asks.' and then the same sentences again after the alert. diagnose-failed also shows its reason twice.
   Fix: formalize3/compiler/model.ts (settleFailures): it replaces only reasons starting 'Return event ', so an outcome's own `message` leaks; use the plain wording for every checkFailed. formalize3/compiler/chart.ts (the test deciding formAsk's `why`): its regex sees only answer/outputs/vars, so a cell set from state.reason is not recognised as already shown; include state.reason.
3. **skill, medium.** Both agents are told to return `assistantStopped` ('Why the assistant gave no diagnosis or no postmortem, when it stopped') with their only, successful event. The model lists it in the steps' `writes` though only `failures` sets it. A compliant agent could leave a false stop reason on a successful run; the C9 agents left it out.
   Fix: formalize3/compiler/artifacts.ts ('What to produce') and the chart's agent outputs: leave out a written cell that only `failures`/`stops` set. formalize3/writer/GUIDE.md (agent): say that such a cell does not belong in `writes`, and have the model check report it.
4. **skill, medium.** Composite outcomes do not hold on the handedOver exits. Diagnosis promises diagnosis.md, severity and decision, but OwnDiagnosis declined leaves with none of them; Mitigation promises notes and a confirmation, but Mitigate declined sets neither; PostmortemWriting promises postmortem.md, but OwnPostmortem declined writes none.
   Fix: formalize3/writer/GUIDE.md: a phase's outcome covers each exit ('…, or escalationReason says why it was handed over'). formalize3/compiler/completeness.ts: report a phase exit on which no step has written a cell its outcome names.
5. **skill, low.** The compiler renames an event to the parent's end and keeps the old description: PostmortemNeed `resolved` is described 'The decision read the severity as SEV3', RecordPostmortem `resolved` 'The handler wrote postmortem.md'. The name and the fact disagree, and the agent claims `resolved` for a drafted postmortem.
   Fix: formalize3/compiler/chart.ts: keep the model's event name on the leaf (noPostmortem, drafted, postmortemRecorded) and translate it at the process boundary, if the engine allows; else append the end's description to the renamed event's.
6. **skill, low.** Many `vars`/`files` checks tell little: seven pairs of paths have identical vars and files, and every diagnosis.md check except those after OwnDiagnosis is only the three headings. The routes and visits do separate the paths (no AMBIGUOUS line).
   Fix: formalize3/compiler/simulate.ts: check a line of content from the stand-in's example in the files, and the round's text after a rediagnose, not only headings.
7. **skill, low.** check.sh on the library as delivered exits 1: the three deadline paths wait on the real 15 minutes and take the 300 s limit each (331-337 s a run). RESULT.md explains this, and they pass in shortened copies.
   Fix: Mark such paths in the path file (for example `needs: "short"`) from formalize3/compiler/artifacts.ts, and have .claude/skills/fsm-process-from-description/scripts/check.sh skip them by name or run them in a shortened copy.
