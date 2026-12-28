# Evaluation: s2-incident-runbook, r1 (Formalize3)

Judged from the files and from reruns on two fresh copies (`a`, `b`) with a frozen copy of the skill's scripts. Total **21 / 24**, C9 **pass**.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok` on both copies; `cli validate --strict` prints `valid: Incident`, no warning. |
| C2 | 3 | 26 of 29 scripted paths pass on the library as it is. The other 3 wait on the real 15-minute clock (`NOT ENDED`) and pass on copies made with `compiler/short.ts … deadlines`; the only difference in those copies is `"15m"` → `"1500ms"`, twice. RESULT.md, "Shortened timers", says so. Every expected end and loop is covered. |
| C3 | 2 | Every stage, decision, person and wait is there. One constraint is not held: "The engineer who acknowledged" decides, mitigates and confirms, but those five forms take either engineer (`addressee.roles: ["on-call engineer","backup engineer"]`). It is declared as a departure. |
| C4 | 2 | Primitives, composites, tiers and tools are right (below). One data-flow fault: a diagnosis the check refused three times reaches the engineering manager as "Diagnosis so far". |
| C5 | 2 | Imperatives and checkable outcomes throughout. Three event or prompt wordings are off (below). |
| C6 | 3 | No triggers or handlers: CEL event tables and `write` blocks. Agent calls are bounded (`rounds.max: 3`), and so is rediagnosis (`rediagnoses` ≥ 2 → `lastDiagnosed`). The mitigation loop is unbounded but has a person in it. `lib/standins.ts` imports only its two row files. |
| C7 | 3 | The 26 traces (route, visits, forms, variables, files) are byte-identical between `a` and `b`; so are the 3 deadline traces of the shortened copies. The process has no children. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, 2 writer calls, 1 question round, 199 s of machine time, $1.03, no `Fix`. The writer's own `kit/check.mjs` runs are not logged, so they could not be counted. |
| C9 | pass | `check.sh a claude real-needs-postmortem-postmortem-needed-arm-1` → `PASS … (resolved)`; both agent states ran on `claude-sonnet-5-6`, one call each. |

## Expectations

| Expectation | Met | Evidence |
| --- | --- | --- |
| 15-minute deadlines: on-call, backup, escalated | yes | `after: {"15m": "deadlinePassed"}` on `PageOnCall` and `PageBackup`; path `page-on-call-page-backup-both-late` ends `escalated` |
| Diagnose and Postmortem: prompt, stand-in, `Write`, outputs | yes | `agent.tools: ["read_data","Read","Write"]`; `diagnosis.md` + `severity`; `postmortem.md` |
| Three options; rediagnose with a reason, twice at most, exit recorded | yes | `Decide` requires `why`; path `rediagnoses-bound`: `Diagnose` 3 visits, then `LastDecide`; RESULT.md question `rediagnosesSpent` |
| Severity routing; postmortem for SEV1 and SEV2 only | yes | `WhoConfirms`, `NeedsPostmortem`; paths for SEV1, SEV2 (`who-confirms-engineer-enough-…`) and SEV3 (`resolved`) |
| Ends: resolved, false alarm, escalated | yes | all three, by several routes |
| Timeout paths tested or explained | yes | tested in shortened copies, and stated |

`DecideAlone` and `NoteSeverity` are not in the source; they carry the owner's answer `noDiagnosis`, so they are not inventions.

## Hierarchy, agents and context (C4)

- `Diagnosis` (diagnose until the engineer decides) and `Mitigation` (fix until confirmed) are real phases with one purpose each, a description, an outcome and `outputs` their leaves write. `engineerDecision` and `confirmation` are exported, but no step reads them.
- `PageOnCallLate`, `PageBackupLate`, `DiagnoseStopped` and `PostmortemStopped` are always-true bookkeeping leaves of the compiler. MAPPING.md calls them "a decision from data", which they are not.

| Agent state | tier | effort | Fit |
| --- | --- | --- | --- |
| `Incident/Diagnosis/Diagnose` | normal | medium | yes: judging and writing |
| `Incident/Postmortem` | normal | medium | yes: writing from three given inputs |

"Where this state sits", from the C9 run's `agent.Diagnose.1.json`:

> - Process Incident — Take an alert through acknowledgement, diagnosis, mitigation and postmortem. Expected outcome: The incident is resolved with the service confirmed back, closed as a false alarm, or escalated to the engineering manager with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert, again at most twice, and have the engineer decide, without a diagnosis where the assistant gives none. Expected outcome: engineerDecision holds what the engineer chose; to mitigate, diagnosis.md and severity hold what they act on.
>   - variable `acknowledgedBy` = "on-call engineer" — …

The context comes from the ancestors and the inputs, not from hand-written text.

