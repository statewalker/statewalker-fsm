# Evaluation: D4r / s3-triage-skill (alternative D, the compiler)

Everything below was rerun on 2026-12-26 on copies (`a`, `b` scripted; `c` real agent), with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. Line numbers without a file are in `processes/Triage/process.fsm.json`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh a` and `check.sh b`: `validate: ok; build: ok`; no error or warning line. |
| C2 Every path runs | 2 | 44/44 scripted paths `PASS` on both copies. The four expected ends have passing paths: ready-for-agent with a brief (`settle-settled`), ready-for-human, needs-info, wontfix (`by-outcome-closing-wontfix`, `record-rejection-revised`). The needs-info loop does not: no path resumes an item with earlier notes, and none picks one from the attention list. Ready-for-human, needs-info and wontfix are reached **only by the quick override**; the 19 paths taking `ByMode:triage` end in readyForAgent (8), needsTriage (8) or cancelled (3). |
| C3 Fidelity | 2 | Every stage, person and decision of the source is in the chart, PR deltas and the three wontfix variants included; nothing is invented. One point off: "`needs-info` returns to `needs-triage` once the reporter replies" is a departure (a new run). "Override at any time" is narrowed to the forms, also declared. |
| C4 Right primitives | 2 | Eight maintainer forms, six data decisions as CEL tables, 18 agent states with stand-ins, tiers that fit. But the chart is **flat**: 32 leaves under the root and no composite. `RecordRejection` creates a file in the repository without `Write` (it has `Edit` and `Bash`). |
| C5 Goals and events | 2 | Descriptions are imperatives and outcomes are mostly checkable. The root outcome is not always true: "else nothing on the tracker changed", yet `StartTriage` (1721) labels the item before `Direct`, `Settle` and `AnswerRound` can end `cancelled`. `SetRoles` promises "exactly one category role and one state role", but its rule (3711) only tests that `appliedRoles` is not blank. |
| C6 Code | 3 | No hand-written triggers: the tables send one event at a time, and layer 2 is clean (`cases: ok (32 table leaves, 14446 cases)`). Agent loops are bounded (`rounds.max` 3, then `checkFailed`); the grilling loop goes through a person. No increments, no spawns. |
| C7 Reproducible | 3 | The 44 traces of `a` and `b` (end, steps, visits, children, files, vars, instances, forms, errors) are identical once run ids, times and copy paths are normalised. No children in this process. |
| C8 Effort | 3 | `LOG.md`: 1 `compile.ts --check` run, 4 writer `check.sh` runs, no dead end. Wall time 441 s, expert wait 22 s, machine time 419 s, $2.52. |
| **Total** | **20 / 24** | |
| C9 Real agent | pass | `check.sh c claude real-settle-settled` gives `PASS real-settle-settled (readyForAgent)` in 1m26s. |

## C9: what the agents wrote

Route: Interpret, ReadItem, StartTriage, Gather, Recommend, `Direct:checkAsked`, Verify, `Settle:settled`, DraftBrief, PostComment, SetRoles, readyForAgent. Nine of the 18 agent states ran; Grill, both wontfix drafts, Close and the listings did not.

- `context.md`, `recommendation.md` and `verification.md` meet their outcomes. Verify ran `toCsv` with 3, 1 and 0 rows and named the loop bound at fault.
- `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md. The tracker log shows one comment posted.
- **The run ended `readyForAgent` although its last agent reported the labels as not applied.** `appliedRoles` = "bug, ready-for-agent (UNCONFIRMED: gh issue edit reported success, but both read-backs … still show no labels on issue 42; the tracker state needs checking)". `StartTriage` said the same in `startRecord`. Two causes: the fake `gh` returns `"labels":[]` whatever was edited (no `sets`/`when` in `fixtures/.server/gh.json`), and the rule accepts any non-blank text.
- The scripted answers do not fit the run. The agent recommended `ready-for-agent`; the path answers `Direct` with `wontfix-implemented`, `verifyFirst: true`, "Direction 1".

## Expectations

| Expectation | Met | Evidence |
| --- | --- | --- |
| Roles as ends or decisions, not a copy of the label list | yes | Ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `wontfix`; labels are enums. |
| Agent work; people: the maintainer and the reporter | partly | The reporter has no part in the run; the return is a departure. |
| Outside systems as agent work, disclaimer kept, gap recorded | yes | A drafting step, then `PostComment`; each draft rule tests `startsWith(constants.disclaimer)`; `RESULT.md` lists the fakes. |
| PR branch as parameter or branch | yes, untested | `itemKind` and the PR wording in the prompts. No path has `itemKind` `pr`, and the fake answers `pr view` with "no pull requests found". |
| The four ends | yes | See C2. |

