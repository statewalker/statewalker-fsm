# Evaluation: s2-incident-runbook, r3 (Formalize3)

**Total 23 / 24. C9: pass.** Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict` both print `valid: Incident` with no warning; `cli build` exits 0. |
| C2 | 3 | Copies `a` and `b`: 26 of 29 paths PASS. The other 3 wait on a real 15-minute deadline and print `NOT ENDED`. All 3 PASS in two copies with shortened timers (`compiler/short.ts … deadlines`): `page-backup-late-backup-silent (escalated)`, `page-on-call-late-on-call-silent (falseAlarm)`, `page-on-call-page-backup-both-late (escalated)`. RESULT.md explains this under "Shortened timers". Every expected end, the rediagnose bound and both severity routes are covered. |
| C3 | 3 | Every stage, person, choice, wait and end of the source is in the chart (table below). The added routes come from the expert's six answers or are listed as assumptions. The confirmed fault in one added route (finding 1) is outside the source's text. |
| C4 | 3 | People are `asks`; the 15-minute waits are `after: {"15m": "deadlinePassed"}` (`process.fsm.json:254`, `:339`); severity routing is two data decisions; agent states have prompts, stand-ins and `Write`. Hierarchy and tiers below. |
| C5 | 2 | Events name one fact and descriptions are imperatives, but some outcomes are false on a route that exists. `Mitigate` says "mitigationNotes holds what the engineer did" and `Mitigation` adds "serviceCheck whether the service is back"; after `mitigationDeclined` neither variable is set (trace of `mitigate-mitigation-declined`). |
| C6 | 3 | Event tables only, no trigger code; `rounds.max` 3 on both agent states; `rediagnoses` bounded at 2; the `notBack` loop passes through a person. Minor: `DiagnoseStopped` sets `severity` to `""`, outside its enum (trace of `diagnose-failed`). |
| C7 | 3 | `a` against `b`: 26 compared, 0 differ. Shortened copies: 3 compared, 0 differ. Compared: end, variables, files and children. The process spawns no children. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, 2 agent calls, 1 question round, 173 s machine time, $0.857. No dead end. |
| C9 | pass | `check.sh c claude real-as-given`: `PASS real-as-given (resolved)`; both agent states ran on the `claude` adapter, one call each. |

## Expectations

| Expectation | Result |
| --- | --- |
| Deadlines for on-call, then backup, then escalation | Met, and tested with shortened timers |
| Diagnose and Postmortem as agent states with prompt, stand-in, `Write` | Met |
| Three options; rediagnose carries the reason, at most 2 | Met. The reason reaches the agent as `whyWrong` and as the send-back reason |
| Exit after the bound recorded in RESULT.md | Met: `DecideFinally` offers mitigate or false alarm |
| SEV1 to the commander, SEV2/3 to the engineer; postmortem for SEV1/2 only | Met |
| Ends resolved, false alarm, escalated | Met, no extra end |

## Hierarchy and agent states (C4)

`Diagnosis` and `Mitigation` are real phases, each with a description, an outcome and outputs written by its leaves. Paging, the postmortem and escalation sit directly under the root, which is reasonable for single steps.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Incident/Diagnosis/Diagnose` | normal | medium | Right: judging and writing |
| `Incident/Postmortem` | normal | medium | Right: writing from given facts |

No `agent.model` is set. The `Diagnose` prompt of the C9 run says:

> ## Where this state sits
> - Process Incident — Take an alert through acknowledgement, diagnosis and mitigation to a closed or escalated incident. Expected outcome: The incident is resolved with the service confirmed back, closed as a false alarm, or escalated to the engineering manager with escalation.md.
> - Inside Incident › Diagnosis — Diagnose the alert and have the engineer decide on it, again at most twice when they find the diagnosis wrong, and without a diagnosis when none is produced. Expected outcome: diagnosis.md holds the diagnosis, or that none was produced, and engineerChoice the engineer's choice.
>   - variable `acknowledgedBy` = "on-call engineer"