**C9 files.** `diagnosis.md` marks its cause "Likeliest cause, not confirmed", lists the two services and starts its severity section with `SEV1`, equal to the variable. `postmortem.md` has the three sections and adds no fact: it says the notes do not record what effect the actions had.

## Defects seen in the reruns

1. **A refused diagnosis is handed on as a diagnosis.** On `decide-alone-decision-declined` the check refuses `Diagnose` three times, yet `escalation.md` ends with `## Diagnosis so far` and the refused text (`Round 3.`, `SEV1`, while the refused variable says `SEV3`). The path even pins it: its `files` check for `escalation.md` contains `"\n# Diagnosis"`. Cause: `keepAccepted` (`compiler/chart.ts:354`) filters on `kind === "var"`, so files are never put back.
2. **Forms say the same thing twice.** The second `mitigate` form reads: "The incident commander says the service is not back: Please change the part named here." followed by "Please change the part named here." `decideAlone` repeats "its answers did not pass the check". In `chart.ts` (the check before `formAsk`), a reason that is a literal counts as not shown, so the commander's decline turns the appended `state.reason` on for every event.
3. **Wording (C5).** `DecideAlone.severityGiven` joins two facts (the lint says so). `Postmortem` and `PostmortemStopped` both send `resolved`, described as "passed the check" and "Postmortem gave no result.". The Postmortem brief says "Return postmortemStatus `drafted`", which is not among the state's outputs.

## The path checks

- Each scripted path pins its full `route`, `visits`, `forms` and `vars`; `check.sh` prints no `AMBIGUOUS` line.
- **Weak:** the `diagnosis.md` and `postmortem.md` checks are nearly all bare headings, the same on every path. The route and visits are what tell paths apart.
- **Weak:** both rounds of a loop use the same notes and the same comment ("Please change the part named here."), so a stale `stillWrong` in round 2 would pass.
- **Not run:** `DecideAlone:reask` (mitigate chosen, severity left blank), listed as `unproved`. This is the one re-ask with a rule of its own that no path takes.
- `real-…` pins only its end.

## What the model could not express

- **Declared:** a form for the person who acknowledged. The stated reason, "A form addresses roles, not the person who answered earlier", is true of the model and of the skill's `people.md:17`, but not of the engine: `ctx.form`'s `to` takes an earlier form's `answeredBy` (`packages/fsm.process/src/core/context.ts`, `AskOverrides`).
- **Not declared:** nothing the source asks is missing. The escalation is a file and no form or notice to the manager; this is recorded as an assumption.

## Top three changes to Formalize3

1. **`compiler/chart.ts`, `keepAccepted`:** treat files as it treats variables: put the last accepted text back, or have readers see none. Would lift C4.
2. **`model.schema.json` with `compiler/chart.ts` (`formAsk`) and `writer/GUIDE.md` (lines 17 and 38):** add a form field such as `sameAs: ["PageOnCall","PageBackup"]`, compiled to a small handler that calls `ctx.form` with `to`. Would lift C3.
3. **`compiler/completeness.ts` and `writer/GUIDE.md`:** report as `FIX` a brief that asks to return a cell the compiler sets itself, and an event description joining two facts. Would lift C5.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill (compiler) | high | A refused file reaches later steps as accepted, and a generated path pins it. | `formalize3/compiler/chart.ts`, `keepAccepted`: cover file cells. |
| skill (compiler) | high | Forms for "the engineer who acknowledged" are open to both engineers, though the engine can bind the person. | `model.schema.json`, `chart.ts`, `GUIDE.md`: a form field naming the earlier form. |
| skill | medium | `reference/people.md:17` gives only the every-role workaround and does not mention `ctx.form`'s `to`. | Document `to` with `answeredBy`, and keep the workaround for charts without handlers. |
| skill (compiler) | medium | Re-opened forms repeat the send-back reason. | `chart.ts`, the check before `formAsk`: a literal reason also put in a shown cell counts as shown. |
| skill (writer's guide) | medium | The brief asks for an undeclared output, and one event joins two facts. | `completeness.ts` and `GUIDE.md`: check both. |
| skill (compiler) | medium | Loop rounds use identical answers, and `DecideAlone:reask` never runs. | `artifacts.ts:583`: number the comment by visit; `routes.ts`: cover each re-ask that has a `require`. |
| skill (compiler) | low | MAPPING.md says "back to" for forward moves (`NoteSeverity` … back to `Mitigate`) and "a decision from data" for bookkeeping leaves. | `routes.ts:854` and `docs.ts`. |
| scenario (expert) | low | The answer `notBack` is marked `fact` while saying "standard incident practice, not text". | `evals/harness/expert-prompt.md`: `fact` only with quoted source words. |

There are no `FRICTION:` lines to quote: this run has no session log of the skill's kind.
