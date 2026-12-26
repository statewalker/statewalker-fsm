# MAPPING

The source is `source.md` (the code-review skill). Quotes below are its words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Use when the user wants to review a branch, a PR, work-in-progress changes" | `CodeReview/CodeReview` (the root), its `request` parameter | the run's start |
| "Pin the fixed point" | `CodeReview/Pin`, `CodeReview/FixedPointPinning` | composite |
| "The issue tracker should have been provided to you." | `CodeReview/CheckTracker` | agent work (checks the tracker doc exists), then routed |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/TellSetup` | code, ends `setupNeeded` |
| "Whatever the user said is the fixed point" | `CodeReview/PinFixedPoint` | agent work |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | a person's step |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`" and "note the list of commits via `git log <fixed-point>..HEAD --oneline`" | `CodeReview/CaptureDiff` | agent work |
| "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `CodeReview/CaptureDiff`, `CodeReview/CheckDiff` | agent work, then a decision |
| (engine) the composite holding "Identify the spec source" to "Aggregate" | `CodeReview/Review`, `CodeReview/IdentifySpec` | composite |
| "Look for the originating spec, in this order" (issue references, a passed path, a spec file under `docs/`, `specs/`, `.scratch/`) | `CodeReview/FindSpec` | agent work |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | a person's step |
| (engine) reads the place the user gave, for "The path or fetched contents of the spec" | `CodeReview/FetchSpec` | agent work |
| "Search the repo for every file that documents how code should be written." | `CodeReview/FindStandards` | agent work |
| "Spawn both sub-agents in parallel" / "Issue both sub-agent calls together, in the foreground" | `CodeReview/ReviewAxes`, child `AxisReview/AxisReview` | per-item children (`standards`, `spec`), a parallel group and a join |
| (engine) routes a child to its axis, for "Both axes run as **parallel sub-agents**" | `AxisReview/ReviewRoute` | a decision |
| "**Standards sub-agent prompt** should include" | `AxisReview/StandardsReview` | agent work |
| "**Spec sub-agent prompt** should include" | `AxisReview/SpecReview` | agent work |
| (engine) puts each child's report in shared data, for "aggregate the reports they return" | `AxisReview/ReviewPublish` | code |
| (engine) copies the reports into the run's files, and writes "no spec available" when there is no spec, for "note this in the final report" | `CodeReview/ReviewCollect` | code |
| "End with a one-line summary: total findings per axis, and the worst issue _within each axis_" | `CodeReview/Aggregate` | agent work |
| "Present the two reports under `## Standards` and `## Spec` headings" | `CodeReview/ReviewPresent` | code |

## Moved, left out, done when, otherwise, ends, loops, resources, conflicts

