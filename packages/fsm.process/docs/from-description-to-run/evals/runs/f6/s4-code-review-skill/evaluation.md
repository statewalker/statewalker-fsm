# Evaluation: s4-code-review-skill, run f6 (Formalize3)

**Total 23 / 24. C9: pass.** The work folder is the output of the Formalize3 compiler from one `model.json`. Everything was rerun on two fresh copies with a frozen copy of the scripts.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: AxisReview, CodeReview`, no warning. `cli build` prints both hashes. |
| C2 | 3 | 21 of 21 scripted paths `PASS` on both copies, exit 0, no `AMBIGUOUS` line. Every end and loop of `expectations.md` has a path (below). |
| C3 | 3 | Every stage, decision, person and parallel group is in the chart. The added routes (a stopped reviewer, no answer about the spec, no tracker) are the owner's answers. All 12 smells and both rules stand in `ReviewStandards.md`. A usability gap in how an absent fixed point is given is finding 1. |
| C4 | 3 | People are forms, routing is CEL tables, the two reviews are two spawned children, each agent has the tools it needs, results come back through shared files. Tiers fit (below). |
| C5 | 2 | Seven generated states have outcomes that name no checkable fact: "What holds after Pin ended with failed is recorded." (`PinFailed`, `PinCheckFailed`, and the pairs of `FindSpec` and `FindStandards`) and "A step before is known to have had no result." (`EndStopped`). The other descriptions, outcomes and events hold (finding 2). |
| C6 | 3 | Tables send one event from declared cells; the spawn key is fixed per visit (`axis-review-<axis>-v<visit>`); all five agent states have `rounds.max` 3; the `FindSpec`/`AskSpec` loop goes through the user. The code imports only local files. |
| C7 | 3 | The 21 traces of the two copies are identical (ends, steps, visits, children, files, variables, forms) once run ids, times and home paths are normalised. Instance counts and `.md` files match too. |
| C8 | 3 | `LOG.md`: 2 `Compile` (validate attempts), 1 `Check`, no dead end. 226 s machine time without the expert's wait, $1.054, 2 agent calls, 1 question round. |
| C9 | pass | `check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)`. |

## Expectations

| expectation | result |
| --- | --- |
| Ask for an absent fixed point | met when it is passed as `""`: `ask-point-point-named`, `ask-point-no-point`. Left out, the run is refused (finding 1) |
| Fail early on a bad ref; on an empty diff | met: `not-pinned`, `nothing-to-review`, before any child starts |
| Find the spec; ask in a loop until given or declined | met: `ask-spec-spec-located` (two rounds), `ask-spec-no-spec`, `ask-spec-spec-unanswered-standards-only` |
| Find the standards sources | met: `FindStandards`; its check needs every named `CODING_STANDARDS.md` or `CONTRIBUTING.md` on the list |
| Two reviews at once, each with its own prompt | met: `Review` spawns `AxisReview` per axis; in the real run both children started at 01:56:59.482 |
| The smell baseline reaches the Standards child | met: in its prompt |
| No spec skips the Spec review | met: `axes` is `["standards"]`, 1 child, the report says "no spec available" |
| Two sections, not merged | met: `Aggregate` is code placing each report verbatim under its heading |
| Git access declared | met: `Bash` in the tools of all five agent states |
| The repository is a start input | met: `repo` is required and read by every agent state |
| Ends: report written; failed early | met: `reviewed`, `notPinned`, `nothingToReview` |

## C4: hierarchy, context and tiers

Both composites are real phases. `FixedPoint` hands up `point`, `pointCommit`, `diffCommand`, `commits` and `problem`; `SpecSource` hands up `spec.md` and `specState` and holds the find and ask loop. Each has a description, an outcome and declared outputs its leaves write.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `CodeReview/Pin` | small | low | yes: git commands and a copy |
| `CodeReview/FindSpec` | normal | medium | yes: an ordered search and a judgement of what matches |
| `CodeReview/FindStandards` | small | low | yes: a file search with a clear rule |
| `AxisReview/ReviewStandards` | normal | medium | yes: judging against rules |
| `AxisReview/ReviewSpec` | normal | medium | yes: judging against a spec |

No state names a vendor's model. "Where this state sits", from the prompt of `ReviewSpec` in path `reviewed`:

> - Part of the process CodeReview — Review the changes between HEAD and a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: report.md holds both axes' findings, unmerged, and a one-line summary; else problem says why there was nothing to review.
> - Started by its state CodeReview › Review — Run the axes' reviews at the same time, each in a sub-agent with a fresh context. Expected outcome: Each axis's report and summary are in the shared data, reports/<axis>.md and reports/<axis>-summary.md.
>   - variable `axes` = ["standards","spec"] — The axes to review.
>   - `spec.md` (the parent's file, not in your folder) — The spec: its path or link, then its contents.
> - Process AxisReview — Review the diff along one axis, Standards or Spec, apart from the other. […]

The context comes from the ancestors and the inputs; the brief holds only the work.

## The path checks

- Each path pins its route, and the paths that reach a review also pin visits, child count and report text. `AMBIGUOUS` is silent, and I found no vacuous check.
- The stand-ins refuse a call whose inputs differ from what the run made (`$given`), so a lost input fails the path.
- Not covered: every path passes `trackerDoc` as `docs/agents/issue-tracker.md` and none passes `specPath`. The "run `/setup-matt-pocock-skills`" notice, which the source asks for, is never checked. My probe with `trackerDoc: ""` showed that it works, in the form and in `report.md`.
- `check.sh` lists four moves no path takes: `ReviewSpec:failed`, `ReviewSpec:checkFailed`, `ReviewStandards:checkFailed`, `Review:childFailed`. So the "No Spec report" text is never run.
- In `find-standards-no-standards` and `find-standards-failed` the stand-in still cites `CONTRIBUTING.md`: the paths prove the routing, not a sensible report.

## C9

Pin and FindStandards ran on the small tier, the other three on normal; each needed one call. `FindSpec` read issue 12 through the fake `gh` and wrote it to `spec.md`. The Standards report (134 words) has 2 hard violations quoting `CONTRIBUTING.md` and 2 judgement calls labelled "possible …". The Spec report (96 words) quotes the spec line for both findings and finds both planted faults (`n > 10`, the invoice). `report.md` keeps them apart and ends with the one-line summary. The path takes no loop, and no form opened. One blemish: the line ends `"10 items or more"..`.

## What the model could not express

`RESULT.md` lists no departure, and I found none missing. The library lacks nothing the source asks for, except that a caller must pass `fixedPoint` and `trackerDoc` as empty text instead of leaving them out.

## Findings

1. **skill, medium.** `fixedPoint` and `trackerDoc` are required parameters whose descriptions say "empty when they did not say" and "empty when none was provided". Left out, the run does not start: `parameters.fixedPoint is required`. The source says to ask. The compiler requires every parameter without a `default` (`compiler/chart.ts:1188`), and `writer/GUIDE.md` tells the writer to give an `example` instead.
   Fix: `writer/GUIDE.md`: a parameter the user may leave out has `default: ""` and may have an `example` too. `compiler/model.ts`: report a parameter without a default that a decision or text compares with `""`.
2. **skill, low.** The generated failure states have outcomes that say nothing checkable (`compiler/model.ts:910` and `:797`).
   Fix: build the outcome from the cells the state sets ("problem says why Pin stopped."); for `EndStopped`, name the end and the missing result.
3. **skill, medium.** No path varies a parameter that only changes a text, so the no-tracker notice is unchecked, and `paths-needed` still prints "0 no path checks".
   Fix: `compiler/routes.ts`: for each `params.<x> == ""` test in a message or a written file, generate one path with `x` empty and pin the text it adds.
4. **skill, low.** Four failure moves of the children have no path; `RESULT.md` prints them as `unproved` but says no finding is open.
   Fix: `compiler/children.ts`: one path per child agent state for `failed` and `checkFailed`.
5. **skill, low.** `Aggregate` adds a full stop after `worst`, which may already end with one.
   Fix: `writer/GUIDE.md`: put a value an agent wrote at the end of a line without punctuation after it.

There is no `FRICTION:` line to quote: the driver wrote `LOG.md`, and its "What the writer said" section is empty.

## The three changes that matter most

1. `formalize3/writer/GUIDE.md`, with a check in `compiler/model.ts`: parameters the user may omit get a default (finding 1).
2. `formalize3/compiler/model.ts`: real outcomes for the generated failure states (finding 2). This is the point lost.
3. `formalize3/compiler/routes.ts`: a path for each parameter that changes a text (finding 3).

Changes 1 and 3 fix real gaps but would not have raised this score.

## Notes on the rerun

The first run of my own `inspect` command hung because I had not set `FSM_CLI` in that shell; rerun, it worked. It says nothing about the library or the engine.
