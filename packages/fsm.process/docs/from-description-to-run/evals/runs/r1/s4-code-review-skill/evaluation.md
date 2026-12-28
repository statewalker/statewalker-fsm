# Evaluation: s4-code-review-skill, r1 (Formalize3)

Total **21 / 24**; C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the scripts.

The library was compiled from `model.json`. No session followed the skill, so there are no `FRICTION:` lines to quote.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `cli validate --strict processes`: `valid: AxisReview, CodeReview`, exit 0, no warnings. `cli build`: two bundles, exit 0. |
| C2 | 3 | Every end and loop in `expectations.md` has a passing path (table below). Scored by the rubric's share of *expected* paths. One extra generated path, `read-spec-stopped`, **fails its checks**, so `check.sh` exits 1: 30 of 31 pass. Its run does end `reviewed`. |
| C3 | 3 | Every stage, decision, wait and parallel group is in the chart, and nothing is invented. Extra ends and routes are marked `(assumed)` or `(engine)`. The three out-of-scope rows give fair reasons. |
| C4 | 2 | The primitives, tiers and hierarchy are right. An unreported child loses its reason: `obstacle` never reaches the parent or the report. |
| C5 | 2 | Descriptions are imperatives. `MAPPING.md` "Goals" omits the composites `FixedPoint` and `SpecSource`; two decision outcomes state no checkable fact. |
| C6 | 3 | No hand-written triggers: CEL tables, one event at a time. Agent loops stop at 3 rounds; the only unbounded loop has a person in it. The spawn key is fixed by axis and visit. The stand-in code imports only its own files. |
| C7 | 3 | Copies `a` and `b` gave the same result on all 31 paths: same verdict, instance count and `.md` file hashes. `check.sh` output differs only in timings. |
| C8 | 2 | 4 `Compile` visits (validate attempts), 3 `Check` runs, 2 `Fix` calls. $1.938, 432 s of machine time without the expert's wait. It ended `unverified`, with the one failing path left. |
| C9 | pass | `check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)`. |

## Expectations

| Expectation | Result |
| --- | --- |
| Ask for the fixed point when absent | `ask-fixed-point-pointed`, `-asked-again`, `-not-pointed`: pass |
| Bad ref fails early | `no-fixed-point` (`Pin:noFixedPoint`): pass, no child spawned |
| Empty diff stops early | `empty-diff` (`emptyDiff`): pass, no child spawned |
| Find the spec, ask when absent, loop until given or declined | `read-spec-spec-read`, `read-spec-spec-unreadable` (asked three times), `ask-spec-no-spec`, `ask-spec-no-spec-2` (declined): pass |
| No spec skips the Spec review | `axes = ["standards"]`, so one child; the report says "No spec available: the Spec sub-agent was skipped." |
| Two reviews in parallel, one prompt each | `Review` spawns `AxisReview` per item of `vars.axes`; `ReviewStandards` and `ReviewSpec` have separate prompts |
| Smell baseline reaches the Standards child | All 12 smells are in `prompts/ReviewStandards.md` |
| No merge, no rerank | `Aggregate` is code: it copies each report under its own heading |
| Git access declared | `Bash` is in the tools of every agent state that runs git |
| Repository is a start input | `repo` is a parameter, passed to the children and to the agent states |

## C4 in detail

**Hierarchy.** `FixedPoint` and `SpecSource` are real phases with one purpose each, a description, an outcome and declared `outputs` that their leaves write. The two reviews are a child process.

**Agent states**

| State | Tier | Effort | Fits |
| --- | --- | --- | --- |
| `CodeReview/Pin` | small | low | yes: git commands and a check |
| `CodeReview/FindSpec` | small | low | yes: ordered lookup and copying |
| `CodeReview/ReadSpec` | small | low | yes: fetch and copy |
| `CodeReview/FindStandards` | small | low | yes: search and list |
| `AxisReview/ReviewStandards` | normal | medium | yes: judging against rules |
| `AxisReview/ReviewSpec` | normal | medium | yes: judging against a spec |

None names a vendor's model.

**Context.** From `a/.home/reviewed/runs/<run>/instances/root.1/jobs/agent.ReviewStandards.1.json`:

