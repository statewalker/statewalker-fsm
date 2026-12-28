# Evaluation: s2-incident-runbook, e1a (Formalize3)

**Total 22 / 24. C9: pass.** All checks were rerun on fresh copies with a frozen copy of the skill's scripts.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Incident`, no warnings; `validate: ok; build: ok` on both copies. The delivered logs/validate-strict.txt is clean too. |
| C2 | 3 | Every end and loop in expectations.md has a path. As delivered 26 of 29 pass; the other 3 are the timeout paths, which wait on the real 15-minute clock. In copies made by short.ts with 1.5 s timers those 3 pass, twice. The shortening is stated in RESULT.md, which expectations.md credits. |
| C3 | 3 | All five stages, the three choices, both 15-minute deadlines, the severity routing and the three ends are in the chart. Rediagnosis stops at 2 (rediagnosesSpent, then DecideFinal offers mitigate or false alarm), recorded in RESULT.md. The additions (WriteDiagnosis, WritePostmortem, escalation after a decline) come from the expert's answers and are marked assumed. Weak spot: declining the postmortem ends `escalated` although the service is confirmed back. |
| C4 | 2 | Right primitives throughout: asks for people, `after: 15m`, data decisions as tables, agents with read_data, Read and Write. One gap costs the point: postmortem.md does not flow up to the root's outputs. |
| C5 | 2 | Descriptions are imperatives and most outcomes can be checked. Faults: `resolved` is the event for a drafted postmortem; the page steps' outcome is false on a deadline; people are shown the agent's check text. |
| C6 | 3 | No hand-written triggers: CEL tables whose reads the engine watches, one event at a time. Diagnose and DraftPostmortem stop after 3 calls, and the engine resets that counter when an event is accepted; rediagnoses stops at 2; the notBack loops have a person in them. The layers report routes: ok and cases: ok (5106 cases). |
| C7 | 3 | The two copies gave the same verdicts, instance counts and .md file hashes for all 29 paths. The normalised traces are equal for the 26 that end, and for the 3 timeout paths in the shortened copies. |
| C8 | 3 | logs/metrics.json: 2 Compile, 1 Check, 2 agent calls, 1 question round, 180 s of machine time without the expert's wait, $0.875; no dead end. |
| C9 | pass | `check.sh <copy> claude real-as-given`: `PASS real-as-given (resolved)`; Diagnose and DraftPostmortem each accepted on the first call (claude-sonnet-5-6, normal, medium). |

## Expectations

| Expectation | Met | Where |
| --- | --- | --- |
| 15-minute deadlines, then backup, then escalated | yes | `after: {"15m": "deadlinePassed"}` on PageOnCall and PageBackup |
| Diagnose and Postmortem agents, prompt, stand-in, `Write` | yes | `prompts/`, `scripted/`, tools `read_data, Read, Write` |
| Three choices; rediagnose with a reason, at most twice, exit recorded | yes | Decide, DecideFinal; paths rediagnoses-bound and rediagnoses-twice; RESULT.md, Questions and answers |
| SEV1 to the commander, SEV2 and SEV3 to the engineer; postmortem for SEV1 and SEV2 only | yes | WhoConfirms, PostmortemNeeded; paths as-given (SEV1), who-confirms-… (SEV2), resolved (SEV3) |
| Ends resolved (several routes), false alarm, escalated | yes | 29 paths over the three ends |
| Timeout paths tested or explained | yes | short-timer copies, explained in RESULT.md, reproduced here |

## Hierarchy and agent context (C4)

Diagnosis, Mitigation and Postmortem are real stages, each with a description, an outcome and declared outputs. The one break is postmortem.md, which stops at the Postmortem composite.

| Agent state | Tier | Effort | Set | Fit |
| --- | --- | --- | --- | --- |
| Diagnosis/Diagnose | normal | medium | its own | fits: judging an alert |
| Postmortem/DraftPostmortem | normal | medium | its own | fits: writing from three sources |

"Where this state sits", from the C9 run's `agent.Diagnose.1.json`:

> - Process Incident — Take a monitoring alert from the page to a resolved, dismissed or escalated incident. Expected outcome: The incident is resolved with the service confirmed back, closed as a false alarm, or handed to the engineering manager in escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, diagnosing again at most twice. Expected outcome: diagnosis.md and severity hold the diagnosis, and decision what the engineer chose on it.
>   - variable `acknowledgedBy` = "on-call engineer" — Who acknowledged the page; nobody when no one did.
>   - variable `assistantStopped` = null — Why the assistant gave no document, as the engine says.

The context comes from the ancestors, not from hand-written text. `assistantStopped` is noise there.

## What the real agents wrote (C9)

- `diagnosis.md` has the three sections, one service per line and `SEV1` first under Severity, matching the returned value. It states what the alert does not prove.
- `postmortem.md` has Alert, Diagnosis and Mitigation, uses only the three sources and keeps the uncertainty.
- The path goes straight through. The rediagnose loop was not tried with a real agent.

## Path checks

There are no `AMBIGUOUS` lines. Routes tell the paths apart, and visits separate the two `-revised` paths from their plain ones. The weak checks are listed in the findings.

## Findings

There are no `FRICTION:` lines to quote: LOG.md is written by the driver. `skill` here covers the compiler, its schema and the writer's guide.

