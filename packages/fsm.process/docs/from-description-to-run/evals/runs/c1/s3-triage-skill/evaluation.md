# Evaluation: s3-triage-skill, run c1 (Formalize3)

Total **21 / 24**, C9 **pass**. Everything below was rerun on fresh copies (`a`, `b` scripted; `c`, `d`, `e` with real agents) with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on every copy; `logs/check/validate.txt` holds only `valid: Triage`. |
| C2 | 2 | 83 of 83 scripted paths PASS on both copies. All four expected ends run: `readyForAgent` with a brief, `readyForHuman`, `wontfix`, `needsInfo`; the grilling loop runs too. The expected needs-info return loop has no path: no path and no row of `cases.json` has `reporterReplied` true. Also without a scripted path: a pull request (`prRead`), a pick from the list, a rejected enhancement, a rejected bug (check.sh's `unproved` line: 12 of 158 pairs). |
| C3 | 3 | Every stage, decision and form of the source is in the chart: the four invocations, three buckets, both codebase checks, recommendation, verification, grilling, five outcomes, three wontfix comments, quick override, unusual transitions, conflicting roles, resuming. The PR deltas are in the prompts and `itemKind`. The disclaimer is a constant that every comment check tests. Readings the source leaves open are recorded as answers or assumptions. |
| C4 | 2 | People are `asks`, decisions CEL tables, agents have tools, tiers and stand-ins; the tracker is a `gh` fake. Two gaps: a flat root, and tracker state lost after a conflict (below). |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. The root outcome is false on one end: "else the run says why nothing was settled", but none of the 8 `cancelled` traces has `stopped`. StateCheck and Transition have outcomes of the form "Whether … is known: only when …", which is a routing rule, repeated as goal and acceptance. |
| C6 | 3 | All rules are CEL tables; `cases: ok (48 table leaves, 30634 cases)`, no impure or nondeterministic rule. Agent loops stop after 3 calls; the other loops pass through a person. The only code is the stand-in player, which imports only its JSON rows. |
| C7 | 3 | All 83 traces (route, visits, children, files, variables) are the same in `a` and `b`, after replacing run ids, times and home paths. |
| C8 | 3 | `LOG.md`: 3 Compile, 2 Check, no dead end, 960 s machine time, $6.19, 7 agent calls, 1 question round. Not counted by the rule, but real effort: `logs/tries` shows 15 model checks by the writer inside its calls. |
| C9 | pass | `PASS real-decide-outcome-settled (readyForAgent)`, about 95 s. |

## C9 and two further real-agent runs

- **c, the session's path**: Interpret, ReadItem, MarkNeedsTriage, Gather, Recommend, Verify, DraftAgentBrief, Apply; one call each, no send-back. The files meet their outcomes: `verification.md` has the verdict and code path from real runs on both branches; `comment.md` starts with the disclaimer and holds a complete brief with acceptance criteria.
- **d, my variant: #42 labelled `needs-triage` and `ready-for-human`**: ended `readyForAgent`. SettleConflict was asked, and Apply removed both old labels. See finding 2: the prompt asks for the opposite.
- **e, my variant: PR #57**: ended `readyForAgent` through `prRead`. Verify compared the PR branch with `main` and ran the tests.
- Eleven agent states were never run by a real agent, Grill and both lists among them. No real run went through an agent loop.

## Hierarchy and context (C4)

- Attention, Locate, Assess and Shape are real phases, each with a description, an outcome and declared outputs that its leaves write.
- The root still has 34 children, 13 of them `…Stopped` leaves. The model has a `WriteUp` phase (`model.json:935`), but the compiler removed it: "it shares 3 cell(s) inside while 12 cross it" (`logs/data.txt`). So seven drafting states, RecordRejection and ChooseComment sit at the root and their prompts have no line for the stage.
- Inside a phase the context is good. From Gather's prompt in run `c`:

> ## Where this state sits
> - Process Triage — Act on the maintainer's triage request: list what waits, or move one issue or pull request through the triage states. Expected outcome: The named item carries one category and one state role with the comment that state asks for, or list.md holds the items asked for; else the run says why nothing was settled.
> - Inside Triage › Assess — Gather the item's context, recommend a category and state, and take the maintainer's direction. Expected outcome: category, targetState and wontfixReason hold the maintainer's direction.
>   - variable `itemNumber` = "42" — The number of the issue or pull request, digits only.

## Tiers and efforts

No agent state lacks a tier or effort, and none names a vendor's model.

| tier / effort | states | fit |
| --- | --- | --- |
| small / low | Interpret, ListReady, ReadItem, MarkNeedsTriage, ApplyRole | fits |
| small / low | DraftProgress | slightly low: it judges whether there is progress, then writes a public comment |
| normal / medium | ListAttention, Gather, Recommend, RecordRejection, DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftBuilt, DraftBugRejection, DraftRejection, Apply | fits |
| big / high | Verify, Grill | fits |

## Path checks

- 83 paths pin route, visits and variables; most also pin files. No `AMBIGUOUS` line. The route is what sets paths apart.
- Weak: forms pinned by one common word (`pick#1` and `settleConflict#1` on `triage`). Variable checks mostly repeat the stand-in's own values.
- All 84 paths start from "Let's look at #42", also those where Interpret answers `moveAsked`, `attentionAsked` or `readyAsked`. The request never matches those routes, so they cannot be reused with a real agent.
- `real-decide-outcome-settled` pins only its end.

## Findings

There are no `FRICTION:` lines; the compiler's notes and the review stand in for them. `skill` below means Formalize3.

1. **high, skill: the path generator chooses outcomes the route has ruled out.** 36 of the 39 dropped paths stop with "Apply sends revise, not …". I replayed the compiler with the plans printed: `direct-evaluation-kept` sets `targetState` to `needs-triage` and then aims Apply at `readyForAgent`; `read-item-pr-read` sets `wontfix` and does the same. `toEnd` searches for the cheapest end and does not evaluate the agent outcome's check. This removes the PR, rejection and `evaluationKept` paths, and RESULT.md blames the model's examples.
   Fix: `formalize3/compiler/routes.ts`, `toEnd`/`search`: skip an agent outcome whose check is false on the values known on the route; on a replay failure at the last step, retry with its sibling outcomes. `pick-picked` is a separate cause: item 57 is picked while ReadItem's example returns 42.
2. **high, skill: settling a conflict hides the other label from the later steps.** SettleConflict sets `stateRoles` to the one role chosen. MarkNeedsTriage, Apply and ApplyRole must "change nothing, claim workStopped" when the item has another state label than `stateRoles`, and they are not given `statesFound`. The leftover label meets that rule. The review reported this in both rounds and it stayed open. In my run `d` the agent used its judgment and went on, so this is a contradictory instruction, not a certain failure.
   Fix: `formalize3/writer/GUIDE.md`: a step that compares an outside system with what was read gets the value as read, never a cell a person's answer has overwritten. In this model: give the three steps `statesFound`.
3. **high, skill: a high finding was left open with the run reported as formalized.** RESULT.md lists four findings "Open, each worth an issue", three of them high. Another is that a closed `wontfix` item cannot be moved: no step reopens it, and Apply requires `!itemClosed`.
   Fix: `formalize3/processes/Formalize3/process.fsm.json`: allow one more Fix while a critical or high finding is open, then compile and check; no new review needed.
4. **medium, skill: a real stage is dissolved by a cell count.** `WriteUp` holds alternative branches that each read the same evidence, so many cells cross it by nature.
   Fix: `formalize3/compiler/chart.ts`, `prunePhases`: keep a phase whose steps are alternative branches writing one shared result, or count a cell read by several of them once against the results made.
5. **medium, skill: the needs-info return is untested.** The branch is the second half of an `||` in StateCheck, and its only example covers the first half.
   Fix: `formalize3/compiler/routes.ts`: make a path for each half of a decision's `||` when a reader's example can supply it, or report the half that has none.
6. **medium, skill: the quick move can apply something the maintainer was not shown.** ConfirmMove's form lets them change the state, but its message gives the comment and closing for the state first asked for.
   Fix: `formalize3/writer/GUIDE.md`: a confirmation form does not let the person change what it confirms, or it is shown again after a change.
7. **low, skill: root outcome and decision outcomes** (C5). Fix: `formalize3/compiler/completeness.ts`: report an outcome of the form "Whether … is known"; report a root outcome naming a reason that an end does not write.
8. **low, scenario: the needs-info loop.** `expectations.md` does not say whether the reporter's reply is a wait inside the run or a new run. Fix: state that both are accepted, and that a path must cover the return.

## What the model could not express

- The model declares no departures ("None."), and I found nothing in the source that the schema or library plainly cannot hold.
- The reporter's reply is handled by a new run instead of a wait. This is recorded as out of scope, with its reason.
- Two acceptance criteria have no proof and are listed as such: resolved questions are not asked again, and questions to the reporter are specific.
- Limits of the tests, not of the model: the fake `gh` starts #42 with fixed labels, so a conflict or a closed item needs an edited fixture.

## Top three changes

1. `formalize3/compiler/routes.ts`: choose only outcomes whose check can hold on the route (C2).
2. `formalize3/compiler/chart.ts` (`prunePhases`): keep a phase of alternative branches that write one result (C4).
3. `formalize3/writer/GUIDE.md`: compare an outside system with the value as read, not with a cell a person has overwritten (C4).
