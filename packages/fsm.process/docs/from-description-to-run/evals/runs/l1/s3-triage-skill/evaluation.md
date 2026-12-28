# Evaluation: s3-triage-skill, l1 (Formalize3)

Rerun on fresh copies with a frozen copy of the scripts. Total **19 / 24**; C9 **pass**.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: Triage`, no warning; `check.sh`: `validate: ok; build: ok`, on both copies. |
| C2 | 2 | 73 of 73 paths PASS, twice. The four expected ends and the grilling loop (`answer-round-round-answered`) are covered. The needs-info return is not: no path file has `reporterReplied: true`. `wontfix` is only run as already implemented; no path takes `prFound`, `picked`, either rejection, or a full triage to needs-info, ready-for-human or needs-triage. The chart does handle these: four probe paths I wrote (below) pass. |
| C3 | 2 | Every stage, decision and person of the source is in the chart, and the assumptions are declared. One fault: a closed item cannot be moved. `Lookup` does not return whether the item is closed (`prompts/Lookup.md:1`), `ConfirmMove` promises "The item stays open", and `Apply` must then "change nothing" because it is closed (`prompts/Apply.md:1`). The source says "trust them and apply the role directly" and "The maintainer can override at any time". The review found this; it was left open (`RESULT.md`, Review). |
| C4 | 2 | Primitives are right: 9 forms, CEL decisions, 16 agent states with prompts, tools and stand-ins. The six composites are real phases with outcomes and outputs. But the `Closing` phase was dissolved (`logs/phases.txt:1`: "shares 6 cell(s) inside while 13 cross it"), and the open-state drafting steps never had one. The root has 34 children, 28 of them leaves, 11 of those `*Stopped` or `EndStopped*`. All drafting, confirming and applying steps sit there, so their prompts have no line for their stage. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. Weak: decision outcomes that state a rule instead of a fact, repeated as goal and acceptance (`process.fsm.json:2382-2386`, "Whether the item is only to be moved is known: only when requestKind is move."); `EndWontfix`, `EndStopped` and `EndStopped2` send "The decision read what the step before found."; the lint reports three events that join two facts (`gathered`, `closeDirected`, `closeChosen`). |
| C6 | 3 | Tables are pure CEL. All 16 agent loops are bounded (`rounds.max` 3, then `checkFailed`); the grilling loop passes through a person. `routes: ok`, `cases: ok`. |
| C7 | 3 | Same 73 verdicts on both copies; the 73 traces are identical after replacing run ids and paths. Final files were also compared by hash for three paths: equal. No children. |
| C8 | 2 | `LOG.md`: 4 `Compile` (validate attempts), 3 `Check`, 2 `Fix`, no dead end. Machine time 1076 s, $6.195, 8 agent calls, 1 question round. |
| C9 | pass | `real-settle-outcome-chosen` with `claude`: ended `readyForAgent` in 90 s, 7 agent states, one call each. |

## Real-agent runs

**The session's path.** `verification.md` shows the bug reproduced (`total(50, 120)` returned `-10`), `context.md` says where it looked, and `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md. The fake tracker's log shows comment, label change and read-back.

**Two paths I added** (in my copy only), both ended as expected:

- Grilling, then ready-for-human: `Grill` ran twice, asked one round, and changed the Discount entry of `GLOSSARY.md`. Both Skill calls failed. `grilling.md` says: "The `grilling` and `domain-modeling` skills the step names are not installed in this session (both calls returned "Unknown skill")". The run went on without them.
- `Move #57 to wontfix` as a rejected enhancement: `.out-of-scope/export-formats.md` was written and linked, and the PR commented on, labelled and closed.

## Agent states

| state | tier / effort | fits |
| --- | --- | --- |
| Interpret, ListAttention, ListReady, Lookup, ReportImplemented | small / low | yes |
| DraftProgress | small / low | borderline: it writes a comment |
| Apply, Close | small / medium | yes |
| Gather, Recommend, Verify, DraftNotes, DraftClosing | normal / medium | yes |
| Grill | big / high | yes |
| DraftBrief, DraftHumanBrief | big / high | defensible, a specification; normal / medium would do by the rubric's "writing" |

No state lacks both, and none names a vendor's model.

"Where this state sits", `Verify`, path `settle-outcome-chosen`:

