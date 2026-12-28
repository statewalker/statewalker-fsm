# Evaluation: s4-code-review-skill, r3 (Formalize3)

**Total 23 / 24. C9: pass.** Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict` prints `valid: AxisReview, CodeReview` with no warning; `check.sh` prints `validate: ok; build: ok`. |
| C2 | 3 | 34 of 34 paths PASS in both copies, and every end and loop of `expectations.md` has a path. Four pairs are on no path (`SpecSource/AskSpec:specUnanswered`, `RunReviews:childFailed`, `AnyReport:reviewFailed`, `RunReviewsChildFailed:runReviewsChildFailed`). I probed the first and third, and both work. The other two are unproved. |
| C3 | 3 | Every step, person, branch and parallel group of the source is in the chart (table below). The added routes (`trackerMissing` stops the run, `reviewFailed`, one axis reported alone) come from the expert's answers in `logs/expert/r1/answers.json`. |
| C4 | 3 | The user's steps are `asks`. The two axes are one child process spawned over `vars.axes` and joined. Reports return through shared files. Every agent state has a prompt, a stand-in, tools, a tier and an effort. Code writes `review.md`, so it cannot merge or rerank. |
| C5 | 2 | Events name one fact and descriptions are imperatives, but several outcomes are false on routes that exist. `SpecSource` says "specStatus says whether there is a spec, and spec holds it"; after `reviewFailed` only `notice` is set. `FindStandards` has the same gap, and so do `ReviewStandards` and `ReviewSpec` after `repositoryDown`. `FixedPoint` does it right ("or notice says why…"). |
| C6 | 3 | Event tables only, no trigger code. Agent loops have `rounds.max` 3. The `ReadSpec`/`AskSpec` loop passes through a person. The spawn key is fixed per visit. One check is wrong (finding 1). |
| C7 | 3 | Copy `a` against copy `b`: 34 paths, 0 differ, in end, instance count and the content of every `.md` file. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, 2 agent calls, 1 question round, 331 s machine time, $1.561. No dead end. |
| C9 | pass | `check.sh real claude real-reviewed`: `PASS real-reviewed (reviewed)` in 54 s. Five agent states ran on `claude`, one call each. `ReadSpec` was not on this path. |

## Expectations

| Expectation | Result |
| --- | --- |
| Pin the fixed point; ask when absent; fail early on a bad ref or an empty diff | Met: `ask-point-point-answered`, `no-fixed-point`, `empty-diff` |
| Find the spec, ask when absent, loop until given or declined | Met. "There is none" is on a path; turning the form down is not, but my probe of it passed |
| Find the standards sources | Met: `namedStandards` must be within `standardsSources` |
| Two reviews at once, each with its own prompt; the smell baseline reaches Standards | Met. The full baseline is in the prompt's inputs |
| No spec: skip the Spec review | Met: `ChooseAxes` spawns one child |
| Two sections, no merging or reranking | Met |
| Git access declared | Met: `Bash` in `agent.tools` |
| Repository is a start input | Met: the required parameter `repo` |

## Hierarchy and agent states (C4)

`FixedPoint` and `SpecSource` are real phases, each with a description, an outcome and outputs written by its leaves. The remaining steps sit directly under the root, which is reasonable for single steps.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `CodeReview/FixedPoint/PinPoint` | small | low | Right: runs git and copies |
| `CodeReview/SpecSource/FindSpec` | normal | medium | Right: an ordered search with judgement |
| `CodeReview/SpecSource/ReadSpec` | small | low | Right: opens one place |
| `CodeReview/FindStandards` | normal | medium | Acceptable |
| `AxisReview/ReviewStandards` | normal | high | Right: judges code against rules |
| `AxisReview/ReviewSpec` | normal | high | Right |

No `agent.model` is set. The `ReviewSpec` prompt of the C9 run says:

> ## Where this state sits
> - Part of the process CodeReview — Review the changes since a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: review.md holds the Standards and Spec reports side by side with a one-line summary, a failed axis marked as not completed; where there is no report at all, notice says why and review.md is absent.
> - Started by its state CodeReview › RunReviews — Run one review per axis, at the same time. […]
>   - variable `axes` = ["standards","spec"]
> - Process AxisReview — Review the diff along one axis, Standards or Spec, apart from the other. […]

The context comes from the ancestors and the declared inputs.

## C9 output

The review is good. Standards has three hard breaches (two for magic numbers, one for a missing JSDoc comment) and one duplicated-code smell given as a judgement call. It skips formatting because prettier enforces it. Spec finds the missing receipt line, the unrequested coupon and the `> 10` error, and quotes the spec line each time. `FindSpec` fetched issue 12 through the fake `gh`, and the agents left the repository clean.

## Path checks

No `AMBIGUOUS` line. I broke copies of the chart in eight ways and ran all 34 paths on each:

| Change | Paths that failed |
| --- | --- |
| Smell baseline not passed to the child | 17 |
| Standards sources not passed | 16 |
| Spec not passed | 13 |
| `AskSpec` no longer shows where the spec was looked for | 10 |
| A baseline smell may be marked hard | 1 |
| 400-word check removed | **0** |
| Text for "you did not answer" removed | **0** |
| Notice for "no axis was reviewed" changed | **0** |

The last two sit on the branches no path takes. The first of the three zeros is finding 1.

Probes I added, all ending as they should:

| Probe | End |
| --- | --- |
| The user turns down the question about the spec | `reviewed` |
| The tracker is down, then the user turns the question down | `reviewed` (finding 3) |
| Both axes cannot read the repository | `reviewFailed`, the notice gives both reasons |
| Standards fails and there is no spec | `reviewFailed`, the notice gives the reason |
| A 900-word report, one word per line | `reviewed`: **accepted, though the limit is 400** (finding 1) |

## Findings

1. **medium, skill (guide and compiler): the 400-word limit does not hold, and nothing tests it.** The check is `outputs.report.split(" ").size() < 400` (`model.json:1474`, `:1581`), which counts spaces and not line breaks. A 900-word report with one word per line was accepted. Removing the check fails no path, because the one `counterExample` breaks a different condition. Fix: in `formalize3/writer/GUIDE.md`, say how to count words over any whitespace; in `formalize3/compiler/completeness.ts`, report a check of several conditions whose `counterExample` breaks only one.
2. **medium, skill (compiler): the paths for "no report at all" and "did not answer" are dropped.** RESULT.md: "path any-report-no-report dropped: … AnyReport sends reportThere, not reviewFailed" and "path ask-spec-spec-unanswered-standards-only dropped", for the same reason. The first needs every child to end on `notReviewed`, but the children are led off their first end only for ends outside the join. The second fails only because it was routed on to `reviewFailed`. Both routes carry the owner's answers. Fix: in `formalize3/compiler/children.ts`, let every child take another joined end when a later decision needs it; in `formalize3/compiler/routes.ts`, send a strayed path on from the event the decision really sends.
3. **medium, skill (guide): the report hides that the tracker was down.** When the commits name #12, the tracker does not answer and the user turns the question down, `review.md` says only "no spec available (you did not answer where the spec is)". The writer noticed this itself (`LOG.md`, Answer 1). Fix: in `formalize3/writer/GUIDE.md`, a final document names each outside system that failed on the way.
4. **medium, skill (compiler): outcomes that a failure event makes false are not reported.** This is what cost the C5 point. Fix: in `formalize3/compiler/completeness.ts`, report a step or phase whose outcome names a cell that one of its events leaves unset, unless the outcome says so.
5. **low, skill (compiler): a failed child stops the other axis.** From reading, not tested: `childFailed` makes `RunReviews` leave at once (`compiler/model.ts`, the comment on `settleChildren`). The owner wants the other axis kept. Agent failures are routed inside the child, so only an engine-level failure of a child gets there. Fix: apply `settleChildren` also when the join lists every end of the child.
6. **low, skill (compiler): generated text and inputs that do not fit.** The `ReadSpec` prompt says "Before you create or change anything outside the run…", though it only reads. `PinPointStopped`, `FindStandardsStopped`, `ReviewSpecStopped` and `RunReviewsChildFailed` declare inputs they do not use. Fix: `formalize3/compiler/chart.ts` and `formalize3/compiler/artifacts.ts`.

## What the model could not express

- The model declares no departure, and I found nothing the source asks for that is missing.
- The smell baseline is a start parameter with a default, so a caller can replace it, while the source says the axis "always carries" it.

## Top three changes

1. `formalize3/compiler/completeness.ts`: report outcomes that one of the step's own events makes false. This is the only change here that would have raised the score (C5).
2. `formalize3/compiler/children.ts` with `formalize3/compiler/routes.ts`: generate the paths where every child reports a failure, and reroute strayed paths instead of dropping them.
3. `formalize3/writer/GUIDE.md` with `formalize3/compiler/completeness.ts`: a correct word count, and a counter-example for each condition of a check.