> ## Where this state sits
>
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: report.md holds the axes' reports side by side and a one-line summary; else problem says why there is no review.
> - Started by its state CodeReview › Review — Review each axis in a sub-agent of its own, at the same time; the Spec axis only when there is a spec. Expected outcome: The shared data holds axes/&lt;axis&gt;.md and axes/&lt;axis&gt;-summary.md of every axis reviewed.
>   - variable `axes` = ["standards","spec"] — The axes to review: standards always, spec only when there is a spec.
>   - `spec.md` (the parent's file, not in your folder) — Where the originating spec comes from, and its contents word for word.
> - Process AxisReview — Review the diff along one axis, apart from the other, for the side-by-side report. […]

The context comes from the ancestors, not from hand-written text.

**The lost reason.** On `any-report-some-reported` the reviewer returns `"obstacle":"The diff command failed: not a git repository."`. The report says only "No report was obtained from the Standards sub-agent".

**A failed child.** The owner asked that one failing axis should not cancel the other. The compiler turns an agent failure or exhausted rounds into the normal end `axisUnreported`, so the other axis finishes. A failure outside the agent states still sends `childFailed`; that leaves `Review`, and the engine then cancels running children (`src/core/engine.ts`, `onVisitEnd`). No path takes `Review:childFailed`.

## The failing path

`read-spec-stopped` goes round `AskSpec` → `ReadSpec` twice, each time using all 3 calls. The compiler numbers its stand-in rows 1, 2, 3, **2, 3, 4** instead of 1 to 6, because `formalize3/compiler/routes.ts:851` adds 1 to each hop of the second round, whatever number of visits the round holds. Visit 4 then gets the wrong expected reason and the stand-in refuses it.

I renumbered the rows 1 to 6 on a copy and dropped that path's expected inputs for `ReadSpec` visits 2 and later: `PASS read-spec-stopped (reviewed)`. The process itself is sound; only the generated test data is wrong. The writer cannot fix this from the model.

## The path checks

- **Distinct:** no two paths have the same checks, and `check.sh` prints no `AMBIGUOUS` line. Routes, visit counts and `specAnswer` tell near-twins apart.
- **Parameters never varied:** every path has the same `trackerDoc` and an empty `specPath`. The "run `/setup-matt-pocock-skills`" sentence, which an owner's answer asked for, is never tested. I tested it on a copy with `trackerDoc: ""` (dropping that path's expected inputs) and it works. No path uses the spec path argument.
- **Fixture mismatch:** `no-fixed-point` and `empty-diff` use `since: main`, which resolves in the fixture and has a diff. The stand-ins also name `src/invoice.js` and `docs/style.md`, which the fixture lacks. Real agents could not reproduce the two ends.
- **Weak checks:** on `spec.md` only the headings are checked.
- **Coverage warnings:** the cases layer reports `NO CASE` for `specFindings` and `someReported`. Paths do take both.

## C9

The run took five agent calls: `Pin`, `FindSpec`, `FindStandards` (Haiku 5.5), then `ReviewStandards` and `ReviewSpec` in parallel (Sonnet 5.6), each accepted on its first call. `ReadSpec` was not reached.

- `spec.md` holds issue #45 word for word, fetched through the fake `gh`.
- `report.md` has 5 Standards findings (3 hard violations citing `CONTRIBUTING.md`, 2 smells as judgement calls) and 4 Spec findings, each with its quote. They are correct for the fixture: both thresholds are off by one, and no invoice shows the discount.
- The totals in the summary match the reports, and there is one worst issue per axis.

## What the model could not express

`RESULT.md` lists no departures, and I found nothing the source asks for that is missing. Limits seen:

- "Do not cancel the other child" is only partly covered: `childFailed` always leaves the spawning state.
- An end of a child carries no reason to its parent unless the writer adds a shared write.
- Work-in-progress changes are not reviewed. This is recorded as an assumption, and follows the source's own `...HEAD` command.

## Top three changes to Formalize3

1. **`formalize3/compiler/routes.ts` (line 851):** in the repeated round, offset each hop's visit by the number of visits that step made in the first round. This makes the run verified.
2. **`formalize3/writer/GUIDE.md` (the spawn paragraph), with a check in `compiler/completeness.ts`:** when a child has an end outside the join, its reason must reach the parent through the shared data and be used there. This would raise C4.
3. **`formalize3/compiler/docs.ts` (line 148, "Goals"):** add a row per phase, with its outcome and the leaves that write each declared output. This would raise C5.

## Findings

Targets follow `criteria.md`; `skill` here means the Formalize3 compiler and its guide.

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill | high | Second-round stand-ins are misnumbered when a round holds several calls | `compiler/routes.ts:851` |
| skill | medium | A child's failure reason is lost | `writer/GUIDE.md`, `compiler/completeness.ts` |
| skill | medium | Branches on start parameters get no path | `compiler/routes.ts`: one path per value a CEL rule or write tests as empty |
| skill | medium | "Goals" leaves out the phases | `compiler/docs.ts:148` |
| skill | low | Stand-in data contradicts the fixture | `compiler/completeness.ts`: compare examples naming repository files or refs with the fixture |
| skill | low | The user's form shows internal names: "ReadSpec stopped: its answers did not pass the check" | `writer/GUIDE.md`: text shown to a person names the work, not a step id (the wording is in `model.json:812`) |
| engine | low | `childFailed` always cancels the running siblings | Let a spawning state wait for all children before `childFailed` |
