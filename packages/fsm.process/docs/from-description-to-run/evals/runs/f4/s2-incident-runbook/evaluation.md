# Evaluation: s2-incident-runbook, f4 (Formalize3 compiler)

Everything was rerun with a frozen copy of the skill's scripts: two full copies (`a`, `b`), two shortened-timer copies and two real-agent runs. Total: **23 / 24**. C9: **pass**.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: Incident`, no warning. `cli build` succeeds. `routes: ok (58 pairs)`, `cases: ok (19 table leaves)`. Two MAPPING lint lines about the clock's subject are not validator warnings. |
| C2 | 3 | 29 of 32 scripted paths PASS in the library as delivered. The other three wait for a real 15-minute deadline (`NOT ENDED` at the 300 s limit) and PASS in copies made by `short.ts`, where the only chart difference is `15m` → `1500ms` on the two forms. RESULT.md says so. All expected ends and loops are covered. |
| C3 | 3 | Every step, role, wait and end of the source is in the chart. The silent points (third "rediagnose", service not back, declines, assistant failure) were asked and are recorded. Both departures are stated. The added steps where the engineer writes a document come from the owner's answer. |
| C4 | 3 | People are `asks`, deadlines are `after` (`process.fsm.json:339`, `:426`), severity routes are data decisions, and agents have `Write`. Nothing is per-item, so there are no children. Hierarchy, tiers and context are judged below. |
| C5 | 2 | Descriptions are imperatives and most outcomes are facts in cells. The outcomes of RecordMitigation, WriteDiagnosis(Last) and WritePostmortem are false after a decline, and no cell records it (finding 1). |
| C6 | 3 | CEL event tables only, no hand-written trigger or handler. Agent loops stop after 3 calls (`rounds.max`); the rediagnose loop is bounded at `:1074`; the "not back" loop has a person in it. |
| C7 | 3 | `a` against `b`: same result lines, same instance count (1) and identical final files on every path, and identical traces wherever one is written. The two shortened copies also match. |
| C8 | 3 | `logs/metrics.json`: 3 `Compile`, 2 `Check`, 1 `Fix`, no dead end. 349 s machine time without the expert's wait, 3 agent calls, $1.445. |
| C9 | pass | `real-as-given` ended `resolved`. A second path I wrote (rediagnose twice, then mitigate) also ended `resolved` and ran all three agent states. |

## Expectations

| Expected | Result |
| --- | --- |
| 15-minute deadlines: on-call, backup, escalated | met: `page-on-call-on-call-timed-out`, `page-backup-backup-timed-out`, `page-on-call-page-backup-both-late` |
| Diagnose and Postmortem agents with prompt, stand-in and `Write` | met |
| Three options; rediagnose bounded at 2, exit recorded | met: `rediagnoses-bound`; the last form offers only mitigate or false alarm (RESULT.md, `rediagnosesSpent`) |
| SEV1 to commander, SEV2/3 to engineer; postmortem for SEV1/2 only | met: `as-given` (SEV1), `who-confirms-...` (SEV2), `resolved` (SEV3) |
| Ends resolved, false alarm, escalated | met |
| Timeout paths tested or explained | met: tested in shortened copies |

## Hierarchy and agent states (C4)

Paging, Diagnosis, Mitigation and Postmortem are the source's stages. Each has one purpose, a description, an outcome and declared `outputs` that its leaves write. Escalate stands outside them, as the shared exit.

| Agent state | Tier | Effort | Fits? |
| --- | --- | --- | --- |
| Diagnose | normal | medium | yes: judging a cause and writing |
| DiagnoseLast | normal | medium | yes: same work |
| DraftPostmortem | normal | medium | yes: writing from given material |

No state names a vendor's model. From the real run's `agent.Diagnose.1.json`:

> ## Where this state sits
> - Process Incident — Take a monitoring alert through acknowledgement, diagnosis and mitigation to its close. Expected outcome: The incident is resolved with its service confirmed back, closed as a false alarm, or escalated to the engineering manager.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, diagnosing again at most twice. Expected outcome: diagnosis.md holds the diagnosis and engineerDecision the engineer's decision on it.
>   - variable `acknowledgedBy` = "on-call engineer" — The engineer who acknowledged the page; absent while nobody has.

The context comes from the ancestors, and the alert and reason come as inputs. The compiled prompt repeats the inputs and outputs the engine already lists.

## What the real agents wrote (C9)

`diagnosis.md` has the three sections, says what the alert does not establish, and gives SEV1 in the file and the variable. In the loop run, the last diagnosis moved to the reporting job named in the engineer's second reason. `postmortem.md` keeps to the alert, the diagnosis and the notes. No answer was sent back by a check.

## Do the path checks tell anything?

There is no `AMBIGUOUS` line. I changed copies and reran the paths:

| Change | Paths run | Caught? |
| --- | --- | --- |
| commander also asked for SEV2 | the SEV2 path | yes |
| one more rediagnosis allowed | `rediagnoses-bound` | yes |
| the mitigation form drops the "not back" reason | the 29 paths without a deadline | yes: 3 FAIL |
| the decision forms drop the diagnosis text | the same run | partly: 6 FAIL, all where the engineer wrote it; no path with the assistant's diagnosis fails |
| both deadlines 15m → 45m | the 3 deadline paths, shortened | **no: 3 of 3 PASS** |

