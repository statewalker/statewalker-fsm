# Evaluation: s4-code-review-skill, run D2 (alternative D, the compiler)

**Total 23 / 24. C9: fail as delivered.** The library itself is sound. The real-agent run fails because the generated `fixtures/setup.sh` is not valid shell, so the repository under review never becomes a git repository. With only that script repaired in a scratch copy, the same real-agent path ends `reported` with a good review.

Reruns used a frozen copy of the skill's scripts and fresh copies `a` and `b` of the work folder. Copy `c` has only `setup.sh` repaired. Copy `d` has an extra probe path and stand-in row.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes --strict`: `valid: AxisReview, CodeReview`, no warnings. `check.sh`: `validate: ok; build: ok`, `routes: ok`, `cases: ok (14 table leaves, 8211 cases …)`. |
| C2 | 3 | 15 of 15 scripted paths `PASS` on both copies. Every expected end and loop has one (table below). The checks inside the paths are weak: see "Path checks". |
| C3 | 3 | Every stage of the source is in the chart. The smell baseline is a verbatim substring of `source.md` (compared by script). The three-dot diff, the spec search order, both reviewer briefs, the 400-word limit, the unmerged report and the per-axis summary are all there. The added `unreviewed` route comes from the expert's answer `reviewerFails`. Declining the fixed point goes to an end the source names. |
| C4 | 2 | The primitives are right. Two faults: the Standards reviewer is shown the spec, and the hierarchy is flat (both below). |
| C5 | 3 | Descriptions are imperatives and outcomes are checkable. Both roots' outcomes are produced by their leaves. Minor: `Publish.reviewed` ("wrote the report and its summary") names two writes; `resolvedCommit` is in `PinDiff`'s outcome but nothing reads it. |
| C6 | 3 | No hand-written triggers: CEL tables only. The spawn key is fixed per item and visit (`"axis-review-" + item + "-v" + state.visit`). All 5 agent loops have `rounds.max: 3`; the only unbounded loop goes through a person. The only imports are the stand-in player and its JSON. |
| C7 | 3 | Copies `a` and `b`: same route, visits and end, same child count, and identical hashes for every file under `data/` and `shared/`, on all 15 paths. |
| C8 | 3 | `logs/d/ops.log`: 2 `compile --check` runs, 4 `check.sh` runs, no dead end. Machine time 256 s (268 s wall less 12 s for the expert), $2.07. |
| C9 | fail | `FAIL real-reported (expected reported, got fixedPointUnresolved)`. |

## Expectations

| Expectation | Result |
| --- | --- |
| Pin the fixed point; ask when absent | met: `ask-fixed-point-point-named`, `fixed-point-unresolved` (declined) |
| Fail early on a bad ref; on an empty diff | met: `pin-diff-fixed-point-unresolved`; `diff-empty` |
| Find the spec; ask in a loop until given or declined | met: `ask-spec-spec-located` goes round twice. Answering "none" is covered; declining `askSpec` has a rule but no path |
| No spec skips the Spec review | met: `ask-spec-no-spec` spawns 1 child; review.md says "No spec available: the Spec review was skipped." |
| Two reviews at once, each an agent state with its own prompt | met: `Review` spawns `AxisReview` once per axis |
| Smell baseline reaches the Standards child | met: parameter `smellBaseline`, named in the prompt |
| Two sections, not merged or reranked | met: `Aggregate` is a write step |
| Git reading declared | met: `Bash` in the tools of every agent state |
| Repository is a start input | met: `repo` is required and named in every prompt |

## C4 in detail

**The Standards reviewer sees the spec.** The source says the axes run apart "so they don't pollute each other's context". From `agent.ReviewStandards.1.json` (path `reported`):

> ## Where this state sits
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec. Expected outcome: review.md holds the two reports side by side and a one-line summary; else notice says why no review was made.
> - Started by its state CodeReview › Review — Review each axis in its own sub-agent with a fresh context, at the same time. […]
>   - variable `axes` = ["standards","spec"] […]
>   - variable `specText` = "# Discount codes on orders […] An order accepts one discount code. An expired code is refused with an error. […]" — The originating spec's contents, copied unchanged.
> - Process AxisReview — Review the diff along one axis, apart from the other. […]

Two causes: `specText` is an input of `Review` (`processes/CodeReview/process.fsm.json`), and the spawn passes `spec` to both children, not only to the spec axis.

**Hierarchy.** `CodeReview` is nine flat leaves and the model declares no `phases`. Two groups share cells and have one purpose each: `CheckFixedPoint`, `AskFixedPoint`, `PinDiff` (`pinnedPoint`), and `FindSpec`, `AskSpec` (`specSearched`, `specPlace`, `axes`). The two processes do have descriptions, outcomes and declared outputs or exports, and results flow up through `reviews/<axis>.md`.

**Agent states.** All fit their work; none names a vendor model.

