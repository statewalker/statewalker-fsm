# MAPPING

Source: the `code-review` skill (`source.md`). `CodeReview` is the root process; `AxisReview` is the child process run once per axis.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/CheckTracker` | agent work feeding a decision, checked, bounded |
| (engine) "Pin the fixed point" groups pinning, asking and capturing | `CodeReview/PinChange` | composite |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | `CodeReview/PinFixedPoint` | agent work, checked, bounded |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | a wait on a person |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`", "note the list of commits", "confirm the fixed point resolves ... and the diff is non-empty" | `CodeReview/CaptureDiff` | agent work; the handler builds `diffCommand` |
| (engine) "Identify the spec source" groups searching, asking and reading | `CodeReview/SpecSource` | composite |
| "Look for the originating spec, in this order: 1. Issue references in the commit messages ... 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/`" | `CodeReview/FindSpec` | agent work, checked, bounded |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | a wait on a person |
| (engine) the place the user names must be readable before the review goes on | `CodeReview/ReadSpec` | agent work, checked |
| "Search the repo for every file that documents how code should be written." | `CodeReview/FindStandards` | agent work, checked, bounded |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/ReviewAxes` | a parallel group of per-item children, with a join |
| (engine) each sub-agent has a fresh context: its own `AxisReview` run | `AxisReview/AxisReview` | child process |
| (engine) the child takes the side its parameter `axis` names | `AxisReview/PickAxis` | a decision (router) |
| "**Standards sub-agent prompt** should include: ..." | `AxisReview/StandardsReview` | agent work, checked, bounded |
| "**Spec sub-agent prompt** should include: ..." | `AxisReview/SpecReview` | agent work, checked, bounded |
| (engine) "aggregate the reports they return": the child hands its report to the parent | `AxisReview/PublishReport` | code: writes `<axis>-report.md` to shared data |
| "Present the two reports under `## Standards` and `## Spec` headings" and "End with a one-line summary" | `CodeReview/Aggregate` | agent work, checked, bounded |
| (engine) the root of the review, "Two-axis review of the diff between `HEAD` and a fixed point" | `CodeReview/CodeReview` | root composite |

## Sentences moved or left out

| row | where and why |
| --- | --- |
| "Use when the user wants to review a branch, a PR, work-in-progress changes" | out of scope as a state: it says when to start a run; uncommitted changes, see conflicts |
| "**Standards**: does the code conform ...?" and "**Spec**: does the code faithfully implement ...?" | the questions of `AxisReview/StandardsReview` and `AxisReview/SpecReview` |
| "Start every sub-agent with a fresh context window." | `CodeReview/ReviewAxes` starts each axis as its own child run |
| "the smell baseline below" with its twelve smells, "The repo overrides", "Always a judgement call", "skip anything tooling already enforces" | rules of `AxisReview/StandardsReview`, not states |
| "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `CodeReview/ReviewAxes` does not start the spec child; `CodeReview/Aggregate` writes "no spec available" |
| "Do **not** merge or rerank findings", "Don't pick a single winner across axes" | rules of `CodeReview/Aggregate` |
| "Why two axes" and its examples | out of scope: rationale, no act |
| front matter delimiters, the skill name, section headings | out of scope: titles |

## Done when, otherwise, ends, loops

