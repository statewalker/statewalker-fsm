# Evaluation: s2-incident-runbook, f6 (Formalize3)

Total **21 / 24**. C9: **pass**. Everything was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: Incident`, no warnings; `cli build` succeeds. |
| C2 | 2 | All 30 scripted paths pass: 27 as they are, 3 only with shortened timers (see below). The limit of two rediagnoses is tested only with `maxRediagnoses: 0` (`paths/rediagnosis-left-rediagnoses-spent.json`), so no path spends the source's limit. |
| C3 | 3 | Every stage, person, choice, wait, severity route and end of the source is in the chart. Additions (the engineer writes what the assistant could not; "not back" returns to Mitigate; declines escalate) come from the expert's answers or are recorded as assumptions. |
| C4 | 2 | Right primitives, except that the form of "the engineer who acknowledged" is open to both engineers. The engine can address one actor. |
| C5 | 2 | The model's own descriptions and outcomes are good. The six states the compiler adds have outcomes nobody can check. |
| C6 | 3 | Event tables only, no trigger code and no foreign import; the rediagnose loop is counted, agent calls are limited to 3, and every other loop has a person in it. |
| C7 | 3 | Two fresh copies: 30 of 30 paths have the same status, route, visits, variables, forms and data files. The 3 deadline paths also match across two shortened copies. No children. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 2 agent calls, 1 question round, 241 s of machine time without the expert's wait, $1.074, no dead end. |
| C9 | pass | `check.sh <copy> claude real-as-given`: `PASS real-as-given (resolved)`, one call for each agent state. |

## Expectations

| expectation | result |
| --- | --- |
| 15-minute deadlines, on-call, backup, escalated | Met: `after: {"15m": "deadlinePassed"}` on `PageOnCall` and `PageBackup`. |
| Agent states, prompts, stand-ins, `Write` | Met: `Diagnose` (`diagnosis.md`, `severity`) and `Postmortem` (`postmortem.md`), tools `read_data`, `Read`, `Write`. |
| Three options; rediagnose with the reason, at most twice; the exit recorded | Met: `RediagnosisLeft` sends the third round to `DecideFinal` (mitigate or false alarm). Recorded in RESULT.md. |
| Severity routing | Met: `Confirmer` (SEV1 to the commander), `PostmortemNeed` (SEV1 and SEV2). |
| Ends resolved, false alarm, escalated | Met. |
| Timeout paths | Met: tested in a copy with shortened timers, and RESULT.md explains how. |

## The rerun

- As it is, `check.sh` exits 1 on both copies: 27 PASS and 3 `NOT ENDED` (`page-backup-deadline-passed`, `page-on-call-late-on-call-silent`, `page-on-call-page-backup-both-late`), each waiting on a real 15-minute deadline. RESULT.md says so.
- In two copies made with `compiler/short.ts <work> <copy> deadlines`, those three pass.
- My own path, with the default limit of 2: rediagnose, rediagnose, then `RediagnosisLeft -rediagnosesSpent-> DecideFinal`, `Diagnose` 3 visits, ended `resolved`. So the behaviour is right; only the generated test is missing.

## C4 details

**Hierarchy.** `Page`, `Diagnosis`, `Mitigation` and `Review` are the source's stages. Each has a description, an outcome and outputs that its leaves write.

| agent state | tier | effort | verdict |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | fits: judging and writing from an alert |
| `Postmortem` | normal | medium | fits: writing from three given inputs |

**Context from the ancestors** (`agent.Postmortem.1.json`, the C9 run):

> ## Where this state sits
> - Process Incident — Take a monitoring alert through paging, diagnosis, decision and mitigation to its postmortem. Expected outcome: The incident is resolved with its mitigation confirmed (and postmortem.md drafted for SEV1 and SEV2), closed as a false alarm, or escalated with escalationReason saying why.
> - Inside Incident › Review — Draft the postmortem, by the engineer when the assistant cannot. Expected outcome: postmortem.md holds the postmortem.
>   - variable `acknowledgedBy` = "on-call engineer" — Who acknowledged the page; …
>   - variable `assistantFailure` = null — What stopped the assistant, shown to the engineer who writes the document instead.

The context is enough. One line of the prompt is wrong: both agents are told to return `assistantFailure`, which only the failure routes set.

**The person who acknowledged.** `Decide`, `DecideFinal`, `Mitigate`, `EngineerConfirm`, `EngineerDiagnose` and `EngineerPostmortem` have `roles: ["on-call engineer", "backup engineer"]`. An on-call engineer who stayed silent can therefore decide in place of the backup who acknowledged. The departure is honest about the model, but the engine has `ctx.form(id, { to })` for an earlier form's `answeredBy` (`packages/fsm.process/README.md`, `ctx.form`).

## C5 details

`PageOnCallLate`, `PageBackupLate`, `DiagnoseCheckFailed`, `DiagnoseFailed`, `PostmortemCheckFailed` and `PostmortemFailed` have outcomes such as "What holds when nobody answered PageOnCall is recorded.", which name no cell and no value.

## C9 details

`diagnosis.md` has the three headings and starts its Severity section with `SEV1`, the value returned. It lists what the alert does not show. `postmortem.md` uses only the alert, the diagnosis and the notes, and lists what they do not establish. Both meet their outcomes.

## The path checks

- 30 of 31 paths pin a full route, forms and variables; no two share a route and visits. `real-as-given` pins only its end, which suits a real agent.
- The rerun printed no `AMBIGUOUS` line, but `check.sh` prints them only when every path ran, and three did not end. The comparison of routes above is mine.
- The `files` checks on `diagnosis.md` name only its headings, so they are the same on every path. The severity in `vars` and the forms does the distinguishing.
- 9 of 56 state and event pairs are in no trace of the unshortened run; the shortened run takes the 4 deadline ones. The other 5 are re-asks.

## What the model could not express

- A form for the one person who answered an earlier form (recorded as a departure).
- A loop bound that also removes the choice from the form. The writer replaced `loops` with a hand-made counter and decision, and so lost the generated bound path.
- An end's output that only some routes write: `postmortem.md` is missing from the outputs of `resolved`, though it is an output of the process.
- The library lacks no stage or end that the source asks for.

## Findings

1. **skill, high.** Forms cannot be addressed to the engineer who acknowledged. Fix: `formalize3/model.schema.json` (a form field such as `to: "<form step>"`), `compiler/chart.ts` (`formAsk`: open the form with `to` set to that form's `answeredBy`), and `writer/GUIDE.md`, which now tells the writer to record this as a departure.
2. **skill, medium.** The limit of two is never spent in a test. LOG.md: "The check could not generate a path that goes through two real rediagnoses, so no generated path tests the limit at 2 from start to finish." RESULT.md does not mention it. Fix: `compiler/routes.ts` (follow a counter cell compared with a parameter, as `loops` counts are followed), or let `loops` in `model.schema.json` route a spent bound to a form without the choice.
3. **skill, medium.** The compiler's added states have uncheckable outcomes. Fix: `compiler/model.ts`, `settleDeadlines` and the matching code for `failures`: build the outcome from `set`, for example "acknowledgedBy holds nobody."
4. **skill, low.** Agents are asked to return a cell only the failure routes set. Fix: `compiler/artifacts.ts` ("What to produce") and the agent's outputs in `compiler/chart.ts`: leave out a written cell that no outcome requires, checks or sets and that `failures` sets.
5. **skill, low.** `EngineerDiagnose` shows the failure twice: once in `assistantFailure`, once as `state.reason` (`logs/check/diagnose-failed.txt`). Fix: `compiler/chart.ts`, `toldWhy`: treat `state.reason` as shown when the message shows a cell set from it.
6. **skill, low.** A SEV1 or SEV2 whose service is back ends `escalated` when the engineer declines to write the postmortem. The expert's answer covered the decision, the mitigation and the confirmation, not this step. Fix: `writer/GUIDE.md`: do not extend an answer to a step it does not name; ask, or record an assumption.

There is no `FRICTION:` line to quote: this run has no session log of the skill's kind.
