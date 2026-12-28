# Evaluation: s2-incident-runbook, e0a (Formalize3)

**Total 22 / 24. C9: pass.** Everything was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Incident`, also with `--strict`; no warnings; build succeeds. |
| C2 | 3 | 26 of 29 paths pass as delivered. The 3 deadline paths print `NOT ENDED` because the library keeps real 15-minute timers; all 3 pass on a copy with shortened timers (`short.ts … deadlines`), run twice. RESULT.md explains this. All expected ends, both deadlines, the bounded rediagnosis and SEV1, SEV2 and SEV3 are covered. |
| C3 | 3 | Every source sentence is in the chart. DecideFinal (both rediagnoses spent), the not-back loop and the engineer writing in the assistant's place come from recorded owner answers. The one departure is stated. Declines go to the source's own end `escalated`; see finding 3 for the doubtful one. |
| C4 | 3 | Forms for people, `after: 15m` on both pages, decisions on data, agents with prompts, stand-ins and `Write`. Phases and tiers are judged below. |
| C5 | 2 | Descriptions are imperatives and events mostly name one fact. The Postmortem outcome ("drawn from the alert, the diagnosis and the mitigation notes") is not checked: the rule accepts any non-empty file (`process.fsm.json:2146`), and a postmortem of `x` ends `resolved` (probe-pm). |
| C6 | 2 | Pure CEL tables, one event at a time; loops without a person are bounded (3 calls). A refused agent answer leaks into later steps (finding 1). |
| C7 | 3 | Copies `a` and `b`: same verdicts, 26 of 26 traces identical (end, route, files, variables, children). Deadline copies: 3 of 3 identical. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 175 s machine time, $0.913, 2 agent calls. |
| C9 | pass | `real-as-given` ended `resolved`, each agent called once. |

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines: on-call, backup, escalated | met |
| Diagnose and Postmortem with prompt, stand-in, `Write` | met |
| Three options; rediagnose at most twice, then a recorded exit | met: `rediagnosesSpent` leads to `DecideFinal`; recorded in RESULT.md |
| SEV1 to the commander, SEV2 and SEV3 to the engineer; postmortem for SEV1 and SEV2 only | met |
| Ends resolved, false alarm, escalated | met |
| Timeout paths tested or explained | met: tested on a shortened copy |

## Hierarchy and context (C4)

`Paging`, `Diagnosis`, `Mitigation` and `Closing` are real phases of the source. Each has a description, an outcome and declared outputs that its leaves write. The four extra leaves (`PageOnCallLate`, `PageBackupLate`, `DiagnoseStopped`, `PostmortemStopped`) only set cells; they are compiler bookkeeping and add noise.

From the C9 run, `agent.Postmortem.1.json`:

> ## Where this state sits
> - Process Incident — Take an alert from the page through diagnosis and mitigation to a closed or escalated incident. […]
> - Inside Incident › Closing — Have the postmortem of a SEV1 or SEV2 written before the incident is resolved. Expected outcome: postmortem.md holds the postmortem when the severity is SEV1 or SEV2.
>   - variable `severity` = "SEV1" — The incident's severity, as diagnosis.md gives it.

The context comes from the ancestors and the declared inputs, not from hand-written text.

| Agent state | Tier | Effort | Verdict |
| --- | --- | --- | --- |
| `Diagnosis/Diagnose` | normal | medium | fits: judging and writing against rules |
| `Closing/Postmortem` | normal | medium | fits: writing |

No `agent.model` is set.

## C9 files

`diagnosis.md` has the three sections, SEV1 as the severity's first line, and marks its guess about the release as a guess. `postmortem.md` covers what happened, the cause and what was done, and says the notes do not record the effect. Both fit their outcomes.

## Probes and path checks

| Probe | Result |
| --- | --- |
| A rediagnosis that changes nothing | refused, then accepted once changed (3 Diagnose visits) |
| Two malformed answers in the second diagnosis round | accepted on the fourth call: the 3-call bound is per round |
| Postmortem of `x` | accepted, `resolved` |
| Chart mutation: the reason dropped from DecideFinal's message | 4 paths fail |
| Chart mutation: the notes dropped from the confirmation messages | 13 paths fail |

There are no `AMBIGUOUS` lines. Route, visits, vars and form texts pin what makes each path distinct. Weak checks: the `diagnosis.md` headings (the rule already requires them) and the alert text (in every form). The expected values come from the same model as the chart, so a fault in the model becomes an expectation: `write-diagnosis-handed-over` pins the refused severity `SEV3`.

## What the model could not express

- **The person who acknowledged.** The model addresses roles, so later engineer forms are open to both engineers and the message names the right one. This is the only recorded departure.
- **Telling the engineering manager.** The library has no notification, so the hand-over is a file, `escalation.md` (recorded as an assumption). Paging itself is a form addressed to a role; no pager is called.

## Findings

There are no session `FRICTION:` lines: this folder was compiled, not written by a session.

1. **High, compiler: refused answers leak.** In `write-diagnosis-handed-over` all three diagnoses are refused, yet `escalation.md` shows the refused text under "Diagnosis so far", with no warning, and the run's `severity` is the refused `SEV3`. Fix `compiler/chart.ts`, `keepAccepted` (line 353): it handles only `var` cells with a later reader. Cover files and process outputs too, and refuse generated expectations taken from a refused answer.
2. **High, writer's guide and compiler: the postmortem's content is unchecked.** Fix `writer/GUIDE.md`: a file an agent writes declares headings for the parts its brief asks for, or a check. Report a missing one in `compiler/completeness.ts`.
3. **Medium, compiler: an incident whose service is back can end `escalated`** when the engineer declines to write the postmortem. The owner was not asked, and RESULT.md's assumptions do not say it. Fix `compiler/completeness.ts` (ask the owner) and `writer/GUIDE.md` (record it).
4. **Low, compiler: MAPPING.md** leaves the phase out of state paths (`compiler/docs.ts`) and says "back to" for forward routes (`compiler/routes.ts:854`).
5. **Low, compiler: the real-agent path checks only its end** (`compiler/compile.ts:414`). Add the route and the headings.
6. **Low, compiler: uninformative `diagnosis.md` checks** (`compiler/routes.ts`, `simulate.ts`). Check the round's own text.
7. **Low, scenario:** the evaluator's prompt should name `short.ts` for the deadline paths.

## Top three changes to raise the score

1. `formalize3/compiler/chart.ts`: `keepAccepted` covers files and process outputs (C6).
2. `formalize3/writer/GUIDE.md` with `formalize3/compiler/completeness.ts`: agent-written files need headings or a check (C5).
3. `formalize3/compiler/completeness.ts`: ask the owner about a decline that turns a reached goal into a non-success end. C3 is already 3; this guards it.