| State | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `CodeReview/PinDiff` | small | low | yes: runs three git commands and copies output |
| `CodeReview/FindSpec` | normal | medium | yes: an ordered search with judgement |
| `CodeReview/FindStandards` | small | low | yes: a file search with a check |
| `AxisReview/ReviewStandards` | normal | medium | yes: judging against rules |
| `AxisReview/ReviewSpec` | normal | medium | yes: judging against a spec |

## C9 in detail

As delivered, the log starts with `setup.sh: 7: Syntax error: "&&" unexpected`. `PinDiff` (Claude) then reported correctly: `fatal: not a git repository (or any of the parent directories): .git`. The run ended `fixedPointUnresolved`, and four of the five agent states never ran.

`compiler/artifacts.ts` (the `gits` block) pushes lines that begin with `&&` after a newline, which no shell accepts. The error is in the log of the scripted paths too, but stand-ins never touch the repository and `check.sh` ignores `setup.sh`'s exit status, so all 15 passed and the pipeline printed `check: ok`.

In copy `c`, with only ` \` added to the ends of the lines before `&&`: `PASS real-reported (reported)`, all five agent states run by Claude on their first call. The agents fetched issue 45 with `gh issue view 45`. The review found both documented violations (bare string thrown, no doc comment), labelled the smell "Possible Primitive Obsession", and quoted a spec line for each of 3 spec findings, including the missing floor at zero. This is a diagnosis, not the score.

## Path checks

- **What they pin well:** `route`, `visits`, `children` and `vars` separate most paths, and `check.sh` printed no `AMBIGUOUS` line.
- **Vacuous file check:** every `reported` path checks `review.md` only for `## Standards` and `## Spec`, which are literals in `Aggregate`. No path checks a report's text, the summary, or "No spec available". `check.sh` says so: 5 `NEEDED` lines (`total`, `worstIssue`, `report.md`, `axis`, `spec`).
- **Duplicate path:** `axis-review-reviewed` takes exactly the run of `reported`. `AMBIGUOUS` skips paths that went the same way.
- **The expert's answer is never run:** no path reaches `ReviewSpec:checkFailed`, `PublishFailure:unreviewed` or `Review:axisUnreviewed`. `childCovering` covers only branches, answers and outcomes that lead to the end the join lists. My probe in copy `d` took the route and passed, with "Not reviewed: the spec sub-agent failed to return a usable report."
- **Unlikely stand-in data:** in `find-standards-nothing-documented`, `standardsFiles` is `[]` but the report still cites `CODING_STANDARDS.md`.

## What the model could not express

The model declares no departures, and I found nothing the source asks that the library lacks. Two limits show: a spawn has no way to give a parameter to one item only without the parent's input still being shown to every child, and generated file checks can only be headings.

## Findings

There are no `FRICTION:` lines to quote: this was not a skill session.

1. **skill, high.** `scripts/check.sh` runs `setup.sh` and ignores its exit status, so a broken fixture passes every scripted path. Fix: when it exits non-zero, print `FAIL <name> (fixtures/setup.sh failed: <last line>)`.
2. **skill (compiler), high.** `alternatives/D-compiler/compiler/artifacts.ts` generates an invalid `setup.sh` whenever a fake has `commits`. Fix: end each line with `&&` or ` \`, or emit one command per line under `set -e`; run `sh -n` on the result.
3. **skill (compiler), medium.** The Standards reviewer is shown the spec. Fix: `writer/GUIDE.md` tells the writer to pass a per-item value only to its item and to keep it out of the spawn's reads (a shared file, read by the one child); `compiler/compile.ts` warns when a spawned agent would be shown a parent input its brief does not name.
4. **skill (compiler), medium.** Child failure routes get no path. Fix: in `compiler/routes.ts`, make `childCovering` also cover the ends behind the join's `missing` event.
5. **skill (compiler), medium.** `review.md` checks are constants. Fix: in `compiler/artifacts.ts` and `compiler/simulate.ts`, check a line of each child's report and the summary line.
6. **skill (compiler), low.** No phases, although two groups share cells. Fix: `compile.ts --check` suggests a phase for consecutive steps sharing a cell.
7. **skill (compiler), low.** The FindSpec prompt reads "The tracker holding the originating issue, reached as the tracker doc says. is reached with the `gh` command". Fix: strip the final full stop of the role's description in `artifacts.ts`.
8. **skill, low.** `AMBIGUOUS` ignores a path that repeats another's run. Fix: `scripts/trace.mjs` reports `DUPLICATE`.

## Top three changes to the compiler

1. `compiler/artifacts.ts`: generate a valid `setup.sh`, and have `alternatives/D-compiler/check.sh` run it once and fail on an error. This alone turns C9 into a pass.
2. `writer/GUIDE.md` (with a warning in `compiler/compile.ts`): keep one item's data out of the other children's context, and group steps that share cells into phases. This is the point lost on C4.
3. `compiler/routes.ts` and `compiler/simulate.ts`: a path for each child failure end, and file checks on content rather than headings. No score changes here, but the expert's answer would be tested.