| row | route |
| --- | --- |
| "Both axes run as **parallel sub-agents** so they don't pollute each other's context" | `CodeReview/ReviewAxes`: one `AxisReview` child per axis |
| "Start every sub-agent with a fresh context window." | each review is its own child run with its own agent state (`AxisReview/StandardsReview`, `AxisReview/SpecReview`) |
| "A path the user passed as an argument." | moved to the parameter `specPath`, read by `CodeReview/FindSpec` |
| the smell baseline, "The repo overrides", "Always a judgement call", "skip anything tooling already enforces", "Each smell reads *what it is* → *how to fix*" | moved into the prompt of `AxisReview/StandardsReview` |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | asked in the prompt of `CodeReview/FindStandards`; not checkable by a rule (RESULT.md, Departures) |
| "Under 400 words." | parameter `reportWordLimit`; done when checked at `AxisReview/StandardsReview` and `AxisReview/SpecReview` |
| "the **Spec** sub-agent will skip and report "no spec available"" | the conflict with step 4, below: the Spec review does not run and `CodeReview/ReviewCollect` writes "no spec available" |
| "Do **not** merge or rerank findings" / "Don't pick a single winner across axes" | `CodeReview/ReviewPresent` puts the reports under their own headings by code; `CodeReview/Aggregate` writes the summary line only |
| "Why two axes" section and its examples | out of scope: the rationale for the separation, no step |
| frontmatter `name`, `description` | out of scope: skill metadata |
| done when: the fixed point resolves and the diff is non-empty | checked at `CodeReview/CaptureDiff`, decided at `CodeReview/CheckDiff` |
| done when: the spec is found or there is none | checked at `CodeReview/FindSpec` and `CodeReview/FetchSpec`; `CodeReview/AskSpec` |
| done when: the reports are in and the summary names each axis | checked at `CodeReview/ReviewAxes`, `CodeReview/Aggregate`; `review.md` written by `CodeReview/ReviewPresent` |
| otherwise: no tracker doc | `CheckTracker` `trackerMissing` to `TellSetup`, end `setupNeeded` |
| otherwise: no fixed point in the request | `PinFixedPoint` `unspecified` to `AskFixedPoint`; `given` to `CaptureDiff`; declined: `notReviewed` |
| otherwise: a bad ref or an empty diff (uncommitted changes alone included) | `CheckDiff` `notReviewed`; else `pinned` to `FindSpec` |
| otherwise: no spec found | `FindSpec` `notFound` to `AskSpec`; `noSpec` or `declined` to `FindStandards`; `placeGiven` to `FetchSpec` |
| otherwise: the given place cannot be read | `FetchSpec` `unreadable` back to `AskSpec` |
| otherwise: an agent's output fails its check | `revise` back to the same state; `checkFailed` when the bound is reached (every agent state) |
| otherwise: a review child fails | `ReviewAxes` `childFailed`, end `childFailed` |
| loop: `FetchSpec` back to `AskSpec` (model) | unbounded by the source: the user can answer `noSpec` or decline to leave it |
| loop: each agent state's `revise` back to itself | bounded, ends `checkFailed` |
| end `reported` | on every route in: both headings, "no spec available" under `## Spec` when the spec is missing, the one-line summary last |
| end `notReviewed` | on every route in: no sub-agent was started, and the reason names the bad ref, the empty diff or the declined fixed-point question |
| end `setupNeeded` | on every route in: no tracker doc at `trackerDoc`, and the user was told to run `/setup-matt-pocock-skills` |
| end `checkFailed`, `failed`, `timedOut`, `childFailed` (engine) | a check's bound reached; the work failed; it ran out of time; a child ended without a report |
| outside: git repository | fake: a plain git repository, only read: a base commit and a branch ahead of it with issue references, optional standards and spec files; variants with no diff, only uncommitted changes, no such files |
| outside: issue tracker | fake: a tracker doc naming a stand-in script for the tracker's command-line tool that returns stored issues, fails for an unknown reference and logs calls; a variant without the doc |
| outside: setup skill `/setup-matt-pocock-skills` | no fake: the run only names the command |
| conflict: step 2 (the Spec sub-agent skips and reports) against step 4 (skip the sub-agent, note it in the final report) | step 4 wins |
| conflict: "work-in-progress changes" against `git diff <fixed-point>...HEAD` | the exact command wins: committed changes only |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskFixedPoint`, `AskSpec` | `given`, `notReviewed` (`AskFixedPoint`), `placeGiven`, `noSpec`, `declined` |
| main agent | `CheckTracker`, `PinFixedPoint`, `CaptureDiff`, `FindSpec`, `FetchSpec`, `FindStandards`, `Aggregate` | (its work is judged by the check) |
| Standards sub-agent | `StandardsReview` | (its work is judged by the check) |
| Spec sub-agent | `SpecReview` | (its work is judged by the check) |
| (check, decision, clock) | `CheckTracker`, `PinFixedPoint`, `CaptureDiff`, `CheckDiff`, `FindSpec`, `FetchSpec`, `FindStandards`, `ReviewAxes`, `Aggregate`, `ReviewRoute`, `StandardsReview`, `SpecReview` | `trackerFound`, `trackerMissing`, `specified`, `unspecified`, `captured`, `pinned`, `notReviewed` (`CheckDiff`), `found`, `notFound`, `fetched`, `unreadable`, `listed`, `summarized`, `standardsAxis`, `specAxis`, `drafted`, `revise`, `checkFailed`, `timedOut` |
| (handler, join) | `TellSetup`, `ReviewAxes`, `ReviewCollect`, `ReviewPresent`, `ReviewPublish` | `setupNeeded`, `axesReported`, `childFailed`, `collected`, `reported`, `reviewed`, `failed` |

## Goals

- `CodeReview`'s outcome "the changes since the fixed point are reported under separate Standards and Spec headings" (`reported`): `Review`, ending at `ReviewPresent`. "Or the run has ended saying why no review was made": `notReviewed` (`AskFixedPoint` declined, or `CheckDiff` on a bad ref or empty diff), `setupNeeded` (`TellSetup`). No review is made either on the engine ends: `checkFailed` (an agent state's check failed up to its bound), `failed` (the work failed), `timedOut` (it ran out of time), `childFailed` (a review child of `ReviewAxes` did not report).
- `Pin`'s outcome "the fixed point resolves, the diff is non-empty, the diff command and commit list are captured": `CheckTracker` (tracker present), `FixedPointPinning` (`CaptureDiff`, `CheckDiff`).
- `FixedPointPinning`'s outcome "resolves with a non-empty diff, or the reason says why no review": `PinFixedPoint` and `AskFixedPoint` (the fixed point), `CaptureDiff` (resolves, diff, commits), `CheckDiff` (the verdict and reason).
- `Review`'s outcome "`review.md` holds both headings and the summary": `IdentifySpec` (the spec), `FindStandards`, `ReviewAxes`, `ReviewCollect`, `Aggregate` (the summary), `ReviewPresent` (the file).
- `IdentifySpec`'s outcome "`specStatus` is found with the spec, or none": `FindSpec`, `AskSpec`, `FetchSpec`.
- `AxisReview`'s outcome "the shared data holds the axis's report" (`reviewed`): `ReviewRoute` picks `standardsAxis` or `specAxis`, `StandardsReview` or `SpecReview` writes it, `ReviewPublish` shares it; else `checkFailed`, `failed`, `timedOut`.