The `files` checks on `diagnosis.md` list three headings that the state's own rule already requires, so they tell nothing. `route` and `visits` do most of the work.

## Findings

1. **skill, medium.** Three form steps have outcomes that a decline makes false: RecordMitigation ("mitigationNotes holds what the engineer did."), WriteDiagnosis/WriteDiagnosisLast ("... hold the engineer's diagnosis.") and WritePostmortem. Their declined answer sets no cell (mitigationDeclined, diagnosisDeclined and postmortemDeclined have no `set`), and the phase outcomes of Mitigation and Postmortem inherit the fault. GUIDE.md already asks for a value on every answer, but the check `verdict-unkept` does not see these steps: it needs a verdict word and two non-declined events.
   *Fix:* formalize3/compiler/completeness.ts, `verdict-unkept` (l.434-448): add a FIX finding for a form step whose declined answer leaves unset a cell its outcome names, unless the outcome says so ("..., or holds declined").
2. **skill, medium.** escalation.md misleads the manager after a declined WriteDiagnosis or WritePostmortem. On write-diagnosis-diagnosis-declined it prints, under "Diagnosis so far", the assistant's diagnosis that failed its check three times, with no warning, and "Engineer's decision: none". On write-postmortem-postmortem-declined it never mentions the postmortem. RESULT.md:138 claims "escalation.md then says what is still missing"; it does not. The generated paths pass because they check headings and values, not that claim.
   *Fix:* formalize3/writer/GUIDE.md, `write` kind: a handover file names the event that led to it and marks a file whose check failed as unverified. formalize3/compiler/completeness.ts: a finding when a write step reached by several declines reads no cell that tells them apart.
3. **skill, medium.** "At most twice" is modelled by copying four steps (DiagnoseLast, WriteDiagnosisLast, SaveDiagnosisLast, FinalDecide) with `bound: 1`, because a model form cannot drop an option once a loop is spent. The copies add a second identical prompt and at least 7 of the 32 generated paths, and every later change must be made twice.
   *Fix:* formalize3/model.schema.json: a loop option such as `exhausted.withdraw` (an answer the form no longer offers once the bound is spent); formalize3/compiler/chart.ts: compile it to a second form in the same step, or a re-ask with a message, and count to 2.
4. **skill, medium.** The 15 minutes are not pinned by any path. With both timers changed to 45m in a copy, the three deadline paths still pass, since short.ts replaces any duration by 1500ms; the form text still says 15 minutes.
   *Fix:* formalize3/compiler/completeness.ts or findings.ts: compare each `deadline.after` with the duration in the step's `src` and in the form's `message`, and report a difference.
5. **skill, low.** Wrong event name in the report: RESULT.md:150 gives DraftPostmortem's outcome as `drafted`; the chart and the prompt use `resolved`. The rename also makes the agent claim "resolved" for having written a file, and makes PostmortemNeeded send `resolved` for "The decision read the severity SEV3."
   *Fix:* formalize3/compiler/compile.ts:671: print the compiled event name. Better, in formalize3/compiler/chart.ts keep the step's own event inside the phase and rename only where it leaves the phase.
6. **skill, low.** The two decision and confirmation forms are addressed to both engineers, so the one who did not acknowledge can answer. The departure is stated, and the form's message names who acknowledged.
   *Fix:* formalize3/model.schema.json and compiler/chart.ts: an optional `form.to` naming the cell that holds the role (acknowledgedBy), compiled to a form addressed to that role.
7. **engine, low.** The delivered library cannot be rechecked directly: check.sh prints NOT ENDED for the three deadline paths, each after the 300 s limit (5 min 54 s for a run whose other 29 paths pass). RESULT.md explains it and gives the short.ts command.
   *Fix:* scripts/check.sh: when a path's open form has an unexpired timer longer than CHECK_LIMIT, stop at once and name the timer and the shortened-copy command.
8. **scenario, low.** The expectations do not say how a shortened-timer copy scores under C2. I counted the three deadline paths as passing, since only the clock differs.
   *Fix:* scenarios/s2-incident-runbook/expectations.md: state that a pass in a shortened copy counts, with the chart diff shown.

There are no `FRICTION:` lines to quote: the driver writes LOG.md, and the writer's only remark is "no generated test path reaches "mitigate" in the final decision" (LOG.md, Answer 1), fixed in one round.

## What the model could not express

- A form for the engineer who acknowledged: forms address fixed roles (stated departure).
- An end's output that only some routes write: `postmortem.md` is left out of the `resolved` end's outputs (stated departure).
- An option withdrawn once a loop is spent: worked around with four copied steps, not stated as a departure.

The library lacks no work the source asks for. Reaching the manager is a file, `escalation.md`, which is a stated assumption.

## Top three changes

1. `formalize3/compiler/completeness.ts`: report a form outcome that its declined answer makes false. This is the lost C5 point.
2. `formalize3/writer/GUIDE.md` (`write` kind), with a check in `completeness.ts`: a handover file says why it was reached and marks unverified content. This makes RESULT.md's claim true.
3. `formalize3/model.schema.json` and `compiler/chart.ts`: let a spent loop withdraw a form's option, which removes the four copied steps. It would not change this score, but it simplifies the chart most.
