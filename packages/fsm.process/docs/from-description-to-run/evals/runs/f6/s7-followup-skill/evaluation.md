# Evaluation: s7-followup-skill, run f6 (Formalize3)

The library is the output of the Formalize3 compiler from one `model.json`. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | Rerun: `validate: ok; build: ok`; `logs/check/validate.txt` holds only `valid: Change, Followup, Lane`. |
| C2 Every path runs | 2 | 65 PASS, 13 FAIL of 78, the same on both copies (`check.sh` exits 1). The five tests and three ends the expectations list all pass. A child failing is routed but no path proves it (three `unproved` routes), and 13 generated `checkFailed` paths fail. |
| C3 Fidelity | 2 | All six steps, the gate, the waiting route and the three release branches are there. The order "lower layers merge and release first" is dropped as inexpressible (`MAPPING.md`, Departures). It can be expressed, and dropping it changed the real run (C9). |
| C4 Right primitives | 2 | Primitives and hierarchy are right. One tier fault: `Prepare` (clone, register, list, note) runs on big/high. |
| C5 Goals and events | 2 | `fixedFindings` states what is not yet true. 43 generated states have an outcome that says nothing. Two event descriptions join two facts (lint). |
| C6 Code | 3 | Event tables read declared inputs only, first match wins; spawn keys are fixed per visit; `reviewPasses` allows 2 more passes, `publishReruns` 1, and agent steps 3 calls. `routes: ok`, `cases: ok (83 table leaves, 33435 cases)`. The stand-ins import only their JSON rows and player. |
| C7 Reproducible | 3 | Both copies gave the same result lines. For all 78 paths the instances and the 3052 data and shared files are identical, once run id and folder are normalised. |
| C8 Effort | 2 | 4 `Compile`, 3 `Check`, 2 fix rounds, 1 question round; 2788 s of machine time, $4.783. The 13 failures were contested, not solved. |
| **Total** | **19 / 24** | |
| C9 Real agent | **fail** | `FAIL real-as-given (expected resolved, got waitingOnHuman)`, after 11 min 18 s. |

## C2: the paths

Covered and passing:

- two lanes at once, one of them with two issues in sequence (`resolved`, `children: Lane 2`);
- a critical finding fixed and re-verified, twice (`change-pass-kind-fixes-first-twice`);
- the three-pass limit (`change-judge-passes-spent-elsewhere`);
- a brand-new package (`change-route-first-publish-due-elsewhere`), and a 404 for an existing one;
- another branch given, or refused, after an open pull request; nothing to do.

**Why 13 fail.** The charts are right; the compiler's prediction is wrong. After three refused answers the engine passes the check's message on as the reason. `formalize3/compiler/children.ts:321-333` calls `go("checkFailed", …)` without its fourth argument, so the predicted reason is empty:

- predicted `humanSteps`: `"The release is not confirmed: "`
- given by the run: `"The release is not confirmed: Return each version npm view showed as name@version. After a re-run…"`

The stand-in then refuses the call ("was not given what the run made"), which makes `HoldRelease`, `Checkpoint`, `JudgeNote` and `FlagRoot` fail in turn. The writer could not repair this by changing the model. It contested all 13 as departures, and the driver still ended `formalized`.

**Are the checks strong?** Most are: route per instance, visits, file lines and variables. There are 16 `AMBIGUOUS` lines, and they are real. The generated `visits` cover the root and the first lane, not the `Change` instances, so `change-fix-revise`, `change-judge-revise`, `change-review-revise` and others also pass on `resolved`: they do not prove that the answer was sent back. One check pins a defect: `change-judge-passes-spent-elsewhere.json:75` requires an uncleared critical finding in the checkpoint, where it stands under "Gate findings fixed".

## C3: against the expectations