The context comes from the ancestors. The prompt then repeats the inputs and outputs in "What to read" and "What to produce".

## C9 output

`diagnosis.md` has the three headings, gives SEV1 on its own line, and says what the alert does not show (the mechanism inside the release). `postmortem.md` has the three sections and adds no fact beyond the alert, the diagnosis and the mitigation note. This run did not go through the rediagnose loop, so that loop is proved with stand-ins only.

## Path checks

The checks have force. I broke copies of the chart in three ways and ran the 25 paths whose names do not contain "late" (this left out the three deadline paths and `escalated`):

| Change | Paths that caught it |
| --- | --- |
| The rediagnose reason no longer reaches `Diagnose` | 5 |
| `mitigationNotes` overwritten instead of added to | 4 |
| `Mitigate` no longer shows what is still wrong | 4 |

No `AMBIGUOUS` line. Weak spots:

- The alert text is checked in every form of every path, so it separates no path from another.
- In the `not-back` paths both rounds use the same text ("Still wrong 1"), so they cannot show which round's reason `mitigate#3` displays.
- `Diagnose` fails for good only on its first diagnosis. No path makes it fail after a rediagnosis, which is where finding 1 sits.

## Findings

1. **high, skill (compiler and guide): a failed rediagnosis erases the earlier diagnosis and reports that none existed.** Probe: first diagnosis SEV2 accepted, engineer asks to rediagnose, second call fails. `NoteNoDiagnosis` overwrites `diagnosis.md` with "No diagnosis was produced", and the form and `escalation.md` repeat it. The earlier diagnosis and the engineer's reason are shown to nobody. Fix: in `formalize3/writer/GUIDE.md` (`write` kind), a fallback file keeps what an earlier round produced; in `formalize3/compiler/artifacts.ts`, generate a path where an agent in a loop fails after its first success.
2. **medium, skill (compiler): outcomes a decline makes false are not reported.** `verdict-unkept` looks only for the words verdict, decision, decided, choice or word (`completeness.ts:45`), and needs two answers besides the decline. `Mitigate` meets neither condition. The f4 evaluation reported the same gap. Fix: in `formalize3/compiler/completeness.ts`, report a form whose declined answer leaves unset a cell its outcome names, unless the outcome says so.
3. **medium, skill (schema and compiler): the spent option is still offered.** On the third diagnosis `Decide` still shows "rediagnose"; choosing it leads to a second form, `DecideFinally`. The expert's answer was that the limit "only removes the rediagnose option". Fix: in `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`, let a loop name the option it removes once spent, and route to the reduced form before asking.
4. **low, skill (compiler): `severity` becomes `""` when Diagnose stops on its first diagnosis**, outside the enum SEV1 to SEV3. Fix: in `formalize3/compiler/chart.ts`, restore the last accepted value only when there is one, or clear the variable.
5. **low, engine: a form cannot be addressed to the person who answered an earlier one.** Either engineer can answer the later forms. This is declared as a departure.

## What the model could not express

- The one declared departure: "the engineer who acknowledged" becomes both engineer roles, with the right one named in the message.
- Not declared: an option that disappears once its bound is spent (finding 3).
- Nothing the source asks for is missing. The page and the escalation have no real channel because the source names none; RESULT.md records the escalation file as an assumption.

## Top three changes

1. `formalize3/compiler/completeness.ts`: report outcomes a decline makes false. This is the change that would have raised the score (C5).
2. `formalize3/compiler/artifacts.ts` with `formalize3/writer/GUIDE.md`: a generated path for a late agent failure, and the rule that a fallback keeps earlier work.
3. `formalize3/model.schema.json` with `formalize3/compiler/chart.ts`: remove a spent option from the form.

Changes 2 and 3 improve the process but would not have changed a score here.
