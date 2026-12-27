# Evaluation: s2-incident-runbook, f3 (Formalize3)

**Total 20 / 24. C9: pass.** Rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: Incident`, no warning line; `validate: ok; build: ok` on every copy. The session's `--strict` run is clean too (`logs/validate-strict.txt`). |
| C2 | 3 | 40 paths pass as delivered. The 5 deadline paths (`page-on-call-page-expired`, `page-on-call-page-backup-both-late`, `page-backup-escalated`, `page-handover-escalated`, `page-postmortem-escalated`) pass with the 15-minute timers cut to 1.5 s by `formalize3/compiler/short.ts`. On the unshortened folder they print `NOT ENDED` at the 300 s limit, as expected for real 15-minute timers. `RESULT.md` says the timers were shortened. All three ends, both timeouts, every severity route and the rediagnose bound are covered. |
| C3 | 2 | Every source stage is in the chart: two 15-minute pages, diagnosis, three-way choice, two rediagnoses, SEV1 commander and SEV2/3 engineer confirmation, postmortem for SEV1/2 only. The exhausted-loop decision is recorded (`rediagnosesSpent`, to `DecideLast`). One point off for an invention: `PostmortemHandover` and `PagePostmortem` can end an incident `escalated` after its service was confirmed back. Neither the source nor the owner's answer says so. |
| C4 | 2 | Right: people are `asks`, pages have `after: 15m`, routing is by decision states, agents have prompts, stand-ins and `Write`. No spawn is needed. One point off: "the engineer who acknowledged" is six forms open to both `on-call` and `backup`, though the engine can address one actor. It is a recorded departure. Hierarchy, tiers and prompt context are judged below. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. Faults: `Postmortem` returns `resolved` for a draft; both agents' events are described as "passed the check", which the agent cannot know; `Mitigation`'s outcome says confirmation is approve, but it can also leave by `notMitigated`; `Confirmer`'s and `PostmortemNeeded`'s outcomes ("… is known") name no cell. |
| C6 | 2 | Rules are deterministic, first match wins; `rediagnoses` is bounded at 2, agent rounds at 3, and the unbounded mitigation loop has a person in it. One point off: a rediagnosis that rewrites nothing passes (reproduced on a copy: `PASS rediagnoses-twice` with no file written on attempts 2 and 3). |
| C7 | 3 | All 45 traces (route, visits, children, files, variables, forms) are the same between two fresh copies, ids and times removed: 40 as delivered, 5 with shortened timers. |
| C8 | 3 | 2 `Compile` visits, 1 `Check`, no `Fix` visit. Machine time 330 s without the expert's wait, 2 agent calls, $1.331, 1 question round. How often the writer ran its own `kit/check.mjs` is not logged. |
| C9 | pass | `check.sh <copy> claude real-as-given`: `PASS real-as-given (resolved)`, one call each for `Diagnose` and `Postmortem`. |

## C9: the agents' files

- `diagnosis.md` has the three headings. Its Severity section starts with SEV1, as returned. It says how uncertain the cause is, as the brief asks.
- `postmortem.md` has Alert, Diagnosis and Mitigation, and keeps to its three inputs.
- The real path does not go through the rediagnose loop, so no real agent was tried on it.

## C4: hierarchy, tiers and context

- `Diagnosis`, `Mitigation` and `Report` are real phases with one purpose, a description, an outcome and outputs their leaves write (`diagnosis.md` and `severity`; `mitigationNotes`; `postmortem.md`). `Report` is stretched by a handover decision and a page.
- `confirmation`, `engineerDecision` and `backupPage` are written and never read (`logs/scopes.txt`); they serve only as a record.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Incident/Diagnosis/Diagnose` | normal | medium | yes: judging and writing |
| `Incident/Report/Postmortem` | normal | medium | yes: writing from given facts |

The `Diagnose` prompt of the C9 run:

> ## Where this state sits
>
> - Process Incident — Take an alert from the page through diagnosis and mitigation to its postmortem. Expected outcome: The incident is resolved with its service confirmed back and, for SEV1 and SEV2, postmortem.md drafted; else it is closed as a false alarm or escalated to the engineering manager.
> - Inside Incident › Diagnosis — Diagnose the alert: the assistant does, and the engineer writes the diagnosis when the assistant gives none. Expected outcome: diagnosis.md and severity hold the diagnosis.
>   - variable `acknowledgedBy` = "on-call" — Who acknowledged the page; nobody when the page was turned down.

The context comes from the ancestors' descriptions and inputs. The compiled "What to read" list then repeats the engine's Inputs section.

## Path checks

- Every scripted path pins its route, visits, forms and, where any are set, variables. `check.sh` prints no `AMBIGUOUS` line.
- That hides one case: `trace.mjs check page-backup-escalated.json` passes on the trace of `escalated`, where the backup declines instead of running out of time. The matching checks for `PageHandover` and `PagePostmortem` do tell the two apart.
- `as-given` and `resolved` are the same test. The `pageOnCall#1` form check holds on every path.
- `postmortem.md` is checked for its headings only.

## What the model could not express

