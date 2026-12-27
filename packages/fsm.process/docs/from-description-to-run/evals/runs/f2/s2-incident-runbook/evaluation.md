# Evaluation: s2-incident-runbook, f2 (Formalize3)

**Total: 22 / 24. C9: pass.** A faithful, tested runbook with two defects: the engineer's third objection is lost while the next form shows the second one as current, and the engineer's forms accept either engineer.

References: `fsm` = `processes/Incident/process.fsm.json`; `f3` = `packages/fsm.process/docs/from-description-to-run/formalize3`.

## How it was judged

- Frozen `check.sh` on two fresh copies, one after the other, with the default limits.
- The three deadline paths again in two copies made by `f3/compiler/short.ts` (`after` cut to 1500 ms).
- The real-agent path in a fifth copy; a probe path with three different objections in a sixth.
- `compile.ts` rerun on `model.json`: `processes/` and `paths/` came out identical to the delivered ones.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: Incident`, no warning. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | Every expected end and loop has a passing path. 26 of 29 scripted paths pass in the delivered folder; the other 3 wait on real 15-minute timers and pass in the shortened copies. |
| C3 | 2 | Every stage, decision, wait and end is there. One point lost: the source says "The engineer who acknowledged"; six forms accept either engineer (declared in `RESULT.md`, Departures). |
| C4 | 3 | People are `asks`, waits are `after: 15m` (`fsm:330`, `fsm:402`), routing is rule tables, both agent states have prompts, stand-ins and `Write`. |
| C5 | 2 | Imperative descriptions and mostly one-fact events. One point lost: three texts are false on the third objection (below). |
| C6 | 3 | CEL tables only: `routes: ok (50 pairs)`, `cases: ok (1084 cases)`. Agent rounds stop at 3, rediagnosis at 2; only loops with a person are unbounded. |
| C7 | 3 | Both copies print the same result lines. All 26 traces are identical (end, route, visits, variables, files), and so are the 3 deadline traces of the two shortened copies. No path has children. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 218 s of machine time without the expert's wait, $0.975, 2 agent calls, 1 question round. |

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines: on-call, backup, escalation | Met. `page-on-call-page-backup-both-late` ends `escalated` in a shortened copy. |
| Diagnose and Postmortem agent states, stand-ins, `Write` | Met. |
| Three options; rediagnose at most twice, exit recorded | Met. The third request goes to `DecideFinally` (mitigate or false alarm); recorded in `RESULT.md`, Questions. |
| Severity routing; postmortem for SEV1 and SEV2 only | Met. Paths take SEV1, SEV2 and SEV3. |
| Ends: resolved, false alarm, escalated | Met, no other end. |
| Timeouts tested or explained | Met, by shortening the timers in a test copy. |

## C4: hierarchy and agents

| Agent state | Tier, effort | Fits |
| --- | --- | --- |
| `Diagnosis/Diagnose` | normal, medium (own) | yes: judging against a severity scale |
| `Postmortem` | normal, medium (own) | yes: writing from given sources |

- No `agent.model` is set.
- `Page`, `Diagnosis` and `Mitigation` are real phases, each with a description, an outcome and outputs its leaves write: `acknowledgedBy`; `diagnosis.md`, `severity`, `decision`, `whyWrong`; `mitigationNotes`, `confirmation`, `stillWrong`.
- The compiler dissolved the writer's `PostmortemStage`, so `PostmortemNeeded`, `Postmortem`, `PostmortemSelf` and `RecordPostmortem` sit at the root, and the Postmortem agent sees only the process as its context. It was enough here.
- Wart: a file the check requires is shown to the agent as `diagnosis.md (optional)` under Outputs.

"Where this state sits", from the third Diagnose call of `decide-finally-mitigating-asked-again`:

> - Process Incident — Take an alert from the page through diagnosis and mitigation to a resolved incident, a false alarm or an escalation. Expected outcome: The incident is resolved with its service confirmed back (and postmortem.md written for SEV1 and SEV2), closed as a false alarm, or escalated to the engineering manager with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on the diagnosis, the assistant diagnosing again at most twice and the engineer diagnosing when it cannot. Expected outcome: diagnosis.md and severity hold the diagnosis, and decision what the engineer decided on it.
>   - variable `acknowledgedBy` = "on-call engineer" — Which engineer acknowledged the page.

This comes from the ancestors. The prompt also carries the objection, as `whyWrong` and under "How the previous visit ended".

## The lost objection (C5)

`Decide` requires a reason for every rediagnose request, the third included, but the exhausted rule stores nothing: `rediagnosesSpent` has `"set": {}` (`fsm:798-801`). With the objections `OBJECTION-1`, `-2` and `-3`, the next form showed:

```
│ Your objection to the assistant's diagnosis: OBJECTION-2
```

The final variables also hold `"whyWrong": "OBJECTION-2"`. So these are false on that route: `Decide`'s outcome (`fsm:680`), the `DecideFinally` message (`fsm:1076`), and `Postmortem.md`, which calls `whyWrong` "the engineer's last objection". `escalation.md` would carry the old one too.

The writer gave no `set` on `exhausted`, and the compiler drops the answer's own cells without a word (`f3/compiler/chart.ts:324-328`). No path sees it, because the generated objections are all the same text.

## The path checks

- Each path pins its full route, plus visits, form contents, final variables and file headings. `trace.mjs ambiguous` reports nothing for the 26 paths or for the 3 deadline paths.
- Vacuous: in `rediagnoses-bound`, `rediagnoses-twice` and the `decide-finally-*` paths, the checks on the objection. The probe passes with the wrong one shown.
- File checks are weak: headings only, so a file's content could be wrong and pass.
- `RESULT.md` lists 7 pairs no path takes; 2 of them (the silent pages) are taken by the deadline paths. The other 5 are re-asks of a blank answer.

## C9: real agent

`real-postmortem-needed-postmortem-needed-arm-1` ended `resolved` as expected, each agent state accepted on its first call (`claude-sonnet-5-6`).

- `diagnosis.md`: the three headings, `SEV1` alone on the first line under Severity and equal to the returned variable; the cause is marked "Likeliest, not confirmed".
- `postmortem.md`: Alert, Diagnosis and Mitigation, all supported by the three sources; it says the rollback does not prove the cause.
- Not tried with a real agent: the rediagnose loop. The compiler's own `stale-evidence` note applies there: an unchanged `diagnosis.md` would pass a second visit.

## What the model could not express

- **Departure:** a form for the engineer who acknowledged. The engine can do it from trigger code (`ctx.form(id, { to })`, `packages/fsm.process/README.md`), but a chart's `addressee` refuses actors (`src/definitions/requests.ts:332`), and the model offers only roles.
- **Missing beyond that:** nothing the source asks. The engineering manager gets `escalation.md` but no form or message, which is declared as an assumption.

## Findings

1. **skill, high: the third objection is lost.** Fix in `f3/compiler/chart.ts` (bounded loops): start the exhausted rule's `set` from the bounded answer's `set`, without the counter, and let `exhausted.set` override it. Say so under **loops** in `f3/writer/GUIDE.md`.
2. **skill, high: repeated answers hide stale data.** `f3/compiler/artifacts.ts` (`baseAnswer`) uses the field's one `example` on every visit. Add the visit number to free text from the second visit on, so the `forms` and `vars` checks catch finding 1.
3. **skill, medium: forms cannot be held to one person.** Add `form.answeredBy: <step id>` to `f3/model.schema.json` and have `chart.ts` bind the form to that step's `answeredBy`. This needs a trigger that calls `ctx.form` with `to`, or actor support in the chart's `addressee`.
4. **skill, medium: a severity from a refused diagnosis is used.** On `diagnose-self-undiagnosed` all three calls fail their check, yet `escalation.md` says "Severity in force: SEV3" above a diagnosis that says SEV1. Keep an agent's returned cells only when an outcome is accepted. I did not trace whether the compiler (`chart.ts`) or the engine should do it.
5. **skill, medium: a restored incident can end `escalated`.** `PostmortemSelf` declined goes to `Escalate` after the service was confirmed back. The owner's answer covers only "decide, mitigate or confirm", and `RESULT.md` does not list this as an assumption. Fix in `f3/compiler/completeness.ts`: ask when a decline after the goal is reached routes to a non-success end.
6. **skill, low: `check.sh` on the delivered folder exits 1.** The three deadline paths are `NOT ENDED` after 300 s each. Mark them in the path file (`"timers": "short"`) from `artifacts.ts`, and have the skill's `scripts/check.sh` run marked paths in a shortened copy.
7. **skill, low: required outputs shown as optional.** `chart.ts` writes `required: false` on agent outputs; the prompt then says "(optional)" for a file the check demands.

There is no session log of the skill's kind, so there are no `FRICTION:` lines to quote.

### Top three changes to raise the score

1. `f3/compiler/chart.ts`: carry the answer's cells into the exhausted rule (C5).
2. `f3/model.schema.json`, with `chart.ts`: forms bound to the person who answered an earlier step (C3).
3. `f3/compiler/artifacts.ts`: a different free-text answer on each visit, so stale data fails a path before delivery (C5).
