# Evaluation: s3-triage-skill, run D4 (alternative D, the compiler)

**Total: 22 / 24. C9: pass.** The chart is sound and every expected end has a passing path. What holds it back is a flat chart, a label check that accepts wrong labels, and paths that do not check the comments the process exists to write.

Everything was rerun on fresh copies with a frozen copy of the skill's scripts. The folder has no `FRICTION:` lines; friction is quoted from the writer's closing note in `logs/d/fix-transcript.txt`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: Triage`, no warning. `check.sh` on both copies: `validate: ok; build: ok`. |
| C2 | 3 | 36 of 36 scripted paths pass on both copies. Ready-for-agent with a brief (`settle-directed`), ready-for-human (`by-request-evaluate-ready-for-human`), wontfix (`wontfix`), needs-info (`needs-info`) and the grill loop (`grill-grilled`, two rounds) all have one. Weak spots are under Path checks. |
| C3 | 3 | Every stage is in the chart: the three buckets, both codebase checks, recommend, direct, verify, grill, five outcomes with three kinds of wontfix, override, role conflict, unusual transitions, missing setup, resuming. PRs are carried by `itemKind` and the prompts. Two gaps are declared as departures. |
| C4 | 2 | People are `asks`, data decisions are tables, tracker work is agent commands on a fake `gh`. Tiers fit. But the 29 leaves are flat, with no composite. |
| C5 | 2 | Descriptions are imperatives and events name one fact. But Apply's rule does not prove its outcome (any two labels pass), five decision outcomes describe routing, and the root's "else nothing was changed" is false after a failure in Apply or Close. |
| C6 | 3 | CEL tables only, one event at a time: `cases: ok (29 table leaves, 18880 cases)`. Agent send-backs stop at 3 calls; the grill loop has a person in it. The only imports are the stand-in player and its rows. |
| C7 | 3 | Copies `a` and `b`: same ends, one instance per run, and the Markdown files of every path are identical. Recompiling `model.json` also gives the delivered `processes/` and `paths/` byte for byte. |
| C8 | 3 | 2 `compile --check` runs, 4 `check.sh` runs, no dead end. Machine time 378 s (401 s less 23 s for the expert), $2.67. One check run went on a compiler bug (finding 5). |
| C9 | pass | `PASS real-settle-directed (readyForAgent)` |

## C9

`Interpret -triageAsked-> ReadItem -read-> ByRequest -> Explore -> Recommend -> Direct -verifyAsked-> Verify -confirmed-> Settle -directed-> Transition -usual-> ByOutcome -> DraftAgentBrief -> ByMode -> Apply -> Finish -readyForAgent->`

- Seven agent calls, each accepted the first time.
- `findings.md` names the faulty loop condition in `src/csv.js`, says where it looked and rules out the PDF rejection as a match. `verification.md` shows the reporter's call run and the row missing. `comment.md` starts with the disclaimer and has testable acceptance criteria.
- The fake tracker's log shows the labels added, the comment posted and the item read back. The repository was left unchanged.
- The path has no agent loop: Grill and the eight other agent states listed by `check.sh` were not run by a real agent.

## Hierarchy and context

From the real run, `agent.Explore.1.json`:

> ## Where this state sits
>
> - Process Triage — Take the maintainer's triage request on the issue tracker to its result: a list shown, or an issue or PR moved to a state role with the comment that state asks for. Expected outcome: The maintainer has the list asked for, or the item carries exactly one category role and one state role, with its comment posted and, for wontfix, the item closed; else nothing was changed.

That is all the ancestor context any agent gets. The writer did model an Evaluate phase of eight steps, and the compiler dissolved it (`logs/phases.txt`): "it shares 2 cell(s) inside while 15 cross it". Each state's inputs are declared and described, so agents still get their data. The root declares its outputs, and its leaves write them.

## Agent states

| State | Tier / effort | Judgement |
| --- | --- | --- |
| Interpret, ReadItem | small / low | fits: classify a request, copy an item |
| ListAttention, ListState | small / low | fits; the external-PR and reporter-activity filters are the hardest part |
| Explore, Recommend, Verify | normal / medium | fits: judge against rules |
| Grill | normal / high | fits: a dialogue that also edits the glossary and ADRs |
| DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftProgress, DraftRejection, DraftClosing | normal / medium | fits: writing to a template |
| Apply, Close | small / low | fits: tracker commands |

No state lacks a tier or effort, and none names a vendor's model.

## Path checks

- Every scripted path pins its full route, visits and variables, so routes are told apart. `check.sh` printed no `AMBIGUOUS` line.
- **No path checks `comment.md`**, `list.md` or `out-of-scope.md`. The other file checks are headings the state's own rule already demands, so they add nothing.
- `appliedLabels` is pinned to `["bug","ready-for-agent"]` even on the enhancement that ends wontfix: the check records a wrong result as expected.
- ready-for-human and needs-triage are reached only from an item already in wontfix, through the unusual-transition form.
- 46 of 122 pairs are unproved. The evaluator added six paths on a separate copy, chart unchanged, and all pass: a pick from the list, a resolved role conflict, an already implemented and a rejected enhancement through the evaluation, an override to ready-for-human, and an override with no progress comment.

## Expectations

| Expectation | Met | Where |
| --- | --- | --- |
| Roles are ends or decisions, not states | yes | `targetState`, ByOutcome, Finish |
| Agents categorise, verify, brief; people decide and answer | yes | The reporter answers in the tracker: a later run resumes from the notes |
| Tracker and disclaimer modelled, gap recorded | yes | Drafts checked for the disclaimer; Apply and Close run `gh`; the fake is in `RESULT.md` |
| PR branch present or out of scope | yes | `itemKind`; no path or fixture uses a PR |
| Ends ready-for-agent, ready-for-human, wontfix, needs-info | yes | plus needsTriage, shown, setupNeeded, notUnderstood, cancelled |

## What the model could not express

- Waiting for the reporter's reply inside a run: the run ends needsInfo and a later run resumes from the prior notes (departure, declared).
- An override by the maintainer at any moment: only at a form or by a new request (departure, declared).
- Lost in compiling, not in the model: the Evaluate phase.
- Lacking though the source asks for it: a check that the labels applied are the ones directed. The model could have expressed this.

## Top three changes

1. `alternatives/D-compiler/compiler/routes.ts`: Keep the literals shared by several answers of one event, and refuse a last branch when an earlier branch holds on the pinned values. Effect: none on this run's C2; it gives paths to the routes left unproved.
2. `alternatives/D-compiler/compiler/chart.ts`: prunePhases: keep a phase that shares a cell and whose outcome its steps produce. Effect: C4 2 to 3.
3. `alternatives/D-compiler/writer/GUIDE.md`: An effect's check compares the returned record with the cells that ordered it; a decision's outcome names the deciding cell and values. Effect: C5 2 to 3.

The first was tried on a scratch copy of the compiler with this model: dropped routes fall from 35 to 13, paths rise from 36 to 45, and 44 of the 45 pass. The other one gives a form a value outside its choices, a second fault described in finding 1.

## Findings

1. **skill, high.** Compiler: the route generator drops 35 routes as 'not realizable by the generated data' that the chart does take (RESULT.md, Notes). Pick:picked, ResolveConflict:resolved, DraftProgress:noProgress and every wontfix reached through the evaluation have no path. ready-for-human and needs-triage are only proved from an item already in wontfix, through ConfirmTransition; no path takes either by the usual transition. 46 of 122 pairs stay unproved. Six paths written by the evaluator through such routes all pass on the unchanged chart. Two causes in routes.ts: literalSets returns {} when an event has two answers (Direct sends directed twice), so verificationResult = "not verified" is lost and the search goes on to Transition:usual; stepNext lets a last branch pass with no check against the pins, so triageAsked (mode triage) is paired with overrideToOther.
   **Fix:** alternatives/D-compiler/compiler/routes.ts: in literalSets keep the literals all the answers of the event agree on; in stepNext refuse the last branch when an earlier branch's `when` holds on the pinned values. Tried by the evaluator on a scratch copy with this model: dropped routes 35 to 13, paths 36 to 45, 44 of 45 pass. The one refused, resolve-conflict-resolved, gets a value outside its form's enum: also check a pinned value against the field's enum in artifacts.ts, witness.
2. **skill, high.** Writer: Apply accepts wrong labels. Its rule is size(outputs.appliedLabels) == 2, so any two labels pass. The delivered wontfix path itself passes with targetState wontfix, category enhancement and appliedLabels ["bug","ready-for-agent"]; the needs-info, ready-for-human and needs-triage paths carry the same wrong pair. The root outcome 'exactly one category role and one state role' is not proved, and Finish then ends on targetState, not on what the tracker shows.
   **Fix:** alternatives/D-compiler/writer/GUIDE.md, the rule on facts only an outside system shows: the check must compare the returned record with the cells that ordered the effect, not only its size. Here Apply returns the canonical roles read back, and the check is appliedCategory == vars.category && appliedState == vars.targetState. alternatives/D-compiler/compiler/simulate.ts could warn when an outcome's check reads no cell the step reads.
3. **skill, medium.** Compiler: the chart is flat, 29 leaves under the root. The writer's Evaluate phase (8 steps, a real stage of the source with its own outcome) was dissolved: 'it shares 2 cell(s) inside while 15 cross it'. An agent's 'Where this state sits' shows only the root, so Explore, Verify and Grill get no word on the stage they serve.
   **Fix:** alternatives/D-compiler/compiler/chart.ts, prunePhases: keep a phase that shares at least one cell and whose outcome names cells its steps write; report a wide contract instead of dissolving it. If the validator's D5 rule then warns, relax it the same way. In writer/GUIDE.md ask for a phase for drafting the outcome's comment too.
4. **skill, medium.** Compiler: the main deliverable is not pinned by any path. No path file checks comment.md, list.md or out-of-scope.md, though 19 paths write one of them; check.sh says 'NEEDED Triage: file out-of-scope.md (DraftRejection -> ConfirmOverride): no path checks it where it is used'. File checks are only the headings that the state's own rule already demands, and direct#1 checks only "#42", not the recommendation shown.
   **Fix:** alternatives/D-compiler/compiler/artifacts.ts and simulate.ts: for a file with no declared headings, check the first line and one distinct line of the outcome's example; for a form that displays a file, add one line of that file to the form's check.
5. **skill, medium.** Compiler: generated answers break forms with pre-filled enum fields. formAnswers appends ' (edited)' to the first pre-filled string even when it is a choice. The writer spent a check run on it and worked around it: 'its path generator edits pre-filled choice fields into invalid values. I wrote those defaults as string(vars.category)... The bug is still in the compiler.' The workaround also stops the generator reading the default, so the person answers needs-triage to a form pre-filled with another state, in the real-agent path too.
   **Fix:** alternatives/D-compiler/compiler/artifacts.ts, formAnswers: skip the edit when the field has an enum, and read string(vars.x) defaults like vars.x.
6. **skill, low.** Writer: the root outcome ends with 'else nothing was changed', which is false when the run ends checkFailed or failed after Apply (labels and comment are in the tracker) or in Close. A retry of Apply is told only to fix what the check names, so a second comment is prevented by wording alone.
   **Fix:** alternatives/D-compiler/writer/GUIDE.md: an outcome may not claim 'nothing changed' for ends reachable after an effect; an effect step that can be retried first looks for its own earlier effect (the comment already posted) and returns it.
7. **skill, low.** Writer: decision outcomes describe routing, not a checkable fact: 'An override is confirmed first; a directed triage is applied.' (ByMode), 'Each outcome goes to the draft of its own comment.' (ByOutcome), and the same for ByRequest, Transition and Finish.
   **Fix:** alternatives/D-compiler/writer/GUIDE.md, decision: the outcome names the cell and the values that decide ('mode is triage or override').
8. **skill, low.** Compiler: the report misinforms. 'no writer of mode before it is read' and the same for verificationResult, though Interpret, Pick and Direct set them. 'No fake: the agents' outputs record what would be sent.' for the repository and the triage docs, though fixtures/repo and fixtures/triage-docs exist.
   **Fix:** alternatives/D-compiler/compiler/artifacts.ts, witness: say that the example could not be carried to a literal set by that step. alternatives/D-compiler/compiler/compile.ts, report: name the fake's folder (at) when there is no tool.
