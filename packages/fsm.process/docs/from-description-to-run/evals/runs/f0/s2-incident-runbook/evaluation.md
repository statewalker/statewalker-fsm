# Evaluation: s2-incident-runbook, f0 (Formalize3)

**Total 21 / 24. C9 pass.** Every check was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes` prints `valid: Incident` and no warning; the build succeeds. |
| C2 | 3 | All expected ends and loops are covered: resolved (engineer, commander), false alarm, escalated, on-call timeout, backup timeout, rediagnose and its bound. 18 of the 20 generated paths pass in a plain `check.sh`. The two deadline paths are `NOT ENDED` there because their timers are the real 15 minutes; in copies made by `formalize3/compiler/short.ts` (timers of 1.5 s) both pass: `PASS page-backup-backup-timed-out (escalated)`, `PASS page-on-call-page-timed-out (falseAlarm)`. |
| C3 | 2 | Every stage, decision, wait and end is in the chart, and the choices the source leaves open are the owner's answers or recorded assumptions. One point off: "the engineer who acknowledged" is a third role, `engineer`, in `Decide`, `DecideLast`, `Mitigate` and `EngineerConfirm`. Only the message text names who acknowledged (`For the ${vars.acknowledgedBy}`). It is recorded as a departure. |
| C4 | 3 | People are `asks`; deadlines are `after: {"15m": ...}`; severity routing is CEL tables; agents have prompts, stand-ins and `Write`. See "Hierarchy" and "Agent states". |
| C5 | 2 | Descriptions are imperative and most outcomes checkable. The two decisions' outcomes cannot fail: `process.fsm.json:923` "The severity is known to be SEV1 or below it.", `:1134` "The severity is known to be SEV3, or SEV1 or SEV2." |
| C6 | 2 | No hand-written triggers; the rediagnose loop is bounded (`rediagnoses >= 2`); agent rounds are bounded at 3; the mitigation loop always has a person. The one import set is the stand-in player's. One point off: the `diagnosed` rule (`process.fsm.json:572`) accepts two wrong answers (probes below). |
| C7 | 3 | Two fresh copies: the traces of the 18 paths are the same after removing ids and times (steps, visits, files, variables; no children). The two deadline paths, also run twice, are the same too. |
| C8 | 3 | `LOG.md`: 3 `Compile` (validate attempts), 2 `Check`, 1 `Fix`, no dead end. 237 s of machine time without the expert's wait, $1.029, 3 agent calls, 1 question round. |
| C9 | pass | `check.sh <copy> claude real-resolved`: `PASS real-resolved (resolved)`. I added a path with one rediagnosis: `PASS real-rediagnose (resolved)`. |

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines, backup, escalation | met |
| Diagnose and Postmortem as agents, with prompt, stand-in, `Write` | met |
| Three options; rediagnose at most twice; the exit recorded | met: `rediagnosesSpent` goes to `DecideLast` (mitigate or false alarm), in RESULT.md "Questions and answers" |
| SEV1 to the commander, SEV2/3 to the engineer; postmortem for SEV1/SEV2 only | met; no generated path ends with SEV2 (rule cases cover it, and my probe `p-pm-check` ran it) |
| Ends resolved, false alarm, escalated | met, plus the engine's `failed` and `checkFailed` from `Diagnose` |
| Timeout paths tested | met, with shortened timers, and said so in RESULT.md |

## Hierarchy (C4)

`Diagnosis` is a real phase: a description, an outcome, and declared outputs its leaf writes (`diagnosis.md`, `severity`). It is the only composite. The model also had `Mitigation` (Mitigate, Confirmer, CommanderConfirm, EngineerConfirm), a stage of the source and a loop; the compiler dissolved it ("it shares 1 cell(s) inside while 4 cross it"), following the validator's D5 rule. Ten leaves therefore sit at the root. No agent is in that phase, so no agent lost context.

From the C9 run, `agent.Diagnose.2.json`:

> ## Where this state sits
>
> - Process Incident — Take a monitoring alert through paging, diagnosis, decision, mitigation and postmortem. Expected outcome: The incident is resolved (diagnosis.md and the mitigation notes exist, and for SEV1 and SEV2 postmortem.md or a hand-over to write it by hand), closed as a false alarm, or escalated to the engineering manager with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on it, diagnosing again at most twice. Expected outcome: diagnosis.md and severity hold the diagnosis the engineer decided on.
>   - variable `acknowledgedBy` = "on-call engineer" — Which engineer acknowledged the page.

The context comes from the ancestors, not from hand-written text.

## Agent states

| state | tier | effort | verdict |
| --- | --- | --- | --- |
| `Incident/Diagnosis/Diagnose` | normal | medium | fits: judging from an alert |
| `Incident/Postmortem` | normal | medium | fits: writing from three inputs |

No vendor's `agent.model` is set.

## Real agent (C9)

Both runs chose SEV1 and went through the commander and the postmortem. `diagnosis.md` has the three sections, marks its cause as probable and separates what the alert states from what is inferred. In the rediagnose run the second diagnosis was rewritten around the engineer's reason (client pool lowered from 50 to 5) and marked it as reported by the engineer. Both `postmortem.md` files use only the alert, the diagnosis and the notes, and list what is unknown.

## The path checks

`check.sh` prints no `AMBIGUOUS` line. Each path pins its own route. Without `route` and `visits`, 6 of the 18 non-deadline paths would also pass on another path with the same end (`false-alarm`, `diagnose-revised`, `escalated`, `failed`, `postmortem-revised`, `resolved`), so there the `forms`, `files` and `vars` checks add little. The `diagnosis.md` check is the same three headings on every path; the rediagnose paths play the same diagnosis each time, so no path shows that a rediagnosis changes anything.

## Probes (scratch copy, my own stand-in rows)

- `p-stale`: after `rediagnose`, the agent writes no file and returns the old severity. Accepted as `diagnosed`; the engineer is shown the same diagnosis and one of the two retries is spent.
- `p-sev`: `diagnosis.md` says "SEV1 (not SEV3)" and the agent returns `SEV3`. Accepted; the run went `Confirmer:engineerEnough` and ended resolved with no commander and no postmortem.
- `p-pm-failed`, `p-pm-check`: `Postmortem` failing, or failing its check three times, goes to `HandOver`, which writes a correct `postmortem-handover.md`. The route works, but no generated path takes it.

## What the model could not express

Recorded departures: a form for the very person who acknowledged (roles only); an end's output that depends on the route (`postmortem.md` on `resolved`); a channel to the engineering manager (the source names none, so `escalation.md` is written); no fake for monitoring (rightly: no step calls it). Not recorded: that a second visit must change its evidence. The compiler found this (`stale-evidence` in `logs/findings.json`), but the model has no field for it and RESULT.md does not mention it. Nothing else the source asks is missing.

## Findings

1. **high, compiler: a rediagnosis that changes nothing passes.** `findings.ts:45` puts `stale-evidence` in `NOT_FIXABLE`, so it becomes a note, and `compile.ts:427` leaves notes out of RESULT.md. Fix: compile a freshness condition into the outcome of a step entered again by a loop (the file differs from the one the previous visit left); until then list the finding in RESULT.md.
2. **high, compiler and guide: the severity check is a substring test.** `files["diagnosis.md"].contains(outputs.severity)` holds wherever the text appears, and the value routes past the commander. Fix: a check that compares the value with the content of the `## Severity` section, and a line in the guide against `contains` for a value that routes the process.
3. **medium, compiler: the owner's answer on a failed postmortem has no path.** `coveringRoutes` in `routes.ts` covers `failed` and `checkFailed` only as ends of the process, so `Postmortem -> HandOver` is never run. Fix: also cover them where `next` routes them to a step.
4. **medium, schema and compiler: the engineer who acknowledged.** `chart.ts:386` always addresses `{ roles: [s.role] }`. Fix: let a form step name several roles (`on-call engineer`, `backup engineer`), or a role chosen by a cell, instead of a third role.
5. **low, compiler: false text about monitoring.** `docs.ts:125` writes "reached by the agents' commands; fake in fixtures/" and `compile.ts:477` "the agents' outputs record what would be sent", though no step uses it and no fixture exists. Fix: say "starts the run" for such a system.
6. **low, guide: outcomes of decisions that cannot fail** (C5). Fix: ask for the fact that the choice establishes.
7. **low, scenario: plain `check.sh` cannot pass the deadline paths** and spends its full limit on each. Fix: the evaluator's prompt should name `short.ts <work> <copy> deadlines`.

No `FRICTION:` lines exist to quote: no session followed the skill.

## Top three changes

1. `formalize3/compiler/findings.ts` (with `chart.ts` and `model.schema.json`): make stale evidence checkable, and report it.
2. `formalize3/writer/GUIDE.md` (with `compiler/chart.ts`): compare a routing value with its section, not with the whole file.
3. `formalize3/model.schema.json` (with `compiler/chart.ts`): several or cell-chosen roles for one form.

Changes 1 and 2 would raise C6, change 3 C3. Covering agent failures in `compiler/routes.ts` would close the largest test gap without changing a score.

## Notes on this evaluation

The evaluation folder already held copies from an earlier evaluator, so my first copies nested inside them; I discarded that attempt and used a new folder. The fresh copies ran with `CHECK_LIMIT=60`, the compiler's own limit; one full run at the default 300 s gave the same results.