## C4: hierarchy and context

There are no composites, so there are no phases to judge. The writer removed its own phases in the fix stage ("phases gone (they share too little)", `logs/d/fix-transcript.txt:12`), which is what `prunePhases` (`compiler/chart.ts`) and the guide's phase rule ask for. Reading the request, evaluating one item and applying the outcome are clear stages of the source.

"Where this state sits", in the Verify prompt of `settle-settled`, holds one line:

> - Process Triage — Move issues and external pull requests on the project tracker through the triage roles, as the maintainer directs. Expected outcome: The item carries one category and one state role with that state's comment posted, or the listing asked for is written; else nothing on the tracker changed.

All 18 agents get this same line. What they need reaches them through declared inputs (Verify: `item.md`, `context.md`, `category`, `direction`), so they can work, but no prompt says which stage the state belongs to.

| Agent state | Tier / effort | Fit |
| --- | --- | --- |
| Interpret, ListItems, StartTriage, PostComment, SetRoles, Close | small / low | yes |
| ShowAttention, ReadItem | small / medium | yes |
| Gather, Recommend, Verify | normal / medium | yes |
| DraftBrief, DraftHumanBrief, DraftNotes, DraftClosing, DraftProgress, RecordRejection | normal / medium | yes |
| Grill | big / high | yes (design and modelling) |

## The path checks

No `AMBIGUOUS` line, and each path pins its route, visits, files and variables. The coverage is uneven:

- The 44 paths take 35 distinct routes. The others differ only by one malformed answer, and `paths-needed` says 5 of the 45 path files are enough for the data crossings.
- `check.sh` reports 57 of 131 pairs unproved. No path takes `Pick:picked`, `ResolveConflict:resolved`, `IsUnlabeled:unlabeled` (so `StartTriage` runs only in C9), `Direct:closeDirected`, `Transition:unusual` or any answer of `ConfirmUnusual`.
- `RESULT.md` lists 33 paths dropped as "not realizable by the generated data"; 23 of them take `closeDirected` (a wontfix) on the way to another outcome: the route search picks the shortest route without looking at the values.
- `verify-not-confirmed` and `verify-insufficient-detail` end `readyForAgent`: valid, but not the case the source describes (a strong needs-info signal).

## What the model could not express

- **Declared departures:** the override "at any time", and the return of needs-info when the reporter replies. The second looks expressible: a form addressed to a reporter role, or a resume path starting from an item with earlier notes.
- **Not declared, missing from the library:** composites; a check that the labels were really applied; a fake tracker that remembers edits; any run on a PR.

## Findings

1. **skill, high** (`alternatives/D-compiler/compiler/routes.ts`, `simulate.ts`): when the replay drops a route, search again without the edge that broke it, so `closeDirected` gives way to `directed` or to a wontfix end. Report each person's answer left with no path as a finding, not a note.
2. **skill, high** (`alternatives/D-compiler/writer/GUIDE.md`): an outcome recording an effect must have a `check` that the record holds the effect, and a fake whose state is read back must use `sets`/`when`. Here `SetRoles` should test for the mapped labels.
3. **skill, medium** (`compiler/chart.ts` `prunePhases`, `writer/GUIDE.md`): keep a phase that is a named stage of the source with its own outcome even when many cells cross it, or warn instead of dissolving it.
4. **skill, medium** (`compiler/model.ts` `normalizeEvents`): events are renamed in the outcomes but not in the brief. The Interpret prompt says "claim mappingMissing" while its only valid event is `setupNeeded`; a real agent following the text would be sent back. The agent table in `RESULT.md` lists the old names too.
5. **skill, medium** (`writer/GUIDE.md`): the root outcome must hold on every end. Have the writer check each `cancelled` route for effects already made.
6. **skill, low** (`compiler/artifacts.ts:135`): "(edited)" is added to pre-filled enum fields, which makes the answer invalid. The writer worked around it with `string(vars.category)`. Skip fields with an `enum`.
7. **scenario, low**: `expectations.md` accepts needs-info as "waiting/closed" and also asks for a needs-info loop. Say whether a resume path is required; C2 depends on it.

There is no `FRICTION:` line: this run has no session log. The nearest is the writer's closing message (`logs/d/fix-transcript.txt`): "57 of 131 step outcomes, including resolving conflicting state roles, picking from the attention list and labelling an unlabeled item" have no stand-in run.
