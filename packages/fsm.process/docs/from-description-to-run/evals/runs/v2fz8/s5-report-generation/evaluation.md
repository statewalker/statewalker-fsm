# Evaluation: s5-report-generation, library exported by Formalize v2

Total: **21 / 24**. C9: **not run**.

Scope of the evidence: the reruns (two fresh copies, `a` and `b`) were made for the evaluator; I read their outputs and did not run the check script myself. File references are to the work folder unless a path is given. `TR` is `library/TechnicalReport/process.fsm.json`, `WS` is `library/WriteOneSection/process.fsm.json`.

## Layout

| Skill's layout | Here |
| --- | --- |
| `MAPPING.md` | `mapping.md`: a `Step / States / Paths` table only |
| `RESULT.md` | `report.md` |
| `processes/` | `library/` (the check needs a `processes` link to it) |
| `paths/` | `paths/`, 15 files |
| `LOG.md` | none; `logs/metrics.json` and `logs/formalize-history.txt` stand in |

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | Frozen script: `valid: TechnicalReport, WriteOneSection` with no warnings, both built (`a` and `b` `logs/check/validate.txt`, `build.txt`; same bundle hashes). The current repository script differs, see below. |
| C2 | 3 | 15 of 15 paths PASS on both copies, `exit 0`, no `AMBIGUOUS` line. Every expected path is there (table below). |
| C3 | 3 | All five stages, both approvals, the parallel sections, the two-round bound, the kept notes and both ends are in the chart. What the source does not say (retries, the person who steps in) comes from the expert's q8 and q10 answers. |
| C4 | 2 | Right primitives throughout; the composites' declared data is incomplete and one composite groups a single state (below). |
| C5 | 2 | Descriptions are imperatives, outcomes are checkable, events name one fact. The goals step is missing: `mapping.md` has no goals, no events and no link from a composite's outcome to the children producing it. The frozen lint says `MAPPING.md Goals: TechnicalReport can end on approved, abandoned, which Goals does not name`. |
| C6 | 3 | Rules are ordered tables with one event each; no handler code beyond the engine's fixed stand-in player. Spawn keys are fixed per visit: `"section-" + position + "-r" + state.visit` (TR:1308). Loops without a person are bounded: `maxRetries` 3, `maxFixRounds` 2 (WS:10-13). Counters are set together with the event that leaves the state. |
| C7 | 3 | All 15 `*.trace.json` (end, steps, visits, child count, files, variables, forms) are identical between `a` and `b`; only the console `.txt` files differ. The one I diffed (`rework-new-rounds`) differs in run ids and progress snapshots. Four `report.md` pairs diffed directly are equal. |
| C8 | 2 | Two validate rounds and no dead end, but one send-back repeated seven agent calls for a missing path (below). |
| C9 | not run | No real-agent rerun was made. Prompts judged by reading. |

### C2: expected paths

| Expected | Path | What pins it |
| --- | --- | --- |
| Happy path | `approved` | visit counts, no appendix |
| Outline sent back | `outline-revisions` | `ReviseOutline: 4`, the last comment in the report |
| Two fix rounds | `notes-after-last-round`, `rework-new-rounds` | appendix holds check 3 and not check 2; `ReviseSection: 2` in the first run and again in the rework |
| Final changes to one section | `changes-repeated` | `ChangeSection: 1`, `DraftSection: 0` in `root.3`; first and last change in the text |
| Cancel at the outline | `cancelled-outline` | no `report.md`, `WriteSections: 0` |
| Cancel at the final approval | `cancelled-final` | `WriteSections: 1`, `AwaitFinalDecision: 1` |

No check is vacuous. Three are thin:

- `brief-refused` counts five visits but never checks the refusal messages, so a wrong reason would pass.
- `changes-repeated` does not pin the number of children. "Only the named section runs again" is visible in the trace, not asserted.
- No path declines the outline or the final form, though the chart sends both declines to `Abandoned`. `report.md` admits this.

### C4: primitives and hierarchy

Good:

