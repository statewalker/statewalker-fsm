# Evaluation: s3-triage-skill, D2 (alternative D, the compiler)

**Total 20 / 24. C9: fail.** The library is valid and all 46 scripted paths pass twice with the same results. The generated real-agent path stops at a form it has no answer for; a corrected path written by the evaluator ends as expected.

Reruns used a frozen copy of the skill's scripts on fresh copies: `a` and `b` with stand-ins, `c` with real agents.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok`, `routes: ok (Triage 128 pairs, 56 covering routes)`, `cases: ok (31 table leaves, 26634 cases)`. Exit 0 on both copies. |
| C2 | 2 | 46 of 46 paths pass. All four expected ends are reached (`ready-for-agent`, `ready-for-human`, `needs-info`, `wontfix`), the brief is covered by `draft-agent-brief-revised`, and the grilling loop by `answer-round-round-answered`. No path covers an item coming back from needs-info. |
| C3 | 3 | Every stage is present: three buckets, pick, list by state, state conflict, redundancy and prior rejection, recommendation, verification, grilling, the outcomes, both kinds of wontfix, quick move with the brief question, unusual transitions, missing setup. PRs are handled in the prompts and through `itemKind`. The reporter's reply and "override at any time" are declared in `RESULT.md`. Choices beyond the text came from the expert's answers. |
| C4 | 2 | People are forms, routing is data, agents have the tools they need, and the tiers fit. The hierarchy is missing (below). |
| C5 | 2 | Descriptions are imperatives and outcomes name cells and files. `shown` stands for two facts: "The tracker holds nothing needing attention" and "The agent's list of the asked state passed the check". With no composites, the root's outcome is one "or" over applied, listed and nothing changed. |
| C6 | 2 | The tables are pure and give one event at a time, and agent retries stop after 3. Two faults: the apply checks do not compare the category, and a retried apply step can post its comment twice (below). |
| C7 | 3 | The 46 traces of `a` and `b` are identical once ids, times and folder names are removed; the data files match too. |
| C8 | 3 | `LOG.md`: 2 `compile.ts --check` runs, 2 `check.sh` runs, 444 s of machine time (465 s less the expert's 21 s), $3.34, no dead end. |
| C9 | fail | `NOT ENDED  real-ready-for-agent (expected readyForAgent; waits on nothing: Triage/Direct)`. |

## C2: what the paths prove

- Each path pins its route, visits, forms and final variables, and `check.sh` printed no `AMBIGUOUS` line. The `files` checks tell little: they look only for headings every path with that file has.
- Every scripted path to one of the four expected ends uses the quick move. Every full triage that completes ends `needsTriage`.
- `Pick:picked` is never taken. `RESULT.md` notes it: "path pick-picked dropped: not realizable by the generated data". `outcome-for-agent` was dropped too.
- No path has `itemKind` `pr`, `currentState` `needs-info` or `reporterReplied` false.
- All 46 paths send the request "Let's look at #42", including those that list a state, ask for setup or move an item.

## C4: hierarchy

- All 31 leaves sit directly under `Triage`; there is no composite, so no contract or outcome between the root and a leaf.
- The compiler dissolved the writer's only phase: "PHASE Triage/Grilling: dissolved into its parent: it shares 2 cell(s) inside while 5 cross it". The writer then removed phases altogether (`delete p.phases`, `logs/d/fix-transcript.txt`).
- The natural phase is the source's step 5, "Apply the outcome": 13 leaves around `comment.md`. On a copy, the compiler refused it because `ConfirmReady` enters at two inner steps ("enter a phase at its first step"). With both events sent to `Outcome`, it compiled, was kept with its 13 leaves and passed `validate --strict`, though the compiler declared no `outputs` on it. That trial tested only the structure: a skipped brief would also need its own branch.

The "Where this state sits" section of `Verify`, from the real run, is the root alone:

> - Process Triage — Move an issue or external PR of the tracker through the triage roles, from the maintainer's request to its applied outcome. Expected outcome: The item carries one category and one state role with its comment posted (appliedState, appliedCategory, commentUrl and closed record it), or the list or reply asked for is given, or nothing changed.

The agents still get what they need, through declared inputs and long briefs rather than through ancestors.

## C4: tiers

Every agent state sets its own tier and effort; none names a vendor's model.

| State | Tier, effort | Fits |
| --- | --- | --- |
| Interpret | small, low | yes |
| ShowAttention | normal, medium | yes |
| ListState | small, low | yes |
| ReadItem | small, medium | yes |
| Explore | normal, medium | yes |
| Recommend | normal, medium | yes |
| Verify | big, high | yes: runs and traces code |
| Grill | big, high | yes: design and domain modelling |
| DraftAgentBrief | normal, medium | yes |
| DraftHumanBrief | normal, medium | yes |
| DraftTriageNotes | normal, medium | yes |
| DraftClosingComment | normal, medium | yes |
| RecordRejection | normal, medium | yes |
| DraftRejectionComment | small, low | borderline: short writing from a finished record |
| NoteProgress | small, low | borderline: judges whether progress is worth a comment |
| ApplyReadyForAgent, ApplyReadyForHuman, ApplyNeedsInfo, ApplyNeedsTriage, CloseWontfix | small, low | yes |

## C6: the two faults

- **Category not compared.** The apply rules test `outputs.appliedCategory in ["bug", "enhancement"]` (`process.fsm.json:3323`, `3579`, `3823`, `4279`, `4531`). `paths/wontfix.json:43` and `:48` hold `category` `enhancement` and `appliedCategory` `bug`, and the path passes.
- **A retry can post twice.** `CloseWontfix.md:1` starts "Post comment.md to the item itemRef unchanged". On a retry the prompt says only to "fix only what it names". This was read from the prompts, not seen in a run.

## C9: real agents

| Path | Result |
| --- | --- |
| `real-ready-for-agent` (the session's) | Not ended. `Interpret` read "Let's look at #42" as a full triage, which is right. The path answers only `confirmReady`, so the run waits at `Direct`. |
| `real-eval-full` (the evaluator's: full triage, verify, grill, brief) | Ended `readyForAgent`, 8 agent states. |
| `real-eval-override` (the evaluator's: "Move #42 to ready-for-agent") | Ended `readyForAgent`, 3 agent states. |

In `real-eval-full` the files meet their outcomes. `verification.md` reproduces the bug and names `src/export.js:3`. `comment.md` starts with the disclaimer and follows the brief's structure. The fake `gh` log shows the comment, the label edit and the second read. `Grill` finished without asking a question, so no real agent has run the grilling loop. It also noted that the `grilling` and `domain-modeling` skills are not installed. Twelve agent states had no real-agent run.

## Expectations

| Expectation | Met |
| --- | --- |
| Roles are ends or decisions, not a copy of the label list | yes |
| Agent work and people's decisions | yes; the reporter's reply is left to a later run, and declared |
| Tracker modelled, disclaimer kept, gap recorded | yes: agents use `gh`, with a fake; the disclaimer is checked by rule. The fakes are listed in `RESULT.md` |
| PR branch | yes as a variable and in the prompts; never exercised |
| The four ends | yes |

## What the model could not express

- **Declared:** "The maintainer can override at any time". A run cannot be interrupted between two forms, so an override is a new run or a choice at a form.
- **Declared out of scope:** the reporter's reply moving needs-info back to needs-triage. A later run finds it.
- **Not declared:** the link between a start parameter's text and the outcome an agent draws from it. This is why the paths' requests contradict their routes.
- **Not declared:** a phase entered at two different inner steps.

## Top three changes

1. **Make the real-agent path follow its own request.** `compiler/compile.ts:100-103`, with an example of the parameter per classifying outcome in `model.schema.json` and `writer/GUIDE.md`. It would have passed C9.
2. **Get phases into the chart.** `writer/GUIDE.md:12`: a phase for each numbered source step whose branches share a file, entered at its first step; `compiler/model.ts:165` should suggest the entry decision. It would raise C4 and C5.
3. **Replace a dropped route instead of losing it, and cover each end from each mode.** `compiler/artifacts.ts:168` and `compiler/routes.ts`. It would raise C2.

## Findings

The full list, with fixes, is in `evaluation.json`. The logs hold no `FRICTION:` lines; the closest support is the writer's own closing note: "`ready-for-agent` after a full triage: this was dropped for the same reason."
