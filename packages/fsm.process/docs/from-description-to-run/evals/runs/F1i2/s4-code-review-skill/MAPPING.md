# Mapping: `source.md` to the charts

Processes: `CodeReview` (root) and `AxisReview` (one child per review axis). Each state is written `Process/State`.

## Stages, decisions, people, waits and parallel groups

| source words | state | kind |
|---|---|---|
| "Review the changes since a fixed point ... along two axes" | `CodeReview/CodeReview` | root process |
| "### 1. Pin the fixed point" | `CodeReview/PinFixedPoint`: ends the stage on `pinned`, `refUnresolved`, `diffEmpty`, `fixedPointDeclined`, `checkFailed`, `failed` | composite stage |
| "Whatever the user said is the fixed point" | `CodeReview/TakeFixedPoint`: `given`, `missing` | decision |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint`: `named`, `fixedPointDeclined` | person (form), wait |
| "Capture the diff command once ... confirm the fixed point resolves ... and the diff is non-empty." | `CodeReview/CheckFixedPoint`: `pinned`, `refUnresolved`, `diffEmpty`, `revise`, `checkFailed`, `failed` | agent step with check |
| "### 2. Identify the spec source" | `CodeReview/FindSpec`: ends the stage on `specSettled`, `checkFailed`, `failed` | composite stage |
| "The issue tracker should have been provided to you." | `CodeReview/CheckTracker`: `provided`, `missing` | decision |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/TellSetup`: `told` | person (one-choice notice), wait |
| "Look for the originating spec, in this order" (items 1 to 3) | `CodeReview/SearchSpec`: `specSettled`, `specMissing`, `revise`, `checkFailed`, `failed` | agent step with check |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec`: `specSettled`, `located`, `unanswered` | person (form), wait |
| "ask the user where the spec is" (reading what the user points at) | `CodeReview/ReadUserSpec`: `specSettled`, `unreadable`, `revise`, `checkFailed`, `failed` | agent step with check |
| "### 4. Spawn both sub-agents in parallel" and "### 5. Aggregate" | `CodeReview/ReviewAxes`: ends the stage on `reported`, `checkFailed`, `failed` | composite stage |
| "### 3. Identify the standards sources" | `CodeReview/ListStandards`: `listed`, `revise`, `checkFailed`, `failed` | agent step with check |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/ReviewInParallel`: `collected`, `retry`, `incomplete` | parallel group (spawns `AxisReview`), join |
| "Both axes run as **parallel sub-agents** so they don't pollute each other's context" / "Start every sub-agent with a fresh context window." | `AxisReview/AxisReview`: ends on `published`, `unreported` | child process, one per axis |
| (which of the two prompts the child runs) | `AxisReview/Route`: `standards`, `spec` | decision |
| "**Standards sub-agent prompt** should include" | `AxisReview/ReviewStandards`: `reviewed`, `revise`, `noReport`, `failed` | agent step with check |
| "**Spec sub-agent prompt** should include" | `AxisReview/ReviewSpec`: `reviewed`, `revise`, `noReport`, `failed` | agent step with check |
| "aggregate the reports they return" (handing one report back) | `AxisReview/Publish`: `published` | handler (writes shared data) |
| (a sub-agent that returns no report; answer q3) | `AxisReview/NoReport`: `unreported` | handler |
| "Present the two reports under `## Standards` and `## Spec` headings" / "End with a one-line summary" | `CodeReview/WriteReport`: `reported`, `checkFailed` | handler (writes `report.md`) with check |

## Ends

| end | state producing it | what holds there |
|---|---|---|
| `reported` | `CodeReview/WriteReport` | `report.md` has `## Standards`, `## Spec` and the closing summary line |
| `refUnresolved` | `CodeReview/CheckFixedPoint` | the fixed point did not resolve; no sub-agent was started |
| `diffEmpty` | `CodeReview/CheckFixedPoint` | the diff is empty; no sub-agent was started |
| `fixedPointDeclined` | `CodeReview/AskFixedPoint` | the user named no fixed point; nothing was checked |
| `checkFailed` | `CheckFixedPoint`, `SearchSpec`, `ReadUserSpec`, `ListStandards`, `WriteReport` | a check was not passed (agent steps: after 3 rounds); no complete report is promised |
| `failed` | the agent and composite stages | a step failed; no report is promised |
| `published` (child) | `AxisReview/Publish` | the axis report and its summary clause are in the shared data |
| `unreported` (child) | `AxisReview/NoReport` | nothing is published for the axis |