> - Process Triage — Act on the maintainer's triage request: show what waits, triage one issue or PR to a state, or move it to the state the maintainer names. Expected outcome: …
> - Inside Triage › Shaping — Verify the claim, and grill the request into shape where needed. Expected outcome: verification.md holds the verification's result, and targetState the outcome the maintainer settled on.
>   - variable `targetState` = "ready-for-agent" — …
>   - variable `category` = "bug" — …

This is good context. The prompts repeat every input under "Inputs" and again under "What to read".

## Path checks

- Each path pins its route, visits, forms, files and variables. No `AMBIGUOUS` line.
- `ready-for-agent.json` and `ask-move-move-detailed-sets.json` have the same content. `check.sh` does not list paths that take the same route, so nothing reports it.
- Every generated path has the request "Let's look at #42", also those whose stand-in reads a move, a list or nonsense (`ready-for-agent`, `ready-shown`, `not-understood`). `Interpret` is therefore never tested against a matching request.
- `check.sh` reports 6 of 24 decision branches and 36 of 168 state and event pairs that no path takes.
- Probe paths, scripted, all PASS: a rejected enhancement on a quick move; picking a PR from the list, with a reporter's reply, to needs-info; already implemented; a state conflict resolved to ready-for-human.

## Expectations

| expectation | met |
| --- | --- |
| Roles as ends or decisions, not label states | yes |
| Agent work and people's decisions | yes; the reporter's reply is out of scope with a reason, and a later run takes it up |
| Outside systems modelled, gap recorded | yes for the tracker; the two missing skills are not recorded |
| PR branch | yes, in the chart; no shipped path |
| Four ends | yes |

## What the model could not express

Declared: the maintainer cannot override in the middle of an agent's step; "oldest first" is asked and not checked, since rules cannot compare neighbours in a list. Not declared: the `grilling` and `domain-modeling` skills are needed by `Grill`, and nothing checks that they are there. Not a limit of the library, but missing: reopening a closed item.

## Findings

1. **skill, high.** The path generator drops 66 routes as "not realizable" that the chart can run. 12 stop with "Apply sends revise, not readyForHuman/needsInfo/needsTriage" and 16 with "AskMove sends reask, not closeDetailed"; both need another `targetState` than the example's. `Pick` is dropped although the model's example answer, 42, is in its example list. `RESULT.md` tells the writer to change examples. *Fix:* `formalize3/compiler/routes.ts`: carry the value that a person's answer or an agent outcome needs back to the cell's writer, as is done for decisions, and skip outcomes whose check is false on the route's known values.
2. **skill, high.** The run ends `formalized` with review findings open: a closed item can never be moved, and the `*Stopped` notices do not say that grilling already changed the glossary. The high one, on resolved conflicts, is still listed as open although the `Apply` and `Close` briefs now allow for it. *Fix:* `formalize3/compiler/review.ts` (`sorted`): send `high` findings to the writer as well as `critical` or simple ones, and recheck the open list before `RESULT.md`.
3. **skill, medium.** The `Closing` phase is dissolved by a cell count, leaving 34 children at the root. *Fix:* `formalize3/compiler/chart.ts` (`prunePhases`): keep a phase that makes a result of its own, or whose steps are alternative ways to one; put the `*Stopped` leaves in one shared leaf.
4. **skill, medium.** `Grill` depends on two skills that may be missing; the real run went on without them, and only `grilling.md` says so. *Fix:* `formalize3/writer/GUIDE.md`: a skill the source calls is an outside resource, with a check, a fallback and a line in the departures.
5. **skill, medium.** `fixtures/setup.sh` leaves the checkout on `feat/csv-export`, so the PR's code is already in the codebase the agents search; a full triage of #57 could find it "already implemented". *Fix:* `formalize3/compiler/artifacts.ts` (line 1218): return to `main` after any branch, not only a release bot's.
6. **skill, low.** Rule-shaped decision outcomes and the "The decision read what the step before found." events. *Fix:* `formalize3/compiler/completeness.ts`: report the first; `formalize3/compiler/chart.ts`: take the event text from the end's description.
7. **skill, low.** One request text for all paths, and one duplicate path. *Fix:* `formalize3/compiler/artifacts.ts`: allow a request per outcome of the step that reads it, and drop a path equal to another.
8. **scenario, low.** `expectations.md` does not say whether the needs-info loop is a wait in the run or a new run. *Fix:* accept both, and ask for a path that covers the return.

There are no `FRICTION:` lines: `LOG.md` is written by the driver.