- **The one person who acknowledged** (recorded departure): the forms are open to both roles.
- **Separate ends or records for a backup who declines and one who times out** (recorded as a departure): this is the writer's choice, and one end matches the source.
- **"A new diagnosis must differ from the refused one"**: not recorded in `RESULT.md`, only a note in `logs/findings.json`.
- Missing from the library: nothing else the source asks. Paging and handing over to the manager have no outside call, which is recorded as an assumption.

## Findings

The run has no `FRICTION:` lines to quote: it kept no log of the skill's kind.

1. **skill, high.** Compiler: a rediagnosis that changes nothing passes. Diagnose's rule tests only that diagnosis.md has its headings and matches the returned severity, which the refused version already satisfies. Reproduced: with the stand-in writing no file on attempts 2 and 3, rediagnoses-twice still passes, so the engineer gets the same refused file back and both retries are spent. The compiler sees it (logs/findings.json, stale-evidence:Incident.steps[Diagnose]) but files it as a note 'not fixable', and RESULT.md does not mention it.
   - Fix: formalize3/compiler/chart.ts: on a loop back to an agent step, keep the refused file's text in a generated cell and require the new text to differ. formalize3/compiler/findings.ts: drop stale-evidence from NOT_FIXABLE, and print any left over in RESULT.md (compiler/compile.ts).
2. **skill, high.** Compiler: 'the engineer who acknowledged' cannot be expressed. WriteDiagnosis, Decide, DecideLast, Mitigate, EngineerConfirm and WritePostmortem are all addressed to roles on-call and backup, so the engineer who did not acknowledge can decide or confirm. The message only names a role. The engine can do it: ctx.form's `to` with an earlier form's answeredBy (packages/fsm.process/README.md, ctx.form).
   - Fix: formalize3/model.schema.json: a form field naming the earlier form whose answerer must answer (e.g. answeredBy: [PageOnCall, PageBackup]). formalize3/compiler/chart.ts: bind answeredBy at the acknowledgement and open the form with `to` (needs a generated handler, as a chart's addressee may name no actor). Then remove the `also` advice for this case from writer/GUIDE.md.
3. **skill, medium.** Compiler: events are renamed to the end they reach, also for agents. Postmortem's model event `drafted` becomes `resolved`, so the prompt asks the agent to return `resolved` for a draft. The writer's descriptions make it worse: 'The assistant's postmortem passed the check' is given to the agent as the claim it must make before any check ran. RESULT.md still lists the outcome as `drafted`.
   - Fix: formalize3/compiler/model.ts normalizeEvents: keep an agent outcome's own name and map it to the end on the transition or a phase exit. formalize3/writer/GUIDE.md: an agent outcome's description states the fact the agent claims ('postmortem.md drafts the three sections'), never the check's verdict.
4. **skill, medium.** Writer: the owner's answer was stretched. The question covered an engineer who 'turns down the decision or the mitigation'; the model also adds PostmortemHandover and PagePostmortem and ends `escalated` when no one writes the postmortem, although the service is already confirmed back. The assumption records that the backup writes it, not that the incident then ends escalated. Three handover decisions and three pages repeat one pattern.
   - Fix: formalize3/writer/GUIDE.md: apply an answer only to the steps its question names; a new end route needs its own question or assumption. Ask what happens when the postmortem is declined.
5. **skill, medium.** Compiler: page-backup-escalated (a deadline path) checks nothing that shows the deadline. Its checks also pass on the trace of `escalated`, where the backup declines. AMBIGUOUS cannot report it because deadline paths run in a separate copy.
   - Fix: formalize3/compiler/artifacts.ts: give deadline paths a check that the form expired (trace.mjs needs one for form status or an unset variable). formalize3/check.sh: run trace.mjs ambiguous over the merged traces of both copies.
6. **skill, medium.** The skill's check.sh cannot shorten timers. On the delivered folder the 5 deadline paths wait their full 300 s limit and print NOT ENDED, and the check takes over 10 minutes. They pass only through formalize3/compiler/short.ts.
   - Fix: .claude/skills/fsm-process-from-description/scripts/check.sh: run paths that end on a deadline in a copy with shortened timers, as formalize3/check.sh does.
7. **skill, low.** Two form messages are wrong on some routes. PageBackup says 'The on-call engineer did not take this incident' when they did but would not write the diagnosis. Decide says 'The assistant diagnosed' when the engineer wrote it.
   - Fix: formalize3/writer/GUIDE.md: a form reached from several steps must word its message for all of them.
8. **skill, low.** as-given and resolved are the same test: same route, and each one's checks pass on the other's trace. The pageOnCall#1 form check (the alert text) holds on every path.
   - Fix: formalize3/compiler/artifacts.ts: drop a path whose route and checks equal another's; leave out form texts that come only from start parameters.

## Top three changes to the compiler

1. `formalize3/compiler/chart.ts` and `compiler/findings.ts`: require a send-back to change the refused file (C6).
2. `formalize3/model.schema.json` and `compiler/chart.ts`: address a form to whoever answered an earlier one (C4).
3. `formalize3/compiler/model.ts` (`normalizeEvents`) and `writer/GUIDE.md`: keep agents' own event names, described as the fact they claim (C5).
