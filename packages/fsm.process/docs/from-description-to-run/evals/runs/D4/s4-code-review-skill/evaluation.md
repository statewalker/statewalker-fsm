# Evaluation: s4-code-review-skill, D4 (alternative D, the compiler)

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts, one after the other. **Total 22 / 24; C9 pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: AxisReview, CodeReview`, no warnings. `check.sh`: `validate: ok; build: ok`, `routes: ok`, `cases: ok (13 table leaves, 6267 cases…)`. |
| C2 | 3 | All 17 scripted paths print PASS on both copies. Coverage against `expectations.md` is below. `check.sh` still exits 1, only because of its two `AMBIGUOUS` lines. |
| C3 | 3 | Every stage, decision, person and parallel group is in the chart. The smell baseline is carried in full (`processes/CodeReview/process.json`, default of `smellBaseline`). The sequence and the spec search order are the source's. The stop at `trackerMissing` rests on the expert's answer and is recorded. |
| C4 | 2 | Primitives and tiers are right, but there is no composite at all: see "Hierarchy". |
| C5 | 2 | Event descriptions name one fact and descriptions are imperatives. Three outcomes state a route, not a checkable fact: `FixedPoint` ("…or the user is asked for one"), `Tracker` ("With a tracker document the review goes on; …"), `Axis` ("Each axis goes to its own reviewer."). |
| C6 | 3 | Rules are CEL tables over declared data. The spawn key is fixed per visit (`"axis-review-" + item + "-v" + state.visit`). Agent loops stop after 3 rounds (`checkFailed`). The one unbounded loop goes through a person (`AskSpec`). |
| C7 | 3 | Same end, instance count, file names and contents (`report.md`, `findings.md`, `results/*`) for all 17 paths on both copies. |
| C8 | 3 | `LOG.md`: 2 `compile.ts --check` runs, 4 `check.sh` runs, 242 s machine time (253 s less 11 s for the expert), $1.88, no dead end. |
| C9 | pass | `check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)`; each of the five agent states passed on its first call. |

## Expectations

| Expectation | Result |
| --- | --- |
| Ask for the fixed point when absent | met: `ask-fixed-point-point-given`, `ask-fixed-point-no-diff` |
| Fail early on a bad ref | met: `no-diff` |
| Empty diff stops early | met by the same end and event (`noDiff`). No path plays it: the only stand-in notice is "The fixed point does not resolve…" |
| Missing spec asked for in a loop, until given or declined | met: `ask-spec-spec-pointed` (two rounds), `ask-spec-no-spec`. The decline is on no path; my probe of it ended `reviewed` with one child |
| No spec: Spec review skipped | met: `axes` is `["standards"]`, one child, and the report says "no spec available, the Spec axis was not reviewed" |
| Two reviews at once, own prompts | met: one `AxisReview` child per axis; in the C9 run they started 5 ms apart |
| Smell baseline reaches the Standards child | met: "Mysterious Name" is in the `ReviewStandards` prompt and not in the `ReviewSpec` prompt |
| Two sections, no merge or rerank | met: `Aggregate` copies the two reports under their headings |
| Git access declared | met: `Bash` in the tools of all five agent states |
| Repository is a start input | met: the parameter `repo`, passed to the children |

## Hierarchy (C4)

`model.json` has no `phases` in either process, so `CodeReview` is eight leaves in a row. The source has numbered stages whose steps share cells: "Pin the fixed point" (`FixedPoint`, `AskFixedPoint`, `PinDiff` share `fixedPointRef` and `logCommand`) and "Identify the spec source" (`FindSpec`, `AskSpec` share `specNote` and `specPointer`). `writer/GUIDE.md` asks for a phase in that case. The writer had one and removed it while clearing findings (`logs/d/fix-transcript.txt:48`: "The `SpecSource` phase is gone."). By my reading of `prunePhases` in `compiler/chart.ts`, both phases would be kept: two cells shared, and at most four crossing.

The effect shows in the prompts. `FindStandards` in the `reviewed` path sees only the root:

> ## Where this state sits
>
> - Process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: report.md holds the Standards and Spec reports side by side with a one-line summary; else notice says why no review ran.

The child gets a proper chain (`ReviewStandards`, same path):

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, …
> - Started by its state CodeReview › Reviews — Review each axis at the same time, each in its own fresh context. …
> - Process AxisReview — Review the diff along one axis, Standards or Spec, away from the other axis's context. …

Results do flow up: `AxisReview` exports `results/*.md` and `results/*-summary.md`, and `Aggregate` reads them.

## Agent states

| State | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `CodeReview/PinDiff` | small | medium | tier fits; `low` would do for running three git commands |
| `CodeReview/FindSpec` | small | medium | fits: an ordered search with some matching |
| `CodeReview/FindStandards` | small | medium | fits |
| `AxisReview/ReviewStandards` | normal | medium | fits |
| `AxisReview/ReviewSpec` | normal | medium | fits |

None names a vendor's model.

## The real-agent run (C9)

- `gh issue view 42` was called once; `FindStandards` returned both standards files.
- Standards (145 words): four findings, three hard violations each citing file and rule, and one smell labelled "Possible Mysterious Name" as a judgement call.
- Spec (165 words): two findings, each quoting the spec line. It found the missing rounding, which the scripted spec text leaves out.
- `report.md` keeps the two sections and ends with a one-line summary with a total and a worst issue per axis. `findingCount` (4 and 2) matches the reports.

## The path checks

- **The report checks are nearly vacuous.** Every path ending `reviewed` checks `report.md` for the two headings only. In a copy I replaced the "no spec available…" note with `MUTATED` and renamed the `Summary:` line: `ask-spec-no-spec` and `reviewed` still printed PASS.
- **The missing-report route has no path.** The compiler generated `reviews-axis-unreported`, but it dropped it: the children "play their default rows", so no axis fails. The route itself works: with one malformed `ReviewSpec` row my probe took `Reviews:axisUnreported` and the report said "no valid report came back".
- **Duplicate path.** `axis-review-published` plays the same run as `reviewed`. `check.sh` marks both `AMBIGUOUS`.
- **Not pinned:** `findingCount`, `worstFinding`, `findings.md` and the `axis` parameter (the four `NEEDED` lines).
- The other paths are pinned by their route, visits, child count or variables.

## What the model could not express

- The one recorded departure: the two sub-agents are one child process routed by its axis, because a spawn starts one process for all its items. Behaviour is unaffected; both axes run at once with only their own inputs.
- Nothing the source asks for is missing. Two of its rules are left to the agent and not checked: that `CODING_STANDARDS.md` and `CONTRIBUTING.md` are listed when they exist (only in `FindStandards`' outcome), and that a bad ref or an empty diff is really so (`PinDiff`'s claim).

## Top three changes to the compiler

1. `compiler/artifacts.ts`: for a `missing` hop, give one child malformed or failing rows, as is done for `childFailed`, so that `reviews-axis-unreported` runs and is kept.
2. `compiler/simulate.ts`: fill `shared` from the children's write steps before evaluating a parent's write (it is `{}` today), and check the literal lines the content produces, not only headings and lines holding a variable. This pins the no-spec note, the summary and the results handed over.
3. `writer/GUIDE.md` and `compiler/compile.ts`: report steps that share cells but have no phase, and tell the writer to move a cell flagged by D2 into its phase, not to delete the phase. This is the change that would have raised a score (C4).

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill | high | Report checks hold on headings only, so a wrong report passes. | `compiler/simulate.ts`: change 2 above. |
| skill | high | No phases, though two stages share cells; `PinDiff`, `FindSpec` and `FindStandards` see only the root's context. | `writer/GUIDE.md`, `compiler/compile.ts`: change 3 above. |
| skill | medium | The missing-report path is generated with rows that cannot take its route, then dropped. | `compiler/artifacts.ts`: change 1 above. |
| skill | medium | An empty diff is on no path; it shares `noDiff` with a bad ref and one example. | `model.schema.json`, `writer/GUIDE.md`: allow several `examples` per outcome when it covers several causes; `compiler/artifacts.ts`: one path per example. |
| skill | low | Three decision outcomes state a route. | `writer/GUIDE.md`: a decision's outcome names the cell set or the fact established; `compiler/model.ts`: flag "goes on", "goes to", "is asked". |
| skill | low | `axis-review-published` duplicates `reviewed`. | `compiler/artifacts.ts`: drop a child route equal to the default one. |
| skill | low | `FindSpec`'s prompt reads "The issue tracker holding the originating issues. is reached with the `gh` command". | `compiler/artifacts.ts:39`: strip the description's final full stop. |
| engine | low | `check.sh` exits 1 when every path passes and only `AMBIGUOUS` lines remain, while the D pipeline's own check ends `check: ok`. | `scripts/check.sh`: say in its last line why it fails, or treat `AMBIGUOUS` as a warning. |

There are no `FRICTION:` lines to quote: this run has no session log.
