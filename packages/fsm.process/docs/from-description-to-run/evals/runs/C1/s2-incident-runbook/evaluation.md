# Evaluation: s2-incident-runbook, run C1 (alternative C, roles)

Evaluator: a fresh context. Every check was rerun on copies under `/tmp/claude-0/s/123476035823/scratchpad/eval/C1/s2-incident-runbook/` (`a`, `b`: the work folder as it is; `c`: evaluator probe paths with the deadline cut to 2s; `d`: the real-agent run). The scripts were a frozen copy (`…/scripts`), run with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on a and b; `logs/check/validate.txt` holds only `valid: IncidentRunbook`; validate-strict in the run reports 0 errors and 0 warnings. |
| C2 | 1 | Rerun on a and b: `PASS checkFailed`, `PASS escalated`, `PASS resolved`, `FAIL smoke-IncidentRunbook-falseAlarm (route Decide:noneLeft: not found after Diagnose)`. That last run still ends `falseAlarm`, by `Decide -reasonMissing-> Decide -falseAlarm->`. What `expectations.md` asks for, and whether a path covers it: resolved for SEV3 (yes); resolved for SEV1 through the commander (no); resolved for SEV2 with a postmortem (no); false alarm (ends, but fails its own check); escalated (yes, by declines only); the rediagnose loop and its bound (no); the 15-minute expiry (no, and RESULT.md says only "no run waited out a deadline"). `logs/check/static.txt` prints counts only ("18 covering routes", "2817 cases") and no routes or cases, so the layers do not count as coverage. So 3 of 7 run to their end, one of them failing its check. Evaluator probes in copy c all PASS: `probe-sev1` (notBack, then confirmed, then the postmortem with Round 1 and Round 2), `probe-rediag` (two rediagnoses, noneLeft, a notBack loop, then SEV2 and the postmortem) and `probe-expiry` (deadline 2s: expired, expired, escalated). The library is right; the work folder does not show it. |
| C3 | 3 | MAPPING.md's rows cover every step: both pages with their deadlines, Escalate, Diagnose, the three choices, Mitigate, severity routing, ConfirmService, DraftPostmortem, and the three ends. Departures are listed and justified: either engineer role may answer Decide and Mitigate, and `rediagnose` stays in the form's list. Nothing is invented beyond the owner's answers (q2 notBack loops, q3 declines, q4 re-asks) and the engine's ends `failed` and `checkFailed`. |
| C4 | 3 | People are `asks`. Timers are `deadline: "15m"` on the page forms (`process.fsm.json` PageOnCall and PageBackup). Severity routing is a CEL table (`CheckSeverity`: sev1, notBack, sev2, resolved). Both agent states have a prompt, a data stand-in (`scripted/standins.json`) and `tools: [read_data, Read, Write]`. `severity` is an output with an enum schema. The rediagnose bound is `rediagnoses` checked against `constants.maxRediagnoses` (2), with `noneLeft`. The chart is flat, with no composite: no phase shares cells, which is acceptable here. Tiers: the root sets `agent: {tier: normal, effort: medium}`, and Diagnose and DraftPostmortem inherit it (job files: `outcome.call.tier normal`, `effort medium`). Diagnosing and drafting are judging and writing against rules, so normal and medium fit; neither has `agent.model`. Weakness (see findings): the stand-in rows pick a branch by `when.path`, the test's name, not by the inputs. |
| C5 | 2 | Outcomes are checkable, and each event names one fact. The root outcome is mapped to its states under MAPPING.md's Goals. But the descriptions of Decide ("The engineer who acknowledged reads…"), Mitigate and ConfirmService are not imperatives. Escalate's event says "The handler wrote escalation.md", where it is a `write` step. |
| C6 | 3 | No triggers or handlers: tables only. Each `set` runs on one event, so a replay sets the same values (`rediagnoses: int(vars.rediagnoses) + 1` belongs to one transition). The only loop with no person in it, `revise`, is bounded by `rounds.max: 3` with `onExhausted: checkFailed`. Only the stand-in player is imported (`scripted/index.ts`). |
| C7 | 3 | Copies a and b took the same route on every path (the `route:` lines are identical), and the final files are identical by md5: `diagnosis.md` 28527cf6, 178a30fd and bc2b165e, `escalation.md` d43e18e6. There are no children (0 and 0). |
| C8 | 2 | From `logs/metrics.json`: wall 541 s, expert wait 19 s, machine 522 s; 7 calls; `reworkCalls: 0` (no Check→Design or Review→Design or Analyse send-back). RESULT.md: "The Designer ran the check script five times (four while designing, one after the review's fix)". Each check-c.sh run runs validate, so that is 5 validate attempts: at most 6 gives 2. No dead end. |
| C9 | pass | `CHECK_LIMIT=900 check.sh d claude real-rediag`: an evaluator path with acknowledge, a rediagnose with a reason, mitigate, and serviceBack true. Output: `PASS real-rediag (resolved)`, with agents `Diagnose.1`, `Diagnose.2` and `DraftPostmortem.1`, all claude. Route: `PageOnCall -acknowledged-> Diagnose -diagnosed-> Decide -rediagnose-> Diagnose -diagnosed-> Decide -mitigate-> Mitigate -recorded-> CheckSeverity -sev1-> ConfirmService -confirmed-> DraftPostmortem -resolved->`. The second `diagnosis.md` takes up the engineer's reason ("A release is therefore ruled out") and has one `Severity: SEV1` line. `postmortem.md` has Alert, Diagnosis and Mitigation with `### Round 1` and its notes, and marks its assumptions. The session itself has no `real-*` path. |

