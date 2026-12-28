# Evaluation: s2-incident-runbook, run e1b (Formalize3)

**Total 22 / 24. C9: pass.** Everything was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Incident`, no warning; `build: ok` on both copies. |
| C2 | 3 | 25 of 28 paths pass in the library as delivered. The other 3 wait on the source's real 15-minute timers and print `NOT ENDED`. All 3 pass in copies made with `short.ts … deadlines`, twice, and RESULT.md "Shortened timers" says so. Every end, the rediagnose loop and its bound, and both late pages have a path. |
| C3 | 3 | Every stage, person, wait and decision of the source is in the chart. The silent points (third rediagnosis, service not back, declines) were asked and are recorded with their answers. |
| C4 | 2 | Primitives, tiers and phases fit. `postmortem.md`, the product of stage 5, is no output of the root. |
| C5 | 2 | Goals and outcomes are mostly checkable. The root's outcome omits the postmortem, any non-empty postmortem passes its check, and "DraftPostmortem gave no result" is sent as `resolved`. |
| C6 | 3 | No trigger code: CEL tables. `Decide` is bounded by `rediagnoses` (2) and agent rounds by 3. The unbounded `notBack` loops pass through a person. |
| C7 | 3 | 28 traces compared between two fresh homes (25 full-library, 3 shortened): 0 differ after ids and times are normalised. |
| C8 | 3 | LOG.md: 2 compiles, 1 check, no dead end; 165 s machine time, $0.909, 2 agent calls, 1 question round. The writer's own `check-model.sh` calls are not logged, so they are not counted. |
| C9 | pass | `real-as-given` ended `resolved`. An extra path written for this evaluation, with one rediagnosis, also ended `resolved`. |

## Reruns

- `check.sh a`: 5 m 31 s, nearly all of it the three deadline paths waiting for the 300 s limit.
- `check.sh b`: run with `CHECK_LIMIT=60`, 1 m 16 s, the same verdict for every path. A 15-minute timer cannot fire within either limit.
- Layers: `routes: ok (46 pairs, 21 covering routes)`, `cases: ok (16 table leaves, 944 cases)`. No `AMBIGUOUS` or `REPLAY` line.
- `unproved` names 7 pairs. The shortened copies take 4 of them (both `deadlinePassed`, `onCallSilent`, `backupSilent`). Three `reask` pairs remain: `PageOnCall`, `PageBackup`, `DecideFinal`.

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines, then backup, then escalated | Met: `after: {"15m": "deadlinePassed"}` on both pages; path `page-on-call-page-backup-both-late` |
| Agent states with prompt, stand-in and `Write` | Met: `Diagnose`, `DraftPostmortem` |
| Three options; rediagnose with its reason, at most twice; the exit recorded | Met: a third request leads to `DecideFinal` (mitigate or false alarm); RESULT.md "Questions and answers" |
| Severity routing; postmortem for SEV1 and SEV2 only | Met; SEV1, SEV2 and SEV3 each have a path |
| Ends resolved, false alarm, escalated | Met |
| Timeouts tested or explained | Met: tested in shortened copies, and explained |

## C4 in detail

**Hierarchy.** `Paging`, `Diagnosis` and `Mitigation` are real phases, each with one purpose, a description, an outcome and declared outputs its leaves write (`acknowledgedBy`; `diagnosis.md`, `severity`, `decision`; `mitigationNotes`, `confirmation`).

**The gap.** The model lists `postmortem.md` under `exports`, but the root's `outputs` hold only `escalation.md` and `postmortemStatus`. `logs/scopes.txt` says `file postmortem.md  local DraftPostmortem`. The file does exist on disk after a run; the process just does not declare it to its caller. `resultsOf` (`compiler/chart.ts:1219`) reads `cells[].result` and `ends[].outputs` only, and nothing reports the difference.

**Tiers.**

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | Fits: judging and writing against rules |
| `DraftPostmortem` | normal | medium | Fits: writing from given facts |

**Context.** "Where this state sits" as given to `Diagnose`, visit 2 (`agent.Diagnose.2.json`):

> - Process Incident — Take an alert through acknowledgement, diagnosis, mitigation and postmortem until the incident is closed or escalated. Expected outcome: The incident is resolved with its service confirmed back, closed as a false alarm, or escalated to the engineering manager with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, diagnosing again when it is wrong. Expected outcome: diagnosis.md and severity hold the diagnosis, and decision what the engineer decided on it.
>   - variable `acknowledgedBy` = "on-call engineer" — Who acknowledged the page; nobody while no one did.

The context comes from the ancestors and the inputs. The prompt then repeats every input and output under "What to read" and "What to produce".

## Path checks

The checks catch faults. Three mutants of the chart, run against the paths concerned:

| Mutant | Caught by |
| --- | --- |
| Rediagnosis bound 3 instead of 2 | `rediagnoses-bound` (NOT ENDED) |
| Postmortem for SEV1 only | `confirmer-engineer-enough-postmortem-needed-postmortem-due` (route, visits) |
| Notes replaced, not added to | `engineer-confirm-not-back`, `commander-confirm-not-back` (vars) |

Weak spots:
- The `files` check on `diagnosis.md` holds the same three headings on every path, so it does not show that a rediagnosis replaced the text.
- `real-as-given` pins only its end, not its route or files.
- The generated "service not back" comment is "Please change the part named here.", which makes no sense for an outage (`compiler/artifacts.ts:581`).

## C9 in detail

- **`real-as-given`:** `Diagnose` 7 s, `DraftPostmortem` 8 s, $0.09 together, `claude-sonnet-5-6`. `diagnosis.md` has the three headings, SEV1 alone on its line, and separates evidence from inference. `postmortem.md` keeps to its three inputs and lists open questions.
- **Rediagnosis (evaluator's path):** the second diagnosis used the reason: "The pool size is not the change: per the engineer, it was already 5 before the deploy."
- **Side effect of the source's input list:** both postmortems ask whether the rollback restored checkout, though the commander had just confirmed it. `confirmation` stays inside `Mitigation`. The source names only the alert, the diagnosis and the notes, so this is faithful and costs no point.

## What the model could not express

- **Recorded departure:** a form for the one engineer who acknowledged. Later forms go to both roles and name the right one in the message, so the other engineer can still answer.
- **Not recorded:** nobody notifies the engineering manager. `Escalate` writes `escalation.md`, and the manager has no state. The source asks only that the incident be escalated.

## Findings

1. **engine, high.** The compiler ignores the model's `exports`, so `postmortem.md` is no output of the process, and no finding says so. *Fix:* in `formalize3/compiler/chart.ts`, let `resultsOf` include the exported cells, or have `compiler/completeness.ts` report an export that is neither a `result` cell nor in an end's `outputs`.
2. **engine, medium.** `postmortem.md` has no headings and no `check`, so one letter passes. `writer/GUIDE.md` already forbids this, but nothing enforces it. *Fix:* a `FIX` finding in `compiler/completeness.ts` for an agent-written file with neither.
3. **skill, medium.** `check.sh` waits 300 s for each path whose timer cannot fire, then prints `NOT ENDED` and exits 1 on a sound library. *Fix:* in `scripts/check.sh`, compare the armed timer with the time left, stop early, and print a verdict of its own such as `NEEDS SHORT TIMERS`.
4. **engine, low.** When every diagnosis fails its check, the manager's `escalation.md` shows the internal text "The Severity section of diagnosis.md must start with the severity you return…". The current compiler rewrites only reasons starting "Return event". *Fix:* use the plain wording for every `checkFailed` in `compiler/chart.ts`.
5. **engine, low.** After an on-call decline and a silent backup, the reason says "Neither the on-call engineer nor the backup engineer acknowledged in time", though the on-call engineer declined at once. *Fix:* in `writer/GUIDE.md`, ask for reasons that hold on every route into the step.
6. **engine, low.** `logs/findings.json` says a failed `Diagnose` ends the whole run failed, but the chart routes it to `Escalate` through the model's `stops`. RESULT.md says no finding is open. The current compiler no longer reports it, so no change is needed.

There are no `FRICTION:` lines to quote: the driver's LOG.md records none, and the writer's notes in it are empty.

## Top three changes to the compiler, schema or guide

1. `compiler/chart.ts`: carry `exports` into the root's outputs (C4, C5).
2. `compiler/completeness.ts`: report an agent-written file with no headings and no check (C5).
3. `compiler/chart.ts`: keep a distinct event where an agent stopped, instead of sending "gave no result" as `resolved` (C5). `postmortemStatus` already tells the caller which it was, so this is about the event's meaning only.
