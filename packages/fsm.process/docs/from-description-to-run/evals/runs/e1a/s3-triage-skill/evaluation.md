# Evaluation: s3-triage-skill, e1a (Formalize3)

**Total 23/24. C9: pass.** Everything was rerun with a frozen copy of the skill's scripts: two fresh scripted copies (a, b), one real-agent copy (c9), and two real-agent probes of the evaluator's own (x1, x2). In the targets below, `skill` means the Formalize3 compiler, its schema or its writer's guide.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: Triage`, no warning, exit 0. `cli build`: exit 0. (check.sh's own lint has one warning, counted under C5.) |
| C2 | 3 | 91 of 91 scripted paths PASS on both copies. Expected ends: readyForAgent (with a brief: `as-given`), readyForHuman, wontfix (three kinds), needsInfo; also needsTriage and the grilling loop. No path has a PR (finding 2); the expectations accept the PR as a branch of the prompts. |
| C3 | 3 | Conflicting states are asked first, then context with both checks, recommendation, direction, verification, grilling, five outcomes, the quick override with its brief question, the unusual-transition question, both lists, the missing mapping. needs-info ends the run; a new run reads the reply (`reporterReplied`) and treats the move on as usual, which is recorded as an assumption. The added ends (notTriage, itemNotFound, nothingToDo, stopped) are marked assumed or engine. Small gap: two category labels on one item are not flagged. |
| C4 | 3 | See below. |
| C5 | 2 | Descriptions are imperative and outcomes name cells. But the root outcome is false at `cancelled` and `nothingToDo` (finding 3), `rejectionRecorded` claims an unchecked record (finding 5), and check.sh flags `contextGathered` for joining two facts. |
| C6 | 3 | No handler code, only CEL tables: `cases: ok (47 table leaves, 44673 cases)`, `routes: ok (152 pairs)`. Agent retries are bounded at 3; the grilling loop passes through a person. |
| C7 | 3 | The 91 traces (end, route, visits, children, files, variables, forms) are identical between a and b once run ids, times and folder names are masked. No children in either. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 1 question round (7 answers), 589 s of machine time without the expert's wait, $2.54, no dead end. Checks the writer ran inside its one 495 s `Model` call are not logged, so they are not counted. |
| C9 | pass | `real-as-given` ended `readyForAgent` as expected, in 1 min 25 s. |

## C4 in detail

- People are `asks` (7 forms), decisions are tables, agents have the tools they need, effects on the tracker are drafted first and read back after. No simultaneous work and no wait in the source, so no children and no timers.
- Composites: `Look`, `Examine` and `ApplyOutcome` are real phases, each with one purpose, a description, an outcome and declared outputs that its leaves write. In e0a the last of these had been dissolved; here it stands.
- Weak spots, not scored: duplicated tracker steps and 18 Stopped leaves (finding 8).

| Agent states | tier / effort | judgement |
| --- | --- | --- |
| ReadRequest, ListReady, Apply, KeepInTriage, CloseItem, CloseEnhancement | small / low | fits: classifying by clear rules, listing, copying to the tracker |
| ListAttention, ReadItem | small / medium | fits: extraction with a few judgements (external, replied since) |
| Gather, Verify, Grill | normal / high | fits: exploring code, reproducing, questioning |
| DraftBrief, DraftHumanBrief, DraftNotes, DraftProgress, DraftImplemented, DraftBugRejection, DraftEnhancementRejection | normal / medium | fits: writing against rules |

"Where this state sits", from `agent.ReadItem.1.json` of the C9 run:

> - Process Triage — Take the maintainer's triage request to what they asked for: an overview of the tracker, or one issue or PR moved to its triage state. Expected outcome: The issue or PR carries one category role and one state role with the comment its state needs, or overview.md holds the list asked for; else notice says why not.
> - Inside Triage › Look — Read the item and settle which one state it stands in. Expected outcome: item.md holds the item and currentState its one present state.

The context comes from the ancestors and the inputs, not from hand-written text.

## Real agents

