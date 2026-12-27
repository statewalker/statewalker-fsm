# Evaluation: m2 / s2-incident-runbook (Formalize3)

**Total: 23 / 24. C9: pass.** Everything was rerun on copies of the work folder with a frozen copy of the skill's scripts. The copies are in `/tmp/claude-0/s/133118587787/scratchpad/f3-evals/m2/s2-incident-runbook/eval/s2-incident-runbook/` (`a`, `b`, `a-short`, `b-short`, `c9`, `c9b`, `probe`).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `validate`: `valid: Incident`, no warnings; `validate: ok; build: ok` on every copy. The mapping lint prints one advisory line about the wording of `onCallSilent`. |
| C2 Every path runs | 3 | All 31 scripted paths pass: 28 with plain `check.sh`, and the 3 deadline paths with the timers shortened. See "The deadline paths". All three ends, the rediagnosis bound, both "service not back" loops, silence and refusal of each page, and agent failures are covered. |
| C3 Fidelity | 3 | Every source sentence is in the chart: two pages with `after: 15m` (`process.fsm.json:247`, `:323`), diagnosis with a severity, three choices, two rediagnoses, SEV1 to the commander, SEV2 and SEV3 to the engineer, postmortem for SEV1 and SEV2 only. The additions (`DiagnoseByHand`, `RecordDiagnosis`, `DecideFinal`, the return to `Mitigate`) come from the owner's recorded answers. |
| C4 Right primitives | 3 | People are `asks`, waits are `after`, severity routing is data decisions, agents have prompts, stand-ins and `Write`. See "Hierarchy and agents". |
| C5 Goals and events | 2 | Descriptions are imperatives and most outcomes can be checked. Three gaps: `acknowledgedBy holds who acknowledged the alert, or nobody` (`:199`, `:276`) is false when nobody answers; `escalated` in `PageBackup` carries two different facts; the Postmortem outcome (`:1775`) cannot be false. |
| C6 Code | 3 | CEL rules only, no trigger code. Every rule reads declared data. Agent loops stop after 3 calls, and the count starts again on a rediagnosis (probe: two refusals, a pass, a rediagnosis, one refusal, a pass). The generated handler writes one fixed file. |
| C7 Reproducible | 3 | Copies compared by script on end, steps, visits, children, files, variables and forms: 31 the same, 0 different. No children in this process. |
| C8 Effort | 3 | From `LOG.md`: 2 `Compile` (validate attempts), 1 `Check` run, no dead end. Machine time 237 s without the expert's wait, $1.086, 2 agent calls, 1 question round of 5 questions. |
| C9 Real agent | pass | `check.sh c9 claude real-as-given`: `PASS real-as-given (resolved)`, 21 s. A second path I wrote, with two rediagnoses, also ended `resolved`. |

## The deadline paths

Plain `check.sh` exits 1 on both copies. `page-backup-escalated`, `page-on-call-on-call-silent` and `page-on-call-page-backup-both-late` wait on real 15-minute timers and stop as `NOT ENDED` at the 300 s limit. With `formalize3/compiler/short.ts` all three pass on both copies. The chart diff shows only `15m` changed to `1500ms`, twice. `RESULT.md` says the timers were shortened, which is what the expectations ask for, so C2 keeps its 3.

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines, then backup, then escalated | Met |
| Diagnose and Postmortem as agent states with prompt, stand-in and `Write` | Met |
| Three options; rediagnosis with its reason, at most 2; the exit recorded | Met: after the second, `DecideFinal` offers only mitigate and false alarm (`RESULT.md`, `thirdWrongDiagnosis`) |
| Severity routing; postmortem only for SEV1 and SEV2 | Met |
| Ends resolved, false alarm, escalated | Met |
| Timeout paths tested or explained | Met, with shortened timers |

## Hierarchy and agents

`Page`, `Diagnosis` and `Mitigation` are real phases, each with a description, an outcome and outputs its leaves write (`logs/scopes.txt`, "writes up"). The silent routes are the exception for `acknowledgedBy`.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | Fits: judging and writing |
| `DiagnoseLast` | normal | medium | Fits |
| `Postmortem` | normal | medium | Fits: writing from given facts |