- One `WriteOneSection` child per section, spawned together. Each child hands back `sections/<position>.json` in shared data (WS:1073-1079), and the parent joins them in outline order (TR:1401-1418).
- The requester and the person who steps in are `asks`; decisions are rule tables; the report is joined by a rule-driven write, not by an agent.
- `Brief`, `Outline`, `Sections` and `Assemble` are real phases with a description, an outcome and outputs.

Gaps:

- `Assemble` declares `brief`, `approvedOutline` and `acceptedSections` as inputs (TR:1427-1459), but its leaf `JoinReport` also reads `remainingNotes` (TR:1892).
- `Sections` declares `brief` and `approvedOutline` (TR:1119-1147), but `SelectSections` also reads `requestedChanges` and `acceptedSections` (TR:1193-1200).
- `retriesUsed`, `failedStep` and `failureReason` are shared by many states and declared at no composite.
- `AwaitOutlineDecision` initialises `requestedChanges` and `acceptedSections`, which belong to later phases (TR:830-832).
- `FinalApproval` wraps one state.

Agent states: all eight have `tier: normal` and `effort: medium`, set on the state, with no vendor model.

| State | Work | Fit |
| --- | --- | --- |
| ProposeOutline, ReviseOutline | write an outline to rules | fits |
| WriteIntroduction, WriteConclusion | write from given sections | fits |
| DraftSection, ChangeSection, ReviseSection | write to bullet points and a fix list | fits |
| ReviewSection | judge against bullet points and audience | fits |

Context comes from the ancestors. From `a/.home/notes-after-last-round/…/root.1/jobs/agent.ReviewSection.3.json`:

> ## Where this state sits
>
> - Part of the process TechnicalReport — Write a technical report asked for by a requester: a brief, an approved outline, sections written and reviewed at the same time, one assembled report, a final approval. Expected outcome: report.md holds the approved report; or the report is abandoned because the requester cancelled at the outline or at the final approval.
> - Started by its state TechnicalReport › Sections › WriteSections — Bring each section of sectionsToRun to accepted, all at the same time, and wait for all of them. A section that waits for a person does not stop the others. Expected outcome: Every section that was run is accepted.
> - Process WriteOneSection — Bring one section of the report to accepted: its writer drafts it, or changes the existing text as the requester asked; a reviewer checks it; the writer revises, for at most two rounds of fixes. Expected outcome: The section is accepted: its text and the reviewer's notes that remain are handed back.

The prompts are short and add only the task. Two weaknesses, from reading alone:

- After a person steps in, the next prompt says only "A person says the cause is removed: do the work again." (`agent.DraftSection.5.json`). The reason of the last failure is in `failureReason`, but no agent state takes it as input, so incomplete work is retried without saying what was lacking.
- `ReviewSection.md` tells the reviewer to check "as usual" when a change was requested. That follows the source, but nobody checks that the requested change was made, and a reviewer may list as a fault something the requester asked for.

### C8: effort

- Wall time 1891 s, 33 s of it waiting on the expert, so 1858 s of machine time (about 31 minutes). Cost $12.31.
- 31 agent calls, 9 of them repeats: 2 for the second question round, 7 for the send-back.
- `CheckCoverage` returned `pathMissing` at 14:44:27; the second proof ended at 14:50:26. That is about 6 minutes, 19% of the machine time.
- The send-back entered at `WriteLibrary` (opus, high effort) although the fault was a missing path. The history cuts the reason. `requester-waits.json` and the README section "The requester does not answer" suggest it was q9.

By the letter of the rubric (two validate attempts, no dead end) this could be a 3. I scored 2 because the brief for this evaluation counts repeated agent calls as reworks.

## The current repository scripts

`check-a.txt` stops at `VALIDATE FAILED`, `exit 1`: 5 `D1` and 4 `D5` warnings in `TechnicalReport` and 1 `D1` in `WriteOneSection`, 10 in all. No path was run.

- `D1`: shared cells not declared at the scope that holds them. It is right about the gaps listed under C4.
- `D5`: `Outline`, `Sections` and `Assemble` share fewer cells inside than cross their border, and `FinalApproval` groups states that share none. The last is a fair point. The first three are phases of the source, and I would keep them.