- **C9 (c9).** Six agent states ran. Their files meet the outcomes: item.md has the issue; context.md has both checks and where they looked; verification.md has the commands, the output and the code path (`src/export.js:4`); comment.md opens with the disclaimer and is a full agent brief. The fake's log shows the comment posted, the labels set and read back.
- **Probe x2, grilling (evaluator's path).** PASS, `readyForAgent`, one round of questions. GLOSSARY.md was updated in the repository.
- **Probe x1, "Move #42 to wontfix", rejected enhancement (evaluator's path).** FAIL: expected `wontfix`, got `stopped`. The process was right to stop; the fake shows only `bug` (finding 1). The knowledge-base file and the comment were written, and the notice says what the tracker already holds.

## Path checks

Each generated path pins its route, its visits and its final variables, so paths with the same end are kept apart (no AMBIGUOUS line). The checks on comment.md are vacuous (finding 4). Six re-ask pairs have no path (`unproved`: a form answer refused and asked again).

## What the model could not express

- **Declared departure:** "The maintainer can override at any time" holds only at forms, not during an agent's work.
- **Assumed:** repository edits stay uncommitted; a reporter's reply is picked up by a new run, not waited for.
- **Not declared, and missing:** nothing exercises a PR; no check that the knowledge-base file exists; conflicting category labels are not flagged.

## Top three changes

1. `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`: a fake's read-back must be able to show every value the process can write (finding 1).
2. `formalize3/compiler/completeness.ts`: report each end at which the root's outcome does not hold, and "and"-joined events. This is the point lost under C5 (findings 3 and 9).
3. `formalize3/compiler/routes.ts`: a path per value of an enum that agents branch on, so the PR delta is run (finding 2).

## Findings

1. **skill, high.** The fake tracker cannot confirm any triage of an enhancement. Every read-back of #42 after a write hard-codes the label bug (fixtures/.server/gh.json, the `issue view 42` responses under wontfix42, closed42, agent42, human42, info42, triage42). A real-agent probe of the rejected-enhancement route did all its work, then ended `stopped` instead of `wontfix`: "after `gh issue edit` reported success, the tracker still showed a `bug` label and no `enhancement` label". The 91 scripted paths cannot see it, since stand-ins never call the fake.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (the `fake` paragraph, line 81): the read-back shows the values sent, for every value of a role the write takes. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: for each outcome check comparing a returned value with an enum cell (outputs.appliedCategory == vars.category), report enum values that no read-back response of the fake shows.
2. **skill, high.** The PR delta is in the prompts but never exercised: itemKind is `issue` in all 206 stand-in rows that give it, no path or case contains "PR", and the fake answers `pr view 42` with "Could not resolve to a PullRequest" and `pr list` with [].
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: one path per value of an enum cell that agents read (itemKind). packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report an enum value that no example gives. packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: ask for an example and a fake item for each.
3. **skill, medium.** The root outcome is false on two kinds of end. It says "else notice says why not", but notice is unset at `cancelled` (cancelled, direct-cancelled, settle-cancelled traces) and `nothingToDo` (nothing-to-do, list-ready-nothing-to-do traces).
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: where the root's outcome names a cell for the other ends, report each end whose routes never set it. In this model: `set` notice on the declines and on nothingWaiting/noneReady.
4. **skill, medium.** File checks on comment.md tell nothing about which comment it is. Every path that checks the file pins only the disclaimer line (33 paths, over all seven drafters), so any drafter's comment passes. The routes do keep the paths apart, and check.sh prints no AMBIGUOUS line.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts lines 928-936: for a file without cell headings, pin the literals the outcome's own check tests (hasHeading "Agent Brief", "Why a human", the needs-info template lines), not the stand-in's first line.
5. **skill, medium.** `rejectionRecorded` claims a record that no check looks for: it tests only that outOfScopeFile starts with .out-of-scope/ and is linked. In the scripted path draft-enhancement-rejection-revised the end is `wontfix` while .out-of-scope/ holds only dark-mode.md. The real agent did write its file.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md ("Facts only an outside system shows"): a file written outside the run is read back by the next step, which returns what it found; here CloseEnhancement would confirm the file before posting the link.
6. **engine, medium.** Every agent prompt says "Change no other file: other changes are not kept.", also for Grill (told to update GLOSSARY.md and the ADRs) and DraftEnhancementRejection (told to write .out-of-scope/). Both real agents made their edits all the same, and the edits were kept, so the sentence is wrong there and a stricter reader could skip the work.
   *Fix:* packages/fsm.process/src/agents/prompt.ts:106: limit it to the run's own folder ("In this folder, change no other file").
7. **skill, low.** All 92 paths start from "Let's look at #42", also those where ReadRequest returns overrideAsked, attentionAsked, readyAsked or notTriage; and item.md says "Labels: none" in paths whose stateRoles is [ready-for-human]. The stand-ins contradict their own inputs.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: take the request from an example on each ReadRequest outcome. packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json and writer/GUIDE.md: let an outcome's example set a parameter.
8. **skill, low.** KeepInTriage repeats Apply, and CloseEnhancement repeats CloseItem (the same work and checks, with one reference more). 18 of the 47 leaves are <Agent>Stopped decisions that differ only in a string.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts: one Stopped leaf per level, with the step's name in a cell. packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: one step per effect on the outside system.
9. **skill, low.** check.sh warns that Gather.contextGathered joins two facts ("found no existing implementation and recommended a state"); the compiler let it through.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts near line 531: apply the same rule to "and" as to "or".

There are no `FRICTION:` lines to quote: LOG.md is written by the driver.
