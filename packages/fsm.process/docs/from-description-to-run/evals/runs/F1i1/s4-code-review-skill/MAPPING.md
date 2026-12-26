# Mapping: `code-review` source to chart

`(added)` marks a state the source does not describe.

| Source (quoted) | State | Kind |
|---|---|---|
| "Whatever the user said is the fixed point" | `CodeReview/PinFixedPoint` | decision |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | person (user) |
| "Capture the diff command once … note the list of commits … confirm the fixed point resolves … and the diff is non-empty." | `CodeReview/CheckDiff` | agent, checked by rules |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `CodeReview/TellRejected` | person (user) |
| "Look for the originating spec, in this order" (issue references, path argument, spec file) | `CodeReview/FindSpec` | agent, checked by rules |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | person (user), wait |
| "Search the repo for every file that documents how code should be written." | `CodeReview/FindStandards` | agent, checked by rules |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/Reviews` | parallel group (spawns `AxisReview`), join |
| "Start every sub-agent with a fresh context window." | `AxisReview/AxisReview` | child process, one per axis |
| "Both axes run as **parallel sub-agents**" (which axis a child takes) | `AxisReview/PickAxis` | decision (added) |
| "**Standards sub-agent prompt** should include" (with the smell baseline) | `AxisReview/Standards` | agent (standards reviewer) |
| "**Spec sub-agent prompt** should include" | `AxisReview/Spec` | agent (spec reviewer) |
| (none) a report that keeps failing its check | `AxisReview/GiveUp` | failure (added) |
| "aggregate the reports they return" (each child hands its report over) | `AxisReview/Publish` | write to shared data (added) |
| (none) a reviewer that returns no report | `CodeReview/ReviewLost` | failure (added) |
| "Present the two reports under `## Standards` and `## Spec` headings … End with a one-line summary" | `CodeReview/Aggregate` | table write, no agent |
| "Present the two reports" | `CodeReview/Present` | person (user) |
| "tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/TellRejected`, `CodeReview/AskSpec`, `CodeReview/Aggregate` | message text (`trackerNote` or the parameter `trackerDoc`) |

The processes themselves are `CodeReview/CodeReview` (root) and `AxisReview/AxisReview` (child).

## Outcomes of each step

| Source (quoted) | Outcome | Leads to |
|---|---|---|
| "Whatever the user said is the fixed point" | `CodeReview/given` | `CheckDiff` |
| "If they didn't specify one" | `CodeReview/missing` | `AskFixedPoint` |
| "ask for it" | `CodeReview/named` | `CheckDiff` |
| (none, added) no fixed point given when asked | `CodeReview/withheld` | `TellRejected` |
| "confirm the fixed point resolves … and the diff is non-empty" | `CodeReview/ready` | `FindSpec` |
| "A bad ref" | `CodeReview/badRef` | `TellRejected` |
| "empty diff" | `CodeReview/emptyDiff` | `TellRejected` |
| "If they say there isn't one" | `CodeReview/noSpec` | `FindStandards` |
| "Identify the standards sources" | `CodeReview/listed` | `Reviews` |
| "aggregate the reports they return" | `CodeReview/collected` | `Aggregate` |
| (none, added) a review gave no report | `CodeReview/lost` | `ReviewLost` |
| "Present the two reports under `## Standards` and `## Spec` headings" | `CodeReview/composed` | `Present` |

## Ends

| Source (quoted) | End | What holds there |
|---|---|---|
| "Present the two reports … End with a one-line summary" | `CodeReview` `reviewed` | The user was shown `report.md`, or the form was declined or expired. |
| "A bad ref or empty diff should fail here" | `CodeReview` `fixedPointRejected` | No reviewer was started; the user was shown the reason (no fixed point, unresolved ref or empty diff). |
| (none, added) | `CodeReview` `checkFailed` | `CheckDiff`, `FindSpec` or `FindStandards` failed its check 3 times. |
| (none, added) | `CodeReview` `failed` | One of those three agent states failed, or a review ended without its report. |
| "aggregate the reports they return" | `AxisReview` `reported` | `reviews/<axis>.md` and `reviews/<axis>.summary.txt` are in the shared data. |
| (none, added) | `AxisReview` `failed` | The reviewer failed or its report kept failing the check. |

## Loops

| Source (quoted) | Loop | Bound |
|---|---|---|
| "ask the user where the spec is" | `AskSpec` `located` → `FindSpec` → `notFound` → `AskSpec` | none: the user ends it by answering "none", declining or letting the form expire |
| "If they didn't specify one, ask for it." | `AskFixedPoint` `reask` | the engine re-asks an unusable answer |
| "ask the user where the spec is" | `AskSpec` `reask` | the engine re-asks an unusable answer |
| (none, added) | `revise` on `CheckDiff`, `FindSpec`, `FindStandards`, `AxisReview/Standards`, `AxisReview/Spec` | 3 rounds, then `checkFailed` |

## Sentences left out

| Source (quoted) | Why |
|---|---|
| "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\"." | Says when to start the process; no step. |
| "so they don't pollute each other's context" | Reason for the parallel children, which the chart has. |
| "the sub-agent has no other access to it" | Reason for pasting the baseline into `Standards.md`. |
| "Do **not** merge or rerank findings … Don't pick a single winner across axes" | No state of its own: `Aggregate` copies each report verbatim. |
| "## Why two axes" (the whole section) | Rationale; no step. |

## Cast

| Role | States |
|---|---|
| user | `AskFixedPoint`, `TellRejected`, `AskSpec`, `Present` |
| review coordinator | `CheckDiff`, `FindSpec`, `FindStandards`, `Reviews`, `Aggregate` |
| standards reviewer | `AxisReview/Standards` |
| spec reviewer | `AxisReview/Spec` |

## Goals

- The user has the Standards report under its own heading: `CodeReview/Aggregate` writes it, `CodeReview/Present` shows it; holds at `reviewed`.
- The user has the Spec report under its own heading, or "no spec available": `CodeReview/Aggregate`, `CodeReview/Present`; holds at `reviewed`.
- The report ends with a one-line summary of each axis: `CodeReview/Aggregate` from `AxisReview/Publish`; holds at `reviewed`.
- The user was told why the fixed point gives no diff to review: `CodeReview/TellRejected`; holds at `fixedPointRejected`.
- No report is presented when a step keeps failing its check (`CodeReview/Reviews` is never reached): holds at `checkFailed`.
- No report is presented when an agent step or a reviewer fails (`CodeReview/ReviewLost` for a lost review): holds at `failed`.