These rules are newer than the snapshot the run used, so they cost nothing under C1. Under the current scripts C1 would be 2 (warnings only), and C2 and C7 could not be scored from this output.

## Expert answers

All ten are honoured; none is overridden.

| Answer | In the library |
| --- | --- |
| q1 no limit on outline revisions | no counter; four send-backs in `outline-revisions` |
| q2 no limit on final changes | no counter; four rounds in `changes-repeated` |
| q3 one last check, its notes kept, no third round | `fixRoundsUsedUp` (WS:686-692); check 3 in the appendix |
| q4 two new rounds on rework | each child starts at 0; `rework-new-rounds` |
| q5 change the existing text | `ChangeSection`; `DraftSection: 0` in the rework |
| q6 title, introduction, conclusion cannot be changed | numbered sections only (TR:2109); `title-change-refused` |
| q7 1 to 8 questions, asked again without limit | `CheckBrief`; `brief-refused` |
| q8 three more tries, then a person | `maxRetries` 3; the four `*-fails*` paths and `section-work-fails` |
| q9 no time limit | no timer anywhere; `report.md` says a scripted run cannot prove it |
| q10 try again from the failed step | the `*Resumed` events with `retriesUsed` back to 0 |

The form suggested a limit of 3, or abandonment, for q1, q2, q7 and q8. The expert refused each, and the library followed the expert.

## Findings

1. **skill, high: the mapping has no goals and no events, and its lint is not acted on.** `mapping.md` maps steps to states and paths only. The frozen check printed `MAPPING.md: missing or empty` and the Goals line in the run's own `logs/check/summary.txt`, yet `report.md` says "Failing checks: none". Fix: `Formalize/prompts/WriteReport.md` should write `MAPPING.md` in the skill's shape, with the goals and every state and event, then run `check.sh --mapping` and report its lines.
2. **skill, medium: composites do not declare the data that crosses them.** See C4 and the 6 `D1` warnings. Fix: `DesignPhaseInside/prompts/DrawPhaseInside.md` should return each phase's inputs, outputs and shared cells, and `Formalize/prompts/WriteLibrary.md` should copy them to the composite and compare them with what its leaves read.
3. **skill, medium: a missing path sends the run back to the library writer.** Fix: in `Formalize/process.fsm.json`, give `pathMissing` its own way to `WritePaths`, which may already add stand-in rows, and rerun only the path run and the coverage check.
4. **skill, medium: a retry after a person steps in loses the reason of the failure.** Fix: in `Formalize/prompts/WriteLibrary.md`, ask that a resumed agent state receive the last failure reason, as an input or in the event's `reason`.
5. **skill, low: some paths count visits without checking what makes them distinct.** `brief-refused` ignores the messages, `changes-repeated` the child count, and no path declines a form. Fix: `Formalize/prompts/WritePaths.md` should ask for the message, file or child count the rule is about, and one decline per form where a decline ends the process.
6. **engine, low: the check exits 0 with the mapping missing.** The lint is only a warning, so an automated caller that reads the exit code never sees it. Fix: a distinct exit code or a summary line.
7. **scenario, low: the expectations do not cover an agent that fails.** Five of the 15 paths test it. Fix: say in `expectations.md` that retries and a person stepping in are allowed when the expert asked for them.

There are no `FRICTION:` lines to quote, since there is no `LOG.md`.

## Top three changes to Formalize v2

1. `Formalize/prompts/WriteReport.md`: write the full mapping (goals, states, events) and act on its lint. This is what held C5 at 2.
2. `DesignPhaseInside/prompts/DrawPhaseInside.md`, with a check in `Formalize/prompts/WriteLibrary.md`: declare inputs, outputs and shared cells for each composite. This is what held C4 at 2, and it clears the `D1` warnings.
3. `Formalize/process.fsm.json` (`CheckCoverage`, `SendBackFault`, `WriteFiles`): route `pathMissing` to `WritePaths`. This is what held C8 at 2.