| Expectation | Result |
| --- | --- |
| Collect, check, set aside with a reason, order | met (`Collect`; the check requires a reason and each issue in one lane) |
| Parallel lanes, issues in sequence | met (`Lanes` spawns `Lane`; `PickIssue` and `WorkIssue` loop) |
| Batches of about seven | departure, with the reason the expectations accept |
| Gate per pull request, fresh reviewer, judging, bounded | met; run in the lane's child, with the reason given in `MAPPING.md` |
| Waiting on human stops that lane only | met; asks for another branch, else lists the rest |
| Release: gate, publish, npm check, new package, 404 | met |
| Hand off, table, lists, `ready-for-human`, Wayfinder | met, apart from the wrong "fixed" list |
| Outside systems are inputs or fakes | met (`hub` parameter, fake `gh` and `npm`, real git repositories) |
| Failures routed | met in the chart; a child's failure is unproved |
| Lower layers release first | **not met** |

`RerunPublish` is not an invention: it follows the source's CI flake rule and the owner's answer `notServed`.

## C4: hierarchy, context, tiers

- **Composites** are real phases with one purpose, a description, an outcome and outputs their leaves write: `HandOff`, `Issues`, `Gate`, `Release`. Results go up from the children through shared files (`done/*`, `lanes/*`), declared in `exports`.
- **Context** comes from the ancestors, not from hand-written text. From `FixFindings` (`change-judge-fix-decided`):

  > - Part of the process Lane — Take one repository's issues strictly in sequence, then release the repository. […]
  > - Started by its state Lane › Issues › WorkIssue — Take the one issue through its fix, the gate and the merge. […]
  > - Inside Change › Gate — Run the merge gate on the pull request handed back: a fresh review, the judged verdict and the fixes it asks for. […]
  >   - variable `fixedFindings` = ["acme/core#41: high: total ignores a missing count"] — The gate findings fixed before merging.

  The last line tells the agent that the finding it is about to fix is already fixed.

| Agent state | Tier / effort | Fit |
| --- | --- | --- |
| Collect | big / high | acceptable; normal / medium would do |
| Prepare | big / high | **too high**: attach, clone, list, note |
| WriteBrief, Checkpoint, PublishNote, FlagRoot | small / low | fits |
| JudgeNote | normal / medium | fits |
| CheckBranch | small / medium | fits |
| Fix, FixFindings | big / high | fits |
| NameRisk | normal / medium | fits |
| Review, Judge | big / high | fits |
| MergePr, MergeVersion | normal / low | fits |
| MarkWaiting, RerunPublish | small / low | fits |
| VersionPr, ConfirmRelease | normal / medium | fits |
| HoldRelease | normal / low | fits |

No state names a vendor's model, and none lacks a tier.

## C5: goals and events

- **A finding is reported fixed before it is.** `Judge` adds `outputs.fixes` to `fixedFindings` on `fixDecided`, `passesSpent` and `passAsked` (`processes/Change/process.fsm.json:1682, 1695, 1709`). On `passesSpent` nothing is fixed at all. `FixFindings` returns `fixRecord`, which no step uses.
- **A failed hand-off can end `resolved`.** On `checkpoint-failed`, `report.md` reads "Nothing." under "Blocked on you", then "The checkpoint is not on the root ticket: …". The hand-off's failure states set `stopped`, but not `needsHuman`.
- **Empty outcomes.** 43 of the 90 states are `XFailed` or `XCheckFailed`, each with "What holds after X ended with failed is recorded."
- **Weak human steps.** After `checkFailed`, the "exact steps" for the human are the check's message to the agent.

## C9: the real-agent run

The real agents did good work. All three issues were fixed test-first, reviewed in scratch clones, judged, merged and closed. `@acme/core@1.2.1` was released, and the reviewer found a real fault: the version branch lacked the fixes. The run stopped short in the `acme/app` release:

