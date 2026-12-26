# Evaluation: s2-incident-runbook, Formalize v12

**Total: 13 / 24. C9: not run.**

The chart follows the runbook closely and honours the expert's answers. The export cannot be checked by its receiver, though: `check.sh` stops at validation in both fresh copies, and there is no `paths/` folder. Formalize still ended `formalized` with `verified` = true.

## Basis

- No shell was available to me. I read the two supplied reruns (`check-a.txt`, `check-b.txt`), made with the frozen v12 scripts and CLI, and the files.
- `check.sh` stopped before `build`, the layers and any path. So the build was not reproduced, and no path ran.
- The static results quoted under C6 come from the export's own `logs/check/static.txt`, not from a rerun.
- Statements about the current working tree (not the frozen v12) come from reading its source, not from running it.

Paths below are relative to the work folder. `chart` is `processes/IncidentResponse/process.fsm.json`. `formalize/` is `packages/fsm.process/docs/from-description-to-run/formalize/`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 2 | Both copies' `logs/check/validate.txt` hold `valid: IncidentResponse` and two warnings: D5 on `RespondPaging` ("groups states that share no cell (4 cross it)") and D5 on `RespondMitigation` ("shares 1 cells inside and 5 cross it"). Warnings only is a 2 by the rubric. `check.sh` treats them as a stop (`VALIDATE FAILED`), so the build is unproven. |
| C2 Every path runs | 0 | No `paths/` folder. `logs/check/summary.txt:7`: "paths: not generated (validate --strict fails: check.sh would not run the paths)". 0 of the expected ends and loops are covered. |
| C3 Fidelity | 2 | Every stage, decision, person and wait of the source is in the chart. The point is lost on who may answer the pages and on two settings that do nothing (see below). |
| C4 Right primitives | 2 | Forms, data decisions, 15-minute timers and agent prompts with `Write` are right. There are no scripted stand-ins, and one role stands for two people. |
| C5 Goals and events | 2 | Descriptions are imperative and events are one fact each. Several outcomes are true whatever happens (see below). |
| C6 Code | 3 | Tables only, no triggers or handlers. Agent loops are bounded (`rounds.max` 3) and rediagnosis is bounded by `maxRediagnoses`. The export's static check covers 13 table leaves and 1240 cases with no RULE, REACH or DATA finding. Not rerun. |
| C7 Reproducible | 0 | No path ran in either copy, so there are no ends, child counts or files to compare. The two copies do fail identically. |
| C8 Effort | 2 | See "Effort". |
| C9 Real agent | not run | Prompts were judged by reading only. |

## Expectations

| Expectation | Result |
| --- | --- |
| 15-minute deadlines: on-call, backup, then escalated | Met in the chart (`after: { "15m": "unacknowledged" }`, chart:470 and 614). Never exercised. |
| Diagnose and Postmortem agents: prompt, stand-in, `Write` | Partly met. Prompts, outputs and `Write` are there; no stand-ins. |
| Three-way choice; rediagnose loop bounded to 2, exit recorded | Met (chart:794-818; `RESULT.md:113`). |
| Severity routing; postmortem only for SEV1 and SEV2 | Met (`RouteConfirmation`, `RoutePostmortem`). |
| Ends resolved, false alarm, escalated | Met in the chart, plus the engine ends. None is proved by a run. |
| Timeout paths tested, or the omission explained | Not tested, but disclosed: `RESULT.md:68` "The 15-minute windows are not exercised". The timers were not shortened in a test copy. |

## C3: fidelity

- **Either engineer can answer either page.** The Cast joins the two people into one role, `on-call engineer / backup engineer`. The on-call form is addressed to that role (chart:447-451), and its rule always sets `acknowledgedBy` to "on-call engineer" (chart:479). If the backup answers the first form, the wrong person is recorded and later forms name them wrongly.
- **Two settings do nothing.** `process.json:16-25` offers `ackWindowMs` and `backupAckWindowMs`, but the timers are the literal `15m`. `RESULT.md:176-177` admits it.
- **A paging failure tells nobody.** If `PageOnCall` fails its check three times, the run ends `checkFailed` (chart:281-283 and 105-107). It neither tries the backup nor escalates. This was not asked, and `RESULT.md` does not raise it as an open choice.

## C4: hierarchy, tiers and context

**Composites.** `RespondPaging` and `RespondMitigation` each have one clear purpose, a description, an outcome and declared outputs that their leaves write. As phases they are reasonable. Two weaknesses:
- `RespondPaging` also hands up `rediagnoseCount`, a counter for a later stage that has nothing to do with paging.
- The root repeats cells its composites already declare (`acknowledgedBy`, `mitigationNotes`).

**Tier and effort.** All five agent states have both, and none names a vendor's model.

| Agent state | Tier | Effort | Source | Fit |
| --- | --- | --- | --- | --- |
| `PageOnCall` | small | low | own | Good: one message through a tool |
| `PageBackup` | small | low | own | Good |
| `Escalate` | small | low | own | Acceptable: a short summary from given data |
| `Diagnose` | normal | medium | root | Good: judgment and writing |
| `DraftPostmortem` | normal | medium | root | Good: writing from given sources |

**Context.** No run of this library exists, so there is no "Where this state sits" section to quote. By reading, each agent state declares every input its prompt names, and the root's description gives the overall goal. The prompts add no hand-written background beyond the task. The literal "within 15 minutes" in `PageOnCall.md:5` and `PageBackup.md:6` matches the timer but not the parameters.