| row | route or check |
| --- | --- |
| done: the tracker was provided | `CodeReview/CheckTracker`: `provided` needs `trackerBytes` above 0 |
| done: "confirm the fixed point resolves and the diff is non-empty" | `CodeReview/CaptureDiff`: `captured` needs a resolving ref, a non-empty diff and commits |
| done: the standards list holds `CODING_STANDARDS.md` and `CONTRIBUTING.md` when present | `CodeReview/FindStandards`: `listed` needs every `namedStandards` path in `standardsFiles` |
| done: "Under 400 words" | `AxisReview/StandardsReview`, `AxisReview/SpecReview`: `drafted` |
| done: final report | `CodeReview/Aggregate`: `reviewed` needs both headings, the missing-spec note and a last `Summary:` line |
| otherwise: no tracker | `setupNeeded` event to the `setupNeeded` end |
| otherwise: no fixed point specified | `unspecified` to `CodeReview/AskFixedPoint`; `specified` goes on to `CodeReview/CaptureDiff` |
| otherwise: bad ref or empty diff | `notReviewed` event of `CodeReview/CaptureDiff` to the `notReviewed` end, before any sub-agent |
| otherwise: the user declines to give the fixed point | `notReviewed` event of `CodeReview/AskFixedPoint` to the `notReviewed` end |
| otherwise: no spec found | `notFound` to `CodeReview/AskSpec` |
| otherwise: the user names a place / says none / declines | `named` to `CodeReview/ReadSpec`; `noSpec` and `declined` to `CodeReview/FindStandards` with the spec missing |
| otherwise: nothing readable at the named place | `unreadable` back to `CodeReview/AskSpec` |
| end `reviewed` | both `## Standards` and `## Spec` headings and the one-line summary, on every route in |
| end `notReviewed` | no sub-agent was started and `reason` says why: bad ref, empty diff or declined fixed point |
| end `setupNeeded` | no readable, non-empty tracker doc, and `message` names `/setup-matt-pocock-skills` |
| end `reported` (`AxisReview`) | the axis's report is in shared data |
| end `checkFailed` | an agent answer fails its check a third time |
| end `failed` | the work failed |
| end `timedOut` | the work runs past 20 minutes in a state |
| end `childFailed` | an `AxisReview` child ends other than `reported` |
| loop `CodeReview/ReadSpec` back to `CodeReview/AskSpec` | unbounded: the user may answer none or decline |
| loop `AxisReview/StandardsReview` on `revise` | bounded: 3 in all, then `checkFailed` |
| loop `AxisReview/SpecReview` on `revise` | bounded: 3 in all, then `checkFailed` |
| loop `CodeReview/Aggregate` on `revise` | bounded: 3 in all, then `checkFailed` |
| loop `revise` on `CodeReview/CheckTracker`, `CodeReview/PinFixedPoint`, `CodeReview/CaptureDiff`, `CodeReview/FindSpec`, `CodeReview/ReadSpec`, `CodeReview/FindStandards` | bounded: 3 in all, then `checkFailed` |

## Outside resources and fakes

| resource | fake |
| --- | --- |
| git repository (read only) | a plain repository with a base commit and a branch, some commits naming issues; variants with no standards, no spec, an unreadable spec path, a bad ref, an empty diff, uncommitted changes only |
| issue tracker (read only) | a script standing in for the tracker's command-line tool, serving issues from a folder and logging each call |
| tracker doc (`docs/agents/issue-tracker.md`) | a markdown file giving the fake tool's fetch commands; variants absent, empty, at another path |
| `/setup-matt-pocock-skills` | none: never invoked; a test checks the message names it |

## Conflicts

| conflict | order chosen |
| --- | --- |
| "the **Spec** sub-agent will skip and report \"no spec available\"" against "skip the Spec sub-agent and note this in the final report" | the second wins: no spec child is started; the final report says "no spec available" under `## Spec` |
| "work-in-progress changes" against `git diff <fixed-point>...HEAD` | the command wins: only committed changes are reviewed; uncommitted changes alone end `notReviewed` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskFixedPoint`, `AskSpec` | `specified`, `notReviewed` (`AskFixedPoint`), `named`, `noSpec`, `declined` |
| orchestrator | `CheckTracker`, `PinFixedPoint`, `CaptureDiff`, `FindSpec`, `ReadSpec`, `FindStandards`, `ReviewAxes`, `Aggregate` | none: the checks on its answers send the events |
| standards reviewer | `StandardsReview` | none: the check sends the events |
| spec reviewer | `SpecReview` | none: the check sends the events |
| (check, decision, clock) | `CheckTracker`, `PinFixedPoint`, `CaptureDiff`, `FindSpec`, `ReadSpec`, `FindStandards`, `StandardsReview`, `SpecReview`, `Aggregate`, `PickAxis` | `provided`, `setupNeeded`, `pinned`, `unspecified`, `captured`, `notReviewed` (`CaptureDiff`), `found`, `notFound`, `read`, `unreadable`, `listed`, `drafted`, `reviewed`, `standardsSide`, `specSide`, `revise`, `checkFailed`, `timedOut` |
| (handler, join) | `ReviewAxes`, `PublishReport` | `reported`, `childFailed`, `failed` |

## Goals

- `CodeReview`'s outcome "reported both axes side by side under their own headings": `Aggregate` (`reviewed`), from the reports of `ReviewAxes`.
- `CodeReview`'s outcome "or has stopped before any sub-agent started, saying why": `CheckTracker` (`setupNeeded`), `AskFixedPoint` and `CaptureDiff` (`notReviewed`).
- `CodeReview`'s other ends: `checkFailed`, `failed`, `timedOut`, `childFailed` (`ReviewAxes`).
- `PinChange`: the diff command and commit list, by `CaptureDiff`, from the fixed point of `PinFixedPoint` or `AskFixedPoint`; or `reason`.
- `SpecSource`: `spec` by `FindSpec` or `ReadSpec`, or `specMissing` by `AskSpec`.
- `AxisReview`'s outcome "<axis>-report.md holds this side's report" (`reported`): `PickAxis`, `StandardsReview` or `SpecReview`, `PublishReport`; else `checkFailed`, `failed`, `timedOut`.