1. **skill, high.** The root process never gives back postmortem.md. processes/Incident/process.fsm.json:43-52 declares only diagnosis.md and escalation.md as output files, although the Postmortem composite declares postmortem.md (line 1914). model.json's end `resolved` omits it, and no check says so. Tried on scratch copies: adding it to ends[resolved].outputs is refused ([end-output] 'postmortem.md is not written on 1 of 2 routes into resolved'), because SEV3 has none; marking the cell `result: true` compiles, declares it at the root and gives `model: ok`.
   - Fix: formalize3/model.schema.json, compiler/model.ts and compiler/completeness.ts (end-output): accept an optional end output (`postmortem.md?`). Add a completeness finding for a file a phase's outcome names that is neither a result nor an output of any end. writer/GUIDE.md, ends[].outputs: a file made on only some routes is `result: true` (or `?`).
2. **skill, medium.** When an agent's check is spent, the text written for the agent is shown to the engineer. Rerun output of write-postmortem-postmortem-declined: 'The assistant gave no postmortem (Return event resolved with postmortem.md with ## Alert, ## Diagnosis, ## Mitigation. Sent back, the step must change postmortem.md where the reason asks.)'. The model sets assistantStopped to state.reason, which is the pattern GUIDE.md teaches.
   - Fix: formalize3/compiler/chart.ts: for checkFailed set the stop cell to a sentence for a person ('its answer failed the check 3 times'), and use state.reason only for failed and timedOut. writer/GUIDE.md: change the `stops` example to match.
3. **skill, medium.** An event leading to an end is renamed to the end, so a fact is lost: `drafted`, `noPostmortem` and `postmortemRecorded` are all sent as `resolved` (logs/data.txt). The DraftPostmortem agent is told to return `resolved` for having drafted a document, with the description 'The assistant's postmortem passed the check.'
   - Fix: formalize3/compiler/model.ts (the rename near line 1127): keep the step's own event inside a phase and rename only on the transition that leaves the root, or keep the model's name in the agent's `event` output.
4. **skill, medium.** The library's own check.sh does not pass as delivered: 3 of 29 paths print NOT ENDED and the command exits 1, after 5 min 33 s, almost all of it three paths waiting out the 300 s limit. They pass in short-timer copies, and RESULT.md says so, but check.sh does not know that these paths wait for a clock.
   - Fix: scripts/check.sh and formalize3/compiler/short.ts: mark such a path (`clock: "deadlines"`) in its file, and have check.sh run marked paths on a shortened copy, so one command verifies the folder and exits 0.
5. **skill, low.** The completeness check ignores a process's `stops`. logs/check-sh.txt ends with three owner questions that the model already answers: 'the whole run ends failed' for Diagnose and DraftPostmortem, and 'no step writes' assistantStopped (twice). completeness.ts never reads the `stops` property.
   - Fix: formalize3/compiler/completeness.ts: expand `stops` into each step's next and writes before agent-failure and read-unwritten run.
6. **skill, low.** One cell, assistantStopped, serves two unrelated stops, so it is declared at the root and appears as an input of Diagnosis and Postmortem; both agents see `assistantStopped = null` under 'Where this state sits'. Nothing outside Diagnosis can have set it when Diagnosis is entered.
   - Fix: formalize3/compiler/chart.ts (phase inputs, near line 1134): make a cell a phase input only when an outside write can reach the inside read by some route.
7. **skill, low.** The outcome of PageOnCall and PageBackup, 'acknowledgedBy holds who acknowledged the page, or nobody', is false on the deadline exit: the cell is set only in the generated states PageOnCallLate and PageBackupLate.
   - Fix: formalize3/compiler/chart.ts: when a deadline's `set` moves to a <Step>Late state, put both in one composite carrying the step's outcome, or limit the leaf's outcome to an answered page.
8. **skill, low.** Some generated checks tell nothing. Every path checks that the alert is in each form; every path keeping a diagnosis checks only its three headings, which the agent rule already requires. commander-confirm-not-back gives the same mitigation note three times, so a wrong order would pass. No path sends a malformed answer back after a rediagnosis, and the real-agent path never takes the rediagnose loop.
   - Fix: formalize3/compiler/routes.ts and artifacts.ts: vary the text of repeated answers (as rejections already do with '(2)'), check a file for its round's content rather than headings, and generate a second real path through the first bounded agent loop.
9. **engine, low.** The person who acknowledged cannot be the only addressee of the later forms: a chart's `addressee` takes fixed roles only, and requests.ts:333 says actors are named through ctx.form's `to`, in code. The model records this as its one departure and names the engineer in each message instead.
   - Fix: src/definitions/requests.ts: let addressee.roles take an expression over vars; then add it to formalize3/model.schema.json and compiler/chart.ts.

## What the model could not express

- **Declared departure:** later forms cannot go only to the engineer who acknowledged. They go to both engineer roles, and the message names the one who did.
- **Not declared:** an end output that exists on some routes only (postmortem.md for SEV1 and SEV2).
- **Not in the library:** sending the page or telling the manager. The form is the page, and the manager gets escalation.md with no notification. Both are recorded as assumptions; the source names no tool for either.

## Top three changes

| Change | File | Would raise |
| --- | --- | --- |
| Optional end outputs, and a finding for a phase's file that no end gives | `formalize3/compiler/completeness.ts, with model.schema.json, compiler/model.ts and writer/GUIDE.md` | C4 |
| Keep a step's own event name instead of renaming it to the end | `formalize3/compiler/model.ts` | C5 |
| Tell people why the assistant stopped in words meant for them, and make a late page's outcome true | `formalize3/compiler/chart.ts, with the `stops` example in writer/GUIDE.md` | C5 |
