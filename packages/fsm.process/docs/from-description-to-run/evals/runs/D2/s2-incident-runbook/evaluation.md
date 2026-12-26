# Evaluation: s2-incident-runbook, run D2 (alternative D, the compiler)

**Total 21 / 24. C9: fail.** The compiled chart is correct on every route I tried. The generated test set is not: it never reaches a SEV1 or SEV2 resolution, `Postmortem`, the commander's confirmation, the backup's acknowledgement or a timer. The shipped real-agent path cannot end when the agent says SEV1, which it did both times.

Everything below was rerun on fresh copies with a frozen copy of the skill's scripts. This was not a skill session, so there are no `FRICTION:` lines to quote; the evidence is from the driver's logs, the compiler and my reruns.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`, no warnings. The session's `logs/validate-strict.txt`: `valid: Incident`. |
| C2 | 1 | All 9 shipped paths pass, but they cover 4 of the 8 expected routes (table below). |
| C3 | 3 | Every stage, decision, person, wait, bound and end of the source is in the chart. The two open points were asked (`serviceNotBack`, `rediagnosesSpent`) and the declines are recorded as assumptions. Nothing is invented. |
| C4 | 3 | Forms for people, `after: 15m` timers, CEL decisions, two agent states with prompt, stand-in, `Write` and fitting tiers. Details below. |
| C5 | 2 | Mostly good; four small faults, listed below. |
| C6 | 3 | CEL tables only, ordered and deterministic (`cases: ok`, 2421 cases). The rediagnose loop is bounded at 2 and agent rounds at 3; the not-back loop has a person in it. The only code is the stand-in player. |
| C7 | 3 | Copies `a` and `b`: the same 9 results, and all 9 traces are identical once run ids and times are removed. No children. |
| C8 | 3 | `logs/d/ops.log`: 1 `compile --check`, 2 `check.sh` runs, no dead end. Machine time 115 s (128 s wall less 13 s for the expert), $1.23. |
| C9 | fail | `real-engineer-confirm-service-not-back` did not end, in 2 runs of 2. |

## C2: expected routes

| Expected | Shipped path | My probe |
| --- | --- | --- |
| false alarm | `false-alarm` PASS | |
| rediagnose twice, then the exit | `rediagnoses-bound` PASS | |
| escalated | `escalated` PASS, by two declines and not by the clock | |
| resolved, SEV3, no postmortem | `engineer-confirm-service-not-back` PASS | |
| resolved, SEV1, commander, postmortem | **none** | PASS |
| resolved, SEV2, engineer, postmortem | **none** | PASS |
| on-call silent, backup acknowledges | **none** | PASS, timer cut to 5 s |
| both silent, escalated by the clock | **none** | PASS, timer cut to 5 s |

The probes ran on a separate copy with my own path files, one added SEV2 stand-in row and `15m` replaced by `5s`. They also passed for "service not back" by the commander, one rediagnosis, and a rediagnosis with no reason (asked again). They show the chart works; they earn no C2 credit, because the run did not ship them.

**The timer gap is not explained.** `RESULT.md` shows `PageOnCall:onCallSilent` only inside the checker's `unproved` line. It never says that the timeouts were not run, or why. The expectations ask to penalise this.

**`RESULT.md` overstates its paths.** Its "Generated paths" table lists 14, while 9 exist; the 5 dropped ones appear only in notes under the table.

### Why five paths were dropped

`RESULT.md` gives one reason for all five: "Confirmer sends engineerEnough, not commanderNeeded". There are two causes.

1. **Contradictory routes (4 paths):** `resolved`, `page-backup-acknowledged`, `commander-confirm-service-not-back`, `diagnose-revised`. `logs/compile.json` shows each takes `Confirmer:commanderNeeded` (SEV1) and then `PostmortemNeed:resolved` (SEV3). The route search treats two decisions on the same variable as independent, picks the cheapest route, and has no fallback when it is impossible.
2. **Overwritten example (1 path):** `postmortem-revised` is a possible route. `Confirmer`'s example sets SEV1, then `PostmortemNeed`'s example sets SEV2 in the same stand-in row (`witness()`, `artifacts.ts:149`), so `Confirmer` goes the other way on replay.

I tested this by changing `PostmortemNeed`'s example to SEV1 in a model copy and recompiling: `postmortem-revised` was kept and the other four were still dropped.

The compiler's console output does not print the drops, and no writer transcript mentions them. The writer saw `check: ok`, listed the unproved routes in its closing message, and stopped, as the guide told it to.

### Path checks

- No `AMBIGUOUS` line. Every path pins its route, and the looping ones pin visits.
- `rediagnoses-bound` plays the same diagnosis three times, so it shows the count but not that the reason changes the diagnosis.
- `engineer-confirm-service-not-back` gives the same notes and reason each round ("Reason 1"), so it cannot show that a later round's values replace the earlier ones.

## C4: hierarchy, context, tiers

- **Composite:** `Diagnosis` (`Diagnose`, `Decide`) is a real phase around the rediagnose loop. It has a description, an outcome, its own `rediagnoseReason` cell, and declares `diagnosis.md` and `severity`, which `Diagnose` writes.
- **Still flat:** paging (`PageOnCall`, `PageBackup`, sharing `acknowledgedBy`) and the mitigate/confirm loop (sharing `mitigationNotes` and `notBackReason`). A missed grouping, not a fault.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Diagnosis/Diagnose` | normal | medium | yes: judgement against a fixed shape |
| `Postmortem` | normal | medium | yes: writing from given facts |