1. The lanes ran at the same time, so `acme/app`'s version pull request reached the gate before `acme/core` was released.
2. `Judge` read "Lower layers land and release first" in `docs/process/README.md` and made core's release a condition of the merge.
3. `MergeVersion` therefore did not merge: "GitHub did not refuse anything, because no merge was attempted." The step has no outcome for this, only `versionRefused` ("GitHub refused the session's merge").
4. The agent called `submit_outputs` with `{}`, then returned `humanSteps` through its structured output. The adapter preferred the empty call (`src/node/cli-agent/adapter.ts:323-327`), so the state failed with "the agent produced none of its declared outputs".

The report tells the human to release core first, although the same run had released it by then. It also lists "acme/core (layer 1) is not released yet" under "Gate findings fixed". Not run by a real agent: `CheckBranch`, `MarkWaiting`, `PublishNote`, `RerunPublish`.

## What the model could not express

| Departure | Judgement |
| --- | --- |
| Lower layers merge and release first | **Not a real limit.** Work the lanes in parallel, then release in a loop over the layers at the root. |
| Batches of about seven issues | Right: each issue is its own child. |
| The gate runs in the lane's child | Right, with a reason. |
| Failed lane, issue or release child has no path | A limit of the path generator, not of the source. |
| 13 `checkFailed` paths | Not a departure from the source: a compiler defect recorded as one. |

The library lacks nothing the source asks for except the release order. In the tests, an `acme/app` issue carries the pull request `acme/core#41`, because the stand-in rows are not per item.

## Findings

1. **skill, high. The writer's guide teaches that order between parallel children cannot be expressed.** `formalize3/writer/GUIDE.md:17` gives "work in a strict order between parallel children" as an example of a departure. Fix: show the pattern of parallel work followed by a loop over ordered groups, and allow the departure only where that does not fit.
2. **skill, high. The predicted reason after `checkFailed` is empty.** `formalize3/compiler/children.ts:321-333`. Fix: evaluate the refused answer on the step's table, as `simulate.ts:468` does, and pass its reason to `go`. This addresses the cause found in all 13 failing paths.
3. **skill, high. A failing path can be contested, and the run still ends `formalized`.** `formalize3/compiler/findings.ts:86-98, 130-136`. Fix: address a failure that says "was not given what the run made" to the compiler, never let a departure close a `path` finding, and end `unverified` while one fails.
4. **skill, high. A list of things done is filled from the request to do them.** Guide rule for `formalize3/writer/GUIDE.md`: a cell saying something was done is set by the step that did it. Here `fixedFindings` belongs on `FixFindings` `findingsFixed`, from `fixRecord`.
5. **engine, medium. An empty `submit_outputs` hides a valid final answer.** `packages/fsm.process/src/node/cli-agent/adapter.ts:323-327`. Fix: when the submitted object is empty and the final output is not, use the final output.
6. **skill, medium. An effect step has no outcome for "not done, a condition does not hold".** `formalize3/writer/GUIDE.md`, on outcomes with an effect. Fix: ask for one beside "the system refused".
7. **skill, medium. `revise` paths prove little.** `formalize3/compiler/artifacts.ts`. Fix: add `visits` for the instance the path is about. This would settle most of the 16 `AMBIGUOUS` lines.
8. **skill, low. Generated failure states have empty outcomes.** `formalize3/compiler/chart.ts`. Fix: name the cells they set ("humanSteps holds why the fix stopped").

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver. The nearest evidence is the writer's repeated departure: "the generated path does not see the checkpoint, the note's verdict and the flag it expects".

## Top three changes to raise the score

1. `formalize3/writer/GUIDE.md`: the ordered-groups pattern, and no departure for it (C3, C9).
2. `formalize3/compiler/children.ts`: carry the check's message into `checkFailed` (C2, C8), with `findings.ts` no longer letting a failing path be contested.
3. `formalize3/writer/GUIDE.md`, backed by a check in `formalize3/compiler/completeness.ts`: a "done" cell is set by the step that did it (C5).

## Judgement calls

- **C2** is 2 because a child's failure, which the expectations name, has no path, and 13 shipped paths fail. Counting only the five listed tests it would be 3.
- **C9** may differ on another run: whether `acme/app` waits depends on which lane reaches its release first.