**Path checks.** There are none to judge.

## C5: outcomes that prove nothing

- `RespondPaging`: "An engineer has acknowledged the page, else neither engineer did." (chart:239)
- `AcknowledgeOnCall` and `AcknowledgeBackup`: "has acknowledged the page, else the page stays unacknowledged" (chart:417, 561)

Each is true on every route. `RespondMitigation`'s outcome ("The service is confirmed back…") has the opposite problem: it is false on its `declined` exit.

## Effort (C8)

- Machine time 916 s (wall 943 s, 26 s waiting on the expert), 17 agent calls, $4.60.
- Two Validate rounds, one Check, one Verify.
- Three reworks in the history (`metrics.json` counts 2 rework calls):
  1. Gaps sent States back over the `pager` role (about 59 s).
  2. `WritePhase` was sent back by a faulty check (about 68 s). See finding 4.
  3. Validate sent the design back (about 125 s). This one paid off: the static check went from 7 errors and 8/16 states reached to 2 errors and 16/16.
- The two D5 warnings were contested in that last round and never fixed.

## Expert answers

No answer was overridden. Seven are honoured in full and one in its route only.

| Answer | Honoured |
| --- | --- |
| `outside:alert-intake`: handed to the run | Yes, parameter `alert` |
| `outside:paging-channel`: agent with a command-line tool | Yes, parameter `pagingTool`, `Bash` |
| `states:decline:PageOnCall`: move on at once | Yes (chart:301-304, 346-348, 100-102) |
| `states:bound:Diagnose`: 3 | Yes |
| `states:exhausted:Decide`: rediagnose no longer offered | **Partly.** The third rediagnosis is refused, but the form still lists `rediagnose` (chart:779-783) |
| `states:decline-after:Decide`: escalated | Yes, from all four forms |
| `states:not-back:ConfirmByCommander`: back to mitigation | Yes, from both confirmations |
| `states:bound:DraftPostmortem`: 3 | Yes |

## Top three changes to Formalize

1. **Take the verdict from the check the receiver runs.** File: `formalize/processes/Formalize/triggers/formalize.ts`, `Verify`. In v12 it filed the D5 errors and "paths: not generated" as advisories and returned `verified: true`, although `logs/check/exit.txt` held `1`. This cost C2 and C7. The working tree's v1.3 already does this: it requires exit code 0 and a passing path for each end. Confirm it by rerunning this scenario.
2. **Use one D5 rule everywhere.** The current validator counts a composite's declared `outputs` as data it hides (`packages/fsm.process/src/definitions/scopes.ts:878-904`), and the skill's `reference/chart.md:9` agrees. Formalize does not:
   - `processes/Detail/prompts/WritePhase.md:77` and `processes/Formalize/prompts/Plan.md:23,28` leave outputs out of the test;
   - `wouldFailD5` (`processes/Formalize/lib/merge.ts:469-483`) ignores them;
   - the send-back texts (`triggers/formalize.ts:646`, `processes/Detail/triggers/detail.ts:82`) advise only "declare in cells", which does not help here because `RespondPaging` already declares its cell.

   By my reading, both composites here would pass the current validator: paging would have 2 of its 4 crossing cells left, mitigation 3 of 5. This needs a run to confirm.
3. **Keep two people as two roles.** `processes/Cast/prompts/ListRoles.md:12` still says "Alternatives for one act share a role, named with a slash", while `Plan.md:23` now says never to join them. Plan must use the Cast's names, so the Cast wins. Change `ListRoles.md` and the matching line in `DESIGN.md:80`.

## Findings

1. **engine, high.** Formalize's `Verify` marked a library verified while its own check exited 1. Fix: change 1 above, already in the working tree.
2. **engine, high.** Formalize's D5 guidance disagrees with the validator and the skill. Fix: change 2 above.
3. **engine, high.** The Cast prompt joins two people into one role. Fix: change 3 above.
4. **engine, medium.** Formalize's role check refuses a valid Cast role. `roleNames` (`processes/Detail/lib/checks.ts:20-21`, and the copy in `processes/Formalize/lib/checks.ts`) splits names on `/`, so the full name never matches. The run was sent back with: `sender "on-call engineer / backup engineer" is neither a Cast role nor one of (check) …`. The bug is still in the working tree's `Detail` copy. Fix: add each full name to the set beside its parts.
5. **engine, medium.** Nothing refuses a parameter the library never uses. Fix: in Validate's lint (`triggers/formalize.ts`), refuse a manifest parameter that no expression, text, input or prompt reads. Also have `WritePhase.md:88`, which asks for "the window a parameter", say what to do when `after` takes only a literal: drop the parameter.
6. **engine, medium.** A choice that is no longer allowed stays on the form. Fix: in `WritePhase.md` (Form leaf), say that a choice withdrawn at a bound gets a second form state without it, reached by a decision on the counter, instead of a departure.
7. **engine, low.** Outcomes of the form "X, else not X" pass every check. Fix: refuse them in the text lint, and ask for the recorded fact instead ("`acknowledgedBy` names the engineer who acknowledged").
8. **skill, medium.** `reference/chart.md` (Ends, Engine events) does not say what to do when the failing agent step is itself the notification. Fix: add that a failed page or message goes to the next person or the escalation, or is asked, before it may end the run.

There are no `FRICTION:` lines to quote, because this export has no `LOG.md`.