Total C1 to C8: **20 / 24**.

## Expectations

- Timers: the deadline is on the asks (`deadline: "15m"`), from on-call to backup to `Escalate`, ending `escalated`. No session path tests the expiry; an evaluator copy with 2s proves the routes.
- Agent states: Diagnose writes `diagnosis.md` and returns `severity`, and DraftPostmortem writes `postmortem.md`. Each has a prompt, a stand-in and `Write`. Met.
- Three-option choice and the rediagnose loop: bounded at 2 (`noneLeft`), and the exit is recorded in RESULT.md as q1 ("the engineer must choose mitigate or false alarm"). Met in the chart, but no session path runs it.
- Severity routing: SEV1 goes to ConfirmService, SEV2 and SEV3 to the engineer's `serviceBack`; the postmortem runs only for SEV1 and SEV2 (`CheckSeverity` sev2 → DraftPostmortem, resolved for SEV3). Correct, but only the SEV3 route is run by the session.
- Ends: resolved (several routes in the chart, one run), falseAlarm, escalated.

## Owner answers honoured

- q1: honoured. `noneLeft` fires once `rediagnoses >= 2`, and the message says no rediagnosis is left (probe-rediag: the third rediagnose took `Decide:noneLeft`).
- q2: honoured. `notBack` from CheckSeverity and from ConfirmService goes back to Mitigate with no bound, and the notes are appended per `### Round n` (probe-sev1's postmortem has both rounds). "The same engineer" is only named in the message, a documented departure.
- q3: honoured. `declined` on PageOnCall goes to PageBackup, and on PageBackup to Escalate (smoke-escalated).
- q4: honoured. Decide, Mitigate and ConfirmService have no deadline, and `declined` loops back to the same state.

No answer is overridden.

## Path checks

The paths check `route` only, with no `files` and no `vars`. paths-needed: "9 crossings, 0 covered, 9 no path checks; keep 1 of 4 paths". No AMBIGUOUS lines were printed, since not every path passed. The resolved path pins SEV3 only through a stand-in row keyed on its own name. A change to `severity` routing for SEV1 or SEV2 would pass the session's check unnoticed.

## Where this state sits (agent.Diagnose.2, probe-rediag)

> ## Where this state sits
>
> - Process IncidentRunbook — Take one alert from the page to its end: resolved, false alarm or escalated. Expected outcome: When resolved, the service is confirmed back, mitigationNotes holds every round, and for SEV1 and SEV2 postmortem.md is drafted; …
>
> ## How the previous visit ended
>
> The engineer asked for a rediagnosis: not a release

The context comes from the root's description and outcome and the state's declared inputs (`alert`, `rediagnosisReason`, `diagnosis.md`), not from hand-written text.

## Findings

See `evaluation.json`. In short:

1. **(high, alternative C)** One smoke path per end leaves the SEV1 commander route, the SEV2 postmortem route and the rediagnose and notBack loops unrun, and `static.txt` shows no routes as evidence. Change `alternatives/C-roles/tools/static.mjs` to generate one path per covering route or loop, and to print the routes.
2. **(high, alternative C)** The route walker ignores variable-guarded rules, so the falseAlarm smoke route (`Decide:noneLeft` on the first visit) is infeasible and fails in every rerun. Make `static.mjs` track the `set` variables along a route and drop infeasible routes.
3. **(medium, alternative C)** The Report stage edited the library after the review ("The Reviewer has not seen this change"), and the stand-ins branch on the path name. Stop edits in `prompts/Report.md`, or send any edit back through Check and Review; and in `prompts/Design.md`, key stand-in rows on inputs.
4. **(low)** The expiry is never run; generate a shortened-deadline smoke path for each `expired` pair.
5. **(low)** Non-imperative leaf descriptions are not flagged by any lint.

There are no `FRICTION:` lines to quote: this run has no LOG.md, only the engine record.