## Loops

| loop | states | bound |
|---|---|---|
| "Capture the diff command" evidence sent back | `CheckFixedPoint` (`revise`) | 3 rounds, then `checkFailed` |
| search answer sent back | `SearchSpec` (`revise`) | 3 rounds, then `checkFailed` |
| user's location cannot be read | `ReadUserSpec` (`unreadable`) to `AskSpec` (`located`) | no bound on the loop |
| spec question closed without an answer | `AskSpec` (`unanswered`) | no bound |
| reading answer sent back | `ReadUserSpec` (`revise`) | 3 rounds, then `checkFailed` |
| standards list sent back | `ListStandards` (`revise`) | 3 rounds, then `checkFailed` |
| axis without a report started again | `ReviewInParallel` (`retry`) | once, then `incomplete` |
| reviewer answer not accepted | `ReviewStandards`, `ReviewSpec` (`revise`, `noReport`) | 1 round, then `noReport` |

## Sentences left out

| sentence | why |
|---|---|
| "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\"." | says when to start the process, not a step of it |
| "## Why two axes" and its bullets ("A change can pass one axis and fail the other" ...) | rationale; its effect is the separate, unmerged sections `WriteReport` writes |
| "that's the reranking the separation exists to prevent." | rationale for the same rule |

## Cast

| role | states | sends |
|---|---|---|
| user | `AskFixedPoint`, `TellSetup`, `AskSpec` | `named` (`AskFixedPoint`), `fixedPointDeclined` (`AskFixedPoint`), `told` (`TellSetup`), `specSettled` (`AskSpec`), `located` (`AskSpec`), `unanswered` (`AskSpec`) |
| (decision) | `TakeFixedPoint`, `CheckTracker`, `Route` | `given` (`TakeFixedPoint`), `missing` (`TakeFixedPoint`, `CheckTracker`), `provided` (`CheckTracker`), `standards` (`Route`), `spec` (`Route`) |
| (check) of the review coordinator's work | `CheckFixedPoint`, `SearchSpec`, `ReadUserSpec`, `ListStandards`, `WriteReport` | `pinned` (`CheckFixedPoint`), `refUnresolved` (`CheckFixedPoint`), `diffEmpty` (`CheckFixedPoint`), `specSettled` (`SearchSpec`, `ReadUserSpec`), `specMissing` (`SearchSpec`), `unreadable` (`ReadUserSpec`), `listed` (`ListStandards`), `reported` (`WriteReport`), `revise` (`CheckFixedPoint`, `SearchSpec`, `ReadUserSpec`, `ListStandards`), `checkFailed` (`CheckFixedPoint`, `SearchSpec`, `ReadUserSpec`, `ListStandards`, `WriteReport`) |
| (check) of the standards reviewer and spec reviewer | `ReviewStandards`, `ReviewSpec` | `reviewed` (`ReviewStandards`, `ReviewSpec`), `revise` (`ReviewStandards`, `ReviewSpec`), `noReport` (`ReviewStandards`, `ReviewSpec`) |
| (join) | `ReviewInParallel` | `collected` (`ReviewInParallel`), `retry` (`ReviewInParallel`), `incomplete` (`ReviewInParallel`) |
| (handler) | `Publish`, `NoReport` | `published` (`Publish`), `unreported` (`NoReport`) |

## Goals

- `report.md` holds the Standards findings under `## Standards`, or "not completed": produced by `CodeReview/WriteReport`; holds at `reported`.
- `report.md` holds the Spec findings under `## Spec`, or "no spec available" or "not completed": produced by `CodeReview/WriteReport`; holds at `reported`.
- `report.md` ends with a one-line summary per axis: produced by `CodeReview/WriteReport`; holds at `reported`.
- The run ended at the fixed point because the user named none: produced by `CodeReview/AskFixedPoint`; holds at `fixedPointDeclined`.
- The run ended because the fixed point did not resolve: produced by `CodeReview/CheckFixedPoint`; holds at `refUnresolved`.
- The run ended because the diff was empty: produced by `CodeReview/CheckFixedPoint`; holds at `diffEmpty`.
- None of the outcome facts is promised at `checkFailed` (a check not passed) or `failed` (a step failed).
