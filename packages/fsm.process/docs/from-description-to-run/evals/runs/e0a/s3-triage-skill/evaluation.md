# Evaluation: s3-triage-skill, e0a (Formalize3)

**Total 22/24. C9: pass.** Rerun with a frozen copy of the skill's scripts: two fresh scripted copies (a, b), one real-agent copy (c), and one copy with a probe path of the evaluator's (d). In the targets below, `skill` means the Formalize3 compiler, its schema or its writer's guide.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies, with no VALIDATE WARNINGS line. |
| C2 | 3 | 103 of 103 scripted paths PASS on both copies (`rc=0`). Every expected end has a path: readyForAgent 16 (plus the real path), readyForHuman 2, wontfix 12, needsInfo 3. The grilling loop has one too (`answer-round-answered`). No path has a PR (finding 2). |
| C3 | 2 | Conflicts, recommendation, verification, grilling, the three kinds of wontfix, the quick override, the missing mapping and prior notes are all in the chart. One point off: "`needs-info` returns to `needs-triage` once the reporter replies" is put out of scope for a reason the rubric does not accept. The comment on a quick override comes from the owner's answer (`override-comment`), so it is not an invention. |
| C4 | 2 | People are `asks`, data decisions are CEL tables, agents have the tools they need, and tracker changes are read back before an end. One point off for the hierarchy: the drafting phase was dissolved (finding 1), and `KeepInTriage` repeats `ApplyRole`. |
| C5 | 3 | Descriptions are imperative, event descriptions name one fact, and each composite's outcome is written by its leaves. Weak spot: the root outcome ends "else the end says why not", which is hard to falsify. |
| C6 | 3 | No handler code: CEL tables only, `cases: ok (59 table leaves, 30774 cases)`. Agent retries are bounded at 3. Probe: five grilling rounds in a row still end `readyForAgent`, so that bound does not cut off a person's loop. `ApplyRole` posts "unless it is there already". |
| C7 | 3 | The 103 traces of a and b (end, steps, visits, children, files, variables) are identical once the copy's own path is normalised. No path has children. |
| C8 | 3 | `LOG.md`: 2 Compile, 1 Check, no dead end, 645 s of machine time, $2.83, 2 agent calls, 1 question round. The checks the writer ran inside its own calls are not counted in the log. |
| C9 | pass | `real-as-given` ended `readyForAgent`, as expected, in 68 s with 7 real agent calls. |

## C9: what the agents wrote