No state names a vendor's model. From the `DiagnoseLast` prompt of the real run (`c9b`):

> ## Where this state sits
>
> - Process Incident — Take an alert from the page through diagnosis and mitigation to a closed or escalated incident. Expected outcome: […]
> - Inside Incident › Diagnosis — Diagnose the alert, by the assistant or else by the engineer, and have the engineer decide on it, diagnosing again when it is wrong. Expected outcome: diagnosis.md holds the diagnosis and engineerChoice what the engineer chose.
>   - variable `acknowledgedBy` = "on-call engineer" — Who acknowledged the alert; nobody when the page was turned down.

The context comes from the ancestors, and the alert and the objection arrive as inputs. The brief repeats part of what the generated "What to read" and "What to produce" sections say.

## What the real agents wrote

- `real-as-given`: `diagnosis.md` has the three headings and `SEV1`, and marks its guesses. `postmortem.md` covers what happened, the cause and what was done, and says the effect of the rollback is not recorded.
- `real-rediagnose` (mine): `Diagnose` ran twice, then `DiagnoseLast` and `Postmortem`. The final diagnosis moved to the batch job named in the second objection, so the reason does reach the agent.

## The path checks

- Run over all 31 traces together, `trace.mjs ambiguous` prints nothing: routes and visits tell the paths apart.
- `postmortem.md` is in no path file, although 5 traces hold it. Its content, and its absence when the draft fails, are not checked.
- The `files` check on `diagnosis.md` tells almost nothing. It lists the three headings the `diagnosed` rule already requires; only the by-hand paths add content of their own.
- The alert text in `forms` is the same in every path. The severity, the acknowledger and "Still wrong 1" are the useful parts.
- Both rounds of `rediagnoses-bound` play the same diagnosis, so no path shows that a new one replaced the old.
- `DecideFinal:reask` and the re-asks of both pages are taken by no path (`unproved` line). The same line lists `PageOnCall:onCallSilent`, which the shortened paths do take.

## Probes

Paths I added in the `probe` copy, with my own stand-in rows:

| Probe | Result |
| --- | --- |
| The agent writes no file on a rediagnosis | Accepted as `diagnosed`; the old `diagnosis.md` stands |
| Mitigate declined after a first attempt | `mitigationNotes` goes from "First fix" to "(none recorded)" |
| Refused answers before and after a rediagnosis | The count of 3 calls starts again; correct |

## What the model could not express

- **Recorded:** a form for the one person who acknowledged. The later forms are open to both engineers and name the one meant.
- **Recorded:** an end output that exists on some routes only, so `postmortem.md` is not among the outputs of `resolved`.
- **Recorded, with a wrong reason:** silence and refusal of the backup share `escalated`. The text says the events "keep their own names in the run's log". `inspect --history` shows `escalated` for both. They can be told apart only by the timer facts or the recorded decline.
- **Not recorded:** a deadline that sets a cell.
- **Not recorded:** a form that drops an option once a loop is spent, hence the copied `DiagnoseLast` and `DecideFinal`.
- **Lacking in the library:** nothing the source asks for. For the owner's answer, no step tells the engineer to write the postmortem by hand when the draft fails.

## Top three changes

1. **Check every file an agent must write.** `formalize3/compiler/artifacts.ts`: pin required files without headings by a phrase of their example, and pin their absence on failure routes. `formalize3/compiler/completeness.ts`: flag an agent file with neither headings nor a check.
2. **Let a deadline set cells.** `formalize3/model.schema.json` (`deadline.set`) and `formalize3/compiler/chart.ts`; `completeness.ts` then holds each form outcome to every event. This is the change most likely to raise C5.
3. **Keep event names true.** `formalize3/compiler/chart.ts`: keep a step's event name when it leads to an end, or have `findings.ts` refuse a departure that says the names are kept. `formalize3/writer/GUIDE.md`: state the renaming, and that a decline never overwrites a recorded value.

## Findings

The full list with fixes is in `evaluation.json`. There are no `FRICTION:` lines to quote: this folder's `LOG.md` is written by the driver, and its "What the writer said" section is empty.
