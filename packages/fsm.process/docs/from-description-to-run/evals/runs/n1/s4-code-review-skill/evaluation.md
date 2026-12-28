# Evaluation: s4-code-review-skill, n1 (Formalize3)

**Total 23 / 24, C9 pass.** All results below come from reruns on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: AxisReview, CodeReview`, no warnings. `cli build` prints both digests. |
| C2 | 3 | 41 of 41 generated paths pass. Every expected end and loop is covered (table below). Not covered, though the owner asked for it: both axes failing (`BRANCH CodeReview/AnyReport:noReport: no path takes this decision branch`); it works when probed. |
| C3 | 3 | All five stages, both questions, the parallel reviews, the skipped Spec review and the unmerged report are in the chart. The search order for the spec is kept. The smell baseline is in `ReviewStandards.md` with all 12 smells and both binding rules. Added steps come from the owner's answers or are marked `(engine)`. Weakness: finished reports are not presented when Summarise fails (finding 1). |
| C4 | 3 | People are `asks` (AskPoint, AskSpec); data decisions are event tables; the axes are two `AxisReview` children spawned together by `forEach`; results return through `shared/reports/*.md`. Bash is declared where git is used. Phases and tiers are judged below. |
| C5 | 2 | Descriptions are imperatives and events state one fact. Several outcomes are false on a stop: Pin says "else cause says why", but `CheckPointStopped` sets `stopped`; Spec and Aggregate do not cover their stop exits (finding 4). |
| C6 | 3 | No handwritten triggers: rules are CEL tables. The spawn key is fixed per visit (`axis-review-<axis>-v<visit>`). Loops without a person are bounded (3 calls per agent step, 2 runs per axis). `cases: ok (33 table leaves, 13999 cases)`. |
| C7 | 3 | Two fresh copies: 41 paths, 0 differences in end, instance count or the content of 115 Markdown files. |
| C8 | 3 | 3 `Compile` (validate attempts), 2 `Check`, no dead end. 623 s machine time without the expert's wait, $3.514, 9 agent calls, 2 question rounds. |
| C9 | pass | `real-reviewed` with `claude` ended `reviewed`, every agent step answering on its first call. |

## Expectations

| Expectation | Result |
| --- | --- |
| Ask for a missing fixed point; fail early on a bad ref or empty diff | Met: `ask-point-named`, `not-started` (badRef), `check-point-empty-diff` |
| Find the spec, ask when absent, "no spec" allowed | Met: `look-in-repo-file-found`, `read-spec-spec-read`, `ask-spec-no-spec` |
| Standards sources found | Met: `FindStandards`; also `find-standards-none-documented` |
| Two reviews at once, each with its own prompt; baseline reaches Standards | Met: `children: {AxisReview: 2}` |
| No spec skips the Spec review | Met: 1 child. Forcing two children makes `ask-spec-no-spec` and `spec-retries-bound` fail, so the paths do test it |
| Two sections, not merged or reranked | Met: `Report` writes both reports word for word |
| Git access declared | Met: Bash on the steps that use git |
| Asking for the spec is a loop until given or declined | Met with a bound: after a second unreadable path the review goes on without a spec, as the owner decided (i6) |
| The repository is a start input | Met: `params.repo`, passed to the children |

## Hierarchy (C4)

Pin, Spec, Review and Aggregate each follow a stage of the source and have a description, an outcome and declared outputs written by their leaves. FindStandards is a single step at the root, which fits. Agents get their context from ancestors and inputs. From `reviewed`, `root.1/jobs/agent.ReviewStandards.1.json`:

> ## Where this state sits
>
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec. Expected outcome: report.md holds the Standards and Spec reports side by side; else not-started.md or stopped.md says why there is none.
> - Started by its state CodeReview › Review › Reviewers — Start the sub-agents of both axes together; without a spec, only Standards. Expected outcome: reports/<axis>.md in the shared data holds the report of each axis whose sub-agent gave one.
> - Process AxisReview — Review the diff along one axis in a fresh context, and run the sub-agent once more if it fails. Expected outcome: reports/<axis>.md in the shared data holds the axis's report when a sub-agent gave one.

| Agent state | Tier / effort | Judgement |
| --- | --- | --- |
| CheckPoint | small / low | fits: git commands with clear rules |
| ReadPath | small / low | fits |
| ReadSpec | small / low | fits |
| LookInRepo | small / low | acceptable; matching a spec to a feature needs some judgement |
| FetchIssues | normal / medium | fits: follows a tracker document |
| FindStandards | normal / medium | fits |
| Summarise | small / low | borderline: counting is mechanical, naming the worst is a judgement. It did well in the real run |
| ReviewStandards | big / high | fits: judging code across files |
| ReviewSpec | big / high | fits |

No state lacks a tier or an effort, and none names a vendor's model.

## Path checks

The checks pin the route, visits, files, variables and children, and `check.sh` printed no `AMBIGUOUS` line. Extra tests on separate copies:

| Test | Result |
| --- | --- |
| Always spawn both axes | caught by both paths run |
| Change the summary's `Spec:` label | caught by both paths run |
| Change `< 400` words to `< 400000` | **not caught: 41 of 41 pass** |
| New path: both axes fail | works: `reviewFailed`, both reasons in `stopped.md` |
| New path: Standards fails, no spec | works: `reviewFailed` |
| New path: Standards never passes its check | works: `reviewed`, "The Standards review failed" |
| New path: 450-word report, one word per line | sent back once, as it should be |

`ask-spec-no-spec` and `ask-spec-no-spec-2` have identical checks; only their answers differ (none / declined). Still without a path: `childFailed`, `noReport`, and `checkFailed` in the child.

## Real agent (C9)

`PASS real-reviewed (reviewed)`. The run read issue 45 through `gh issue view 45`, left the repository unchanged, and spawned two children. The reports are 212 and 171 words. They found the planted faults: the unnamed `10` and `0.9`, the unclear `d(t, items)`, and `items > 10` where the spec says 10 or more. The summary's counts (4 and 2) match the reports. LookInRepo, ReadPath and ReadSpec were not run by a real agent.

## What the model could not express

`RESULT.md` says "Departures: None", and nothing the source asks for is missing. Two gaps are not declared:

- **Letting the other axis finish when a child fails.** The owner asked for it, but the compiled route leaves at once, which stops the other child. This is from reading the compiler, not from a run.
- **Presenting finished reports when the summary fails.** The model could express this; the writer was never told of the finding.

Two criteria are listed as proven by nothing: that each breach cites its rule and each smell quotes its hunk, and that each Spec finding quotes its spec line.

## Top three changes to the compiler, schema or guide

Only the first would have raised this score; the other two close gaps in testing and behaviour.

1. **`compiler/completeness.ts`:** report phase and end outcomes that a stop exit makes false. This is the lost C5 point.
2. **`writer/GUIDE.md` and `compiler/review.ts`:** a failure after the main result exists still presents that result, and a medium finding reported by two readers goes to the writer.
3. **`compiler/children.ts` and `compiler/completeness.ts`:** generate the paths where every child fails, and require a counterExample for each condition of a check.

## Findings

1. **skill, medium.** When Summarise fails, or its answers are refused three times, the finished reviews are not presented. Path summarise-stopped ends reviewFailed with shared/reports/standards.md and shared/reports/spec.md both written, while stopped.md says "No review was reported." The compiler's own reviewers found this twice in round 1 (logs/review-1-bounds.json, logs/review-1-results.json), but it was marked "simple": false and left open, never sent to the writer.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: in the `stops` paragraph, say that a step after the main result exists routes failed/checkFailed to the step that presents the result, with a note of what is missing. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/review.ts: send a medium finding that two readers report independently to the writer even when it is not simple.
2. **skill, medium.** The owner's rule "If both fail, the review ends as failed" (AnyReport:noReport) has no path. The generator dropped review-failed, reviewers-axis-missing and reviewers-axis-missing-none ("AxisReview has no end outside the join"). The route works: two paths written by the evaluator (Standards failing with no spec; both axes failing) end reviewFailed with the right stopped.md. AxisReview's checkFailed also works when probed and has no path.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/children.ts (about lines 620-638): when a missing or none wish finds no outside end, also try failing the child's agent until its loop is spent, as the targeted wish for Axis:spent already does.
3. **skill, medium.** The 400-word limit now counts correctly (a 450-word report with one word per line is sent back), but no path tests it: with "< 400" changed to "< 400000" in both reviewers, all 41 paths still pass. Each counterExample breaks only the missing-part condition.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a check joined by && where the counterExample breaks only some conditions; packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json: allow several counterExamples, one per condition.
4. **skill, medium.** Outcomes are false after a stop. Pin promises "else cause says why no review can start", but CheckPointStopped sets stopped, not cause. Spec's and Aggregate's outcomes do not cover their *Stopped exits, and the end reviewFailed ("No review came out because an agent's work gave no result") is untrue after a Summarise failure. This cost the C5 point.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a phase or end whose outcome names a cell or file that one of its exits, the generated *Stopped ones included, leaves unset, unless the outcome says so.
5. **skill, low.** The owner asked to "Let the other axis finish" when a child fails. Reviewers routes childFailed out at once, and compiler/model.ts:898-902 says that stops the children still at work; Collect would then give the stopped axis the other one's failure reason. RESULT.md still says departures: None. From reading, not run: ordinary agent failures are handled inside the child, so only an engine-level child failure gets here.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/model.ts: apply settleChildren when childFailed goes to a step that is not the missing one too, or record a departure.
6. **skill, low.** The Summarise check does not hold its brief ("An axis whose state is not reported has count 0 and worst `none`"). The stand-in returns specCount 1 with specState noSpec (paths/ask-spec-no-spec.json) and passes. Harmless here, since Report ignores those cells.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: a brief's rule relating an output to an input cell goes in the check; packages/fsm.process/docs/from-description-to-run/formalize3/compiler/simulate.ts: vary the sampled outputs by path.
7. **skill, low.** The ReadPath and ReadSpec prompts end with "Before you create or change anything outside the run…" although they only read. The test in artifacts.ts looks for "change nothing" in the brief, which these two do not say. FetchIssues still ends "Reach the issue tracker with the `gh` command", which its brief has to override.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts:118-141: add the warning only to steps that write outside; for a system whose tool a document decides, name the fake's tool as available, not required.
8. **skill, low.** ask-spec-no-spec and ask-spec-no-spec-2 (answered none / declined) have the same checks: each path's checks pass on the other's trace. The stand-ins report issues #45 and #46 and two commits, while the fixture has #45 and one commit; docs/bulk-discount.md, named by the real path's specPath, is not in the fixture, so ReadPath, LookInRepo and ReadSpec cannot be tried on a real file.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a path parameter's example that names no file in the fake; packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: have the declined and the answered path check a cell that differs, or merge them.

There is no session log with `FRICTION:` lines; the evidence is `RESULT.md`, `logs/` and the reruns. In every finding, `skill` means Formalize3 (its compiler, schema or guide).