No vendor `agent.model`. "Where this state sits", from the prompt of `Diagnose` in the scripted path `engineer-confirm-service-not-back`:

> - Process Incident — Take an alert from the page through diagnosis and mitigation to a closed or escalated incident. Expected outcome: The incident is resolved (with postmortem.md for SEV1 and SEV2), closed as a false alarm, or escalated to the engineering manager.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, trying again at most twice. Expected outcome: diagnosis.md and severity hold the diagnosis the engineer decided on.
>   - variable `acknowledgedBy` = "on-call engineer" — Which engineer acknowledged the page: the on-call engineer or the backup engineer.

The context comes from the ancestors. The prompt's "What to read" then repeats the engine's "Inputs" section.

**Two loose output checks:**
- `Diagnose` accepts the severity anywhere in `diagnosis.md` (`files["diagnosis.md"].contains(outputs.severity)`), although its own message says "under Severity".
- `Postmortem` accepts any non-empty file.

## C5: the four faults

- `MAPPING.md` has no row for the backup's 15-minute silence. The compiler renames `backupSilent` and `backupDeclined` to `escalated`, and only the decline is listed (line 30). The clock's Cast row (line 90) omits `PageBackup` too. The chart itself is right.
- `Decide`'s outcome is "The choice is mitigate, false alarm or rediagnose", but no variable holds the choice.
- The Goals section covers only the root, not `Diagnosis`.
- The agent is told `diagnosed` means "The assistant's diagnosis passed the check", which is the run's verdict and not something the agent can claim.

## C9: real agent

- **Shipped path, 2 runs:** `NOT ENDED … Incident/CommanderConfirm`. Both times the agent diagnosed SEV1, and the path answers only `engineerConfirm`. `inspect --history` ends with `commanderNeeded`, then the open request `commanderConfirm`. `Postmortem` never ran.
- **Is the process at fault?** No. My variant (one rediagnosis with a reason, mitigate, commander confirms) **passed**, ending `resolved` with 2 `Diagnose` calls and 1 `Postmortem` call.
- **The files:** good. The second `diagnosis.md` took in the engineer's reason and marked it as reported, not verified. `postmortem.md` covers what happened, the cause and what was done, and lists what is not established.

## What the model could not express

- **A form for one particular person.** The source says "the engineer who acknowledged"; the model can only address the role `engineer`, with `acknowledgedBy` in the message. Recorded as a departure.
- **A short timer for testing.** A `deadline` has one duration, and the generator skips any above 5 s, so a 15-minute wait can never get a path. Not recorded.
- **An answer that depends on what the agent decided.** A real-agent path is a fixed list of answers, so it cannot serve both severities. Not recorded.
- Nothing the source asks for is missing from the library itself.

## Findings

The top three changes, in order:

1. **high, `compiler/routes.ts` and `compiler/artifacts.ts`: decisions on the same variable must agree.** Carry the chosen example's values along the route; at a later decision whose cells were not rewritten, allow only the branch the engine's table gives (`decider` in `simulate.ts`), trying each example. In `witness()`, keep the current value when it already satisfies the branch. If a route is still dropped, try the next cheapest. This restores the five dropped paths.
2. **high, `compiler/compile.ts:100-103`: make the real path survive the agent's own judgement.** It copies the answers of the first success path that was kept, here a SEV3 route. Add an answer for every form reachable through a decision on an agent-written value, and prefer a route through every agent state.
3. **high, `compiler/routes.ts:78-81`: test long deadlines.** Expiry is allowed only up to 5000 ms. Generate the expiry routes and run them on a test copy with shortened timers; until then, name each untested timeout in `RESULT.md`.

Others:

4. **medium, `compiler/compile.ts` and the D `check.sh`:** print dropped paths, list only existing paths in `RESULT.md`, and fail the check when a source-named end's route or an agent state's success is unproved. `writer/GUIDE.md` should tell the writer to act on `unproved`.
5. **medium, `compiler/docs.ts`:** build the MAPPING and Cast rows from the original events, so two rules renamed to the same end both appear.
6. **low, `writer/GUIDE.md`:** ask for a check of the value under its heading, and for `headings` on every file an agent drafts.
7. **low, skill, `scripts/check.sh`:** the C9 run printed "waits on nothing: Incident/CommanderConfirm" while `inspect` showed `open: root/CommanderConfirm/commanderConfirm`. Say which form is open and that the path has no answer for it.
