# Evaluation: s2-incident-runbook, f5 (Formalize3)

Everything was rerun on fresh copies with a frozen copy of the skill's scripts. **Total 21 / 24, C9 pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `logs/validate-strict.txt`: `valid: Incident`, no warning. |
| C2 | 3 | As delivered: 26 PASS, 3 `NOT ENDED` (`page-backup-backup-silent`, `page-on-call-on-call-silent`, `page-on-call-page-backup-both-late`: 15 real minutes). In copies made with `compiler/short.ts … deadlines` all 3 PASS. RESULT.md says so openly ("Shortened timers"), as the expectations ask. |
| C3 | 2 | Every stage, person, wait, choice and end is in the chart. Point lost: "the engineer who acknowledged" is not held to (declared departure), a restored incident can end `escalated`, and earlier mitigation notes are lost (below). |
| C4 | 3 | People are `asks`, severity routes are event tables, 15-minute waits are `after: 15m`, agents have stand-ins and `Write`. No child process is needed. |
| C5 | 2 | Imperative descriptions, mostly checkable outcomes. Faults below. |
| C6 | 3 | Event tables only; no trigger code; `rediagnoses` bounded at 2, agent rounds at 3. The rounds limit restarts on each rediagnosis (probe: 6 calls, 3 refused, never `WriteDiagnosis`). One hole in a check is a finding, not a breach of this criterion. |
| C7 | 3 | 29 paths on `a` and `b`: same status, route, instance count (1) and data-file hashes; no difference. Same for the 3 shortened paths. |
| C8 | 2 | 4 `Compile` (validate attempts), 3 `Check`, 2 `Fix`; 394 s machine time without the expert's wait, $1.09, 4 agent calls, 1 question round. No dead end. |
| C9 | pass | `real-as-given` with `claude`: `PASS (resolved)`, one call per agent state, no send-back. |

## Expectations

| Expectation | Met |
| --- | --- |
| 15-minute deadlines, on-call → backup → escalated | yes |
| Diagnose (`diagnosis.md`, `severity`) and Postmortem (`postmortem.md`), prompt, stand-in, `Write` | yes |
| Three options; rediagnose with the reason, at most 2, exit recorded | yes: then `DecideFinal` (mitigate or false alarm), recorded in RESULT.md |
| SEV1 → commander, SEV2/3 → engineer; postmortem for SEV1/SEV2 only | yes |
| Ends resolved, false alarm, escalated | yes |
| Timeout paths tested or explained | yes, both |

## C3 details

- `Decide`, `DecideFinal`, `Mitigate`, `EngineerConfirm`, `WriteDiagnosis` and `WritePostmortem` are addressed to `["on-call","backup"]`. An engineer who let the page lapse can decide. Declared in Departures; the message names who acknowledged.
- `WritePostmortem` declined goes to `Escalate`, so an incident whose service is confirmed back ends `escalated`. The owner was not asked about this decline; it is only in the `applied` note of `engineerStepsBack`, not among the assumptions.
- `Mitigate` overwrites `mitigationNotes` each round and the reopened form does not show the earlier notes. Probe with three different notes: the postmortem's agent saw only `mitigationNotes = "Raised the pool size to 40."`; the first two were gone. The form's "record everything you did" only softens this.

## C4 details

Hierarchy: `Diagnosis` (diagnose, decide, retry) and `Mitigation` (fix, confirm) are real phases, each with a description, an outcome and `outputs` its leaves write. Paging, postmortem and escalation stand at the root.

| Agent state | tier | effort | Fit |
| --- | --- | --- | --- |
| `Incident/Diagnosis/Diagnose` | normal | medium | fits |
| `Incident/Postmortem` | normal | medium | fits |

Both are the state's own; no `agent.model`. "Where this state sits" from the C9 run, `agent.Diagnose.1.json`:

> - Process Incident — Take an alert from the page through diagnosis and mitigation to a resolved, false-alarm or escalated incident. Expected outcome: The incident is resolved with the service confirmed back (and postmortem.md for SEV1 and SEV2), closed as a false alarm, or escalated with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, trying again when it is wrong. Expected outcome: diagnosis.md and severity hold the diagnosis, and decision what the engineer chose.
>   - variable `acknowledgedBy` = "on-call" — Who acknowledged the page; nobody once the incident is escalated without an acknowledgement.