- `verification.md` reproduces the bug (5 instead of 15) and names `cartTotal` in `src/cart.js`, as the outcome asks.
- `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md: category, summary, behaviours, acceptance criteria, out of scope.
- The fake tracker's log shows one `issue comment`, one `issue edit` adding `bug` and `ready-for-agent`, then a read-back.
- Not run by a real agent: BriefHuman, CloseWontfix, DraftExplanation, DraftImplemented, DraftNotes, DraftProgress, FindAttention, GrillRound, KeepInTriage, ListItems, OverrideBrief, OverrideNotes, RecordRejection.

## Hierarchy and context (C4)

Attention, ItemState, Evaluate, Verification (holding Grilling) and Move are real phases, each with a description, an outcome and declared outputs. The section the engine gave Verify (copy a, `as-given`, `agent.Verify.1.json`):

> - Process Triage — Take the maintainer's triage request: list what needs attention, or move one issue or external PR through the triage roles. […]
> - Inside Triage › Verification — Check the claim, have the request grilled if needed, and have the maintainer settle the outcome. Expected outcome: claimVerdict holds what the check found, settledOutcome what the maintainer settled on it.
>   - variable `currentState` = "unlabeled" […]

The drafters and `ApplyRole` sit directly under the root, so they have only the first of those lines.

## Tiers and efforts (C4)

All fit the work. Every agent state has both, and none names a vendor's model.

| tier, effort | states |
| --- | --- |
| small, low | Interpret, FindAttention, ListItems, ReadItem, ApplyRole, KeepInTriage, CloseWontfix |
| normal, medium | Gather, Recommend, Verify, BriefAgent, BriefHuman, DraftNotes, DraftProgress, DraftImplemented, DraftExplanation, RecordRejection, OverrideNotes, OverrideBrief |
| big, high | GrillRound |

## Expectations

| expectation | result |
| --- | --- |
| Roles as ends or decisions, not a copy of the labels as states | Met. |
| Agent work and people's decisions | Met, except that the reporter's answer is left to the next run. |
| Tracker modelled, disclaimer kept, gap recorded | Met: `gh` through Bash with a fake, and the disclaimer checked by rule. |
| PR branch | Met as the variable `itemKind` and in the prompts; never run. |
| Ends | Met. |

## Findings

There is no skill session, so there are no `FRICTION:` lines; the writer's words are quoted from `LOG.md`.

1. **skill, high.** The composite of the source's step 5 ("Apply the outcome") was in the model (phase Drafting: Outcome and seven drafters) and the compiler removed it: "dissolved into its parent: it shares 3 cell(s) inside while 9 cross it" (RESULT.md:129). The root is left with 39 children, 34 of them leaves, and every drafting agent loses its stage's description and outcome in "Where this state sits".
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts, prunePhases (line 1252): keep a phase that quotes a stage of the source and whose steps write one common result (comment.md here), whatever its contract; or make the dissolution a finding the writer must answer, not a note.
2. **skill, high.** The PR delta is never exercised. All 87 stand-in rows with itemKind say issue, no path has itemKind PR, and fixtures/.server/gh.json answers `pr view 42` with "Could not resolve to a PullRequest" and `pr list` with []. The source states PR rules for reading, verifying, recommending and both briefs.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: add one path per value of an enum cell that agents' briefs branch on (itemKind). packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: ask for an example and a fake item per such value. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report an enum value no example gives.
3. **skill, medium.** needs-info returning to needs-triage once the reporter replies is put out of scope because "it follows the needsInfo end". That is a transition of the source, not something of the source's runtime. The next run does find the reply (FindAttention, reporterReplied) but never sets the needs-triage role for it.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md, outOfScope: allow only what exists for the source's own runtime; a transition the source states is a wait, a step on re-entry, or a departure.
4. **skill, medium.** GrillRound tells the agent to call the skills "grilling" and "domain-modeling". Nothing provides them, the prompt does not say what to do without them, and RESULT.md reports Departures: None.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json: a role or resource kind for a named external skill. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: a step with the Skill tool needs that resource and a fallback in its brief; list it in RESULT.md.
5. **skill, medium.** The chart was bent to suit the path generator. The writer's log says "getting the last generated paths to replay, so I'm giving `needs-triage` its own apply step": KeepInTriage repeats ApplyRole's work. Even so, 24 paths were dropped, 22 of them because of which ending the ApplyRole or ConfirmDraft stand-in could give. Among them are the variants of ConfirmDraft's edit or drop of the comment.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts and simulate.ts: before planning a route's end, solve the guard of an agent outcome over cells already set (settledOutcome == "needs-info") as decisions' branches are solved.
6. **skill, low.** 20 of the 59 leaves are <Agent>Stopped decisions that differ only in one string.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts: one shared Stopped leaf per level, with the step's name in the cell.
7. **skill, low.** Path checks: comment.md is checked only for the disclaimer on the brief paths, which any drafter's comment passes. All 104 paths start from "Let's look at #42", also the 33 whose Interpret returns move. Routes and final variables do keep the paths apart, and check.sh prints no AMBIGUOUS line.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/simulate.ts: check the heading that the drafter's own rule names ("Agent Brief", "Why not an agent"). packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: take a request example per Interpret outcome.
8. **skill, low.** RESULT.md says of the reference docs "No fake: the agents' outputs record what would be sent", but fixtures/skill holds both documents and the paths pass that folder as docsPath.
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/compile.ts:741: name the folder fixture when a resource has one.
9. **skill, low.** Each agent prompt lists its inputs twice: the engine's "## Inputs" and the compiler's "## What to read".
   - Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts:56: leave out What to read, keeping only the notes on absent inputs.

## What the model could not express

RESULT.md says "Departures: None". The evaluator found these:

- Waiting for the reporter's reply, and the move back to `needs-triage`: declared out of scope.
- The external skills "grilling" and "domain-modeling": named in a prompt, provided by nothing, not declared.
- An agent outcome that depends on an already settled value cannot be planned reliably by the path generator, hence `KeepInTriage`.
- The PR variant of the item is in the model, but not in its examples or fakes.

## Top three changes

1. `packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts` (`prunePhases`): keep a phase that is a stage of the source and makes one result. Raises C4.
2. `packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md` (`outOfScope`), with a check in `compiler/completeness.ts`: a transition the source states cannot be put out of scope. Raises C3.
3. `packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts` and `simulate.ts`: solve agent outcomes' guards over settled cells, and make a path per value of an enum such as `itemKind`. Removes the duplicated apply step (C4) and covers PRs (C2's evidence).