Context comes from the ancestors, not from hand-written text. The prompts do list their inputs and outputs twice (the engine's sections, then the compiler's "What to read" and "What to produce").

## C5 details

- `Postmortem` must return the event `resolved`, described as "The assistant's postmortem draft passed the check": the agent is asked to claim the incident's end and a check it cannot see. RESULT.md calls the same outcome `drafted`.
- The lint prints two lines on every run: `onCallSilent` and `backupSilent` belong to the clock but are worded as a role's act.
- MAPPING.md names `Incident/Diagnose`, `Incident/Mitigate` and so on; the chart has `Incident/Diagnosis/Diagnose`, `Incident/Mitigation/Mitigate`. Its Goals section covers only the root's outcome, not the two phases'.

## The path checks

Good: each path pins its route, so the paths are distinct, and `check.sh` printed no `AMBIGUOUS` line on either copy. (With three paths not ended as delivered, that check may not have run on the full set.) Weak: what crosses the loops is not checked. Two faults were put into copies and run on the 26 paths no deadline ends:

| Fault put in | Result |
| --- | --- |
| The engineer's reason no longer reaches `Diagnose` (neither variable nor send-back; confirmed in the prompt) | **26 of 26 still PASS** |
| `Decide` and `DecideFinal` no longer show `diagnosis.md` | 23 of 26 PASS; caught only where the engineer wrote the diagnosis |

Also weak: the `files` check of `diagnosis.md` is only its three headings, which every diagnosis has; both rediagnosis reasons are the same text; both reject comments are the placeholder "Please change the part named here."; every mitigation note in a loop is the same, so a stale one would pass.

## C9: what the agents wrote

`diagnosis.md` has the three sections, `SEV1`, and says the cause is probable, not confirmed. `postmortem.md` has Alert, Diagnosis and Mitigation and stays within its inputs. It says the notes "do not record … whether the error rate recovered afterwards", although the commander had just confirmed the service back: `confirmation` is not an input of `Postmortem`.

## What the model could not express

- **Departure (declared):** a form for the one person who acknowledged. The engine has it in code (`ctx.form`'s `to`, README.md:870-884); the chart's `asks` and the compiler's tables do not.
- **Lacking, not declared:** the engineering manager is a role with no state; escalation is only a file nobody is shown. RESULT.md records the file as an assumption.

## Findings

1. **compiler, high.** No path checks that a send-back's reason reaches the agent (26 of 26 pass without it). Fix: `formalize3/compiler/artifacts.ts`: check the reason in the agent's call and give each round its own reason text.
2. **compiler, high.** The "must change the file" guard compares with what the *agent* last sent. After the engineer writes the diagnosis and then rejects it, the agent can return it untouched: probe `probe-unchanged`, `Decide -rediagnose-> Diagnose -diagnosed-> Decide`, with no file written and the engineer's severity kept. The agent's own unchanged file is refused correctly. Fix: `formalize3/compiler/chart.ts:286-299`: compare with the file as it was when the step was entered, or set `sent<Step>` in every step that writes the file.
3. **compiler, medium.** A form showing a file is not checked for it: values with a line break are skipped (`artifacts.ts`, `!v.includes("\n")`). Fix: check one distinctive line, such as the stand-in's "Round 2.".
4. **guide, medium.** Notes given again in a loop replace the earlier ones. Fix: `formalize3/writer/GUIDE.md`: a record a later step reads is appended to, or the reopened form pre-fills it.
5. **compiler, medium.** Forms cannot be held to an earlier answerer. Fix: `formalize3/model.schema.json` and `compiler/chart.ts`: an `answeredBy: <step>` on a form, compiled to a handler using `to`.
6. **compiler, medium.** An agent outcome leading to an end is renamed to the end (`drafted` → `resolved`). Fix: `compiler/model.ts` (the rename, near line 946): keep the outcome's name for the agent.
7. **guide, low.** Deadline descriptions break the clock lint. Fix: `writer/GUIDE.md`: "15 minutes passed without the on-call engineer's acknowledgement."
8. **compiler, low.** MAPPING.md leaves the phase out of state paths. Fix: `compiler/docs.ts`, `mappingMd`.
9. **harness, low.** LOG.md's "What the writer said" is empty for all four calls and the findings behind the two fixes are not kept, so they cannot be judged. Fix: `evals/harness/run-f3.mjs`: keep each round's findings.

There are no `FRICTION:` lines to quote: this run has no session log of the skill's kind.
