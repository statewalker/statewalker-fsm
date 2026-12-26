# MAPPING: code-review

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill). Processes: `CodeReview` (root) and `AxisReview` (one child per axis). "Owner n" is the owner's answer to question n of `questions-1.md`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/Tracker` | a decision on `trackerDoc`; missing: `notice.md`, repeated at the top of `report.md`, and the review goes on (owner 1) |
| "Whatever the user said is the fixed point" | `FixedPoint/Given` | a decision on `since` |
| "If they didn't specify one, ask for it." | `FixedPoint/AskFixedPoint` | a person's step, asked until not blank |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`" | `FixedPoint/Pin` | code: the rule of `pinned` sets `diffCommand`; every reviewer gets that one |
| "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`" | `FixedPoint/Pin` | agent work (`commits`) |
| "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `FixedPoint/Pin` | agent work, checked by the hash and the changed files |
| "Look for the originating spec, in this order: 1 … 2 … 3 …" | `CodeReview/FindSpec` | agent work; `tried` is the evidence of the order |
| "fetched via the workflow in the tracker doc" | `CodeReview/FindSpec` | its prompt follows `trackerDoc` |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | a person's step; their answer goes back to `FindSpec` |
| "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `CodeReview/Standards` | agent work, checked against `codingStandards` and `contributing` |
| "the Standards axis always carries the smell baseline" (the two rules, the twelve smells) | `AxisReview/ReviewStandards` | pasted in full in its prompt; the names are the chart's `constants.smells` |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/Reviews`, child `AxisReview` | a parallel group: one child per axis, joined |
| (engine) one child process serves both axes, serving "both sub-agent calls together" | `AxisReview/Axis` | a decision on `axis`: `standardsAxis`, `specAxis` |
| "Standards sub-agent prompt should include: …" | `AxisReview/ReviewStandards` | agent work, a fresh context |
| "Spec sub-agent prompt should include: …" | `AxisReview/ReviewSpec` | agent work, a fresh context |
| (engine) the child hands its report back, serving "aggregate the reports they return" | `AxisReview/Publish` | code |
| (engine) a failed review is said, not dropped (owner 3) | `AxisReview/NotDone` | code |
| "Present the two reports under `## Standards` and `## Spec` headings"; "End with a one-line summary" | `CodeReview/Aggregate` | code (`report.md`) |

Sentences placed elsewhere:

- "Both axes run as parallel sub-agents so they don't pollute each other's context … Start every sub-agent with a fresh context window": each `AxisReview` child is its own instance; `Reviews` passes the standards to the Standards child only and the spec to the Spec child only.
- "Do not merge or rerank findings", "Don't pick a single winner across axes": `Aggregate` only sets the two reports one after the other, with one worst issue per axis.
- "Why two axes": context, in the root's description; no state.
- "Skip anything tooling enforces", "Under 400 words", "a documented repo standard overrides the baseline": soft or a judgement, in the prompts of `ReviewStandards` and `ReviewSpec`, unchecked.
- "Use when the user wants to review a branch, a PR…": how a runtime chooses the skill, out of scope.

## Required contents

| list | item | carried to its writer by |
| --- | --- | --- |
| Standards prompt | "The full diff command and commit list" | parameters `diffCommand`, `commits` of `AxisReview` |
| Standards prompt | "The list of standards-source files" | parameter `standards` |
| Standards prompt | "plus the smell baseline … pasted in full" | `prompts/ReviewStandards.md` |
| Standards prompt | "The brief" | `prompts/ReviewStandards.md`; cited standard, smell name and quoted hunk checked by `reviewed` |
| Spec prompt | "The diff command and commit list" | parameters `diffCommand`, `commits` |
| Spec prompt | "The path or fetched contents of the spec" | parameters `spec` (contents), `specSource` (where from) |
| Spec prompt | "The brief" | `prompts/ReviewSpec.md`; "Quote the spec line for each finding" checked by `reviewed` against `spec` |
| Summary | "total findings per axis, and the worst issue within each axis (if any)" | `summaries/<axis>.txt`, written by `Publish` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker provided (owner 1) | `Tracker` `missing` to `FixedPoint`; `FindSpec` leaves the issues out; path `spec-review-failed`, its `files` |
| the user names no fixed point (owner 4) | `noFixedPoint` end; path `no-fixed-point`, its `route` |
| a blank fixed point | asked again (loop, unbounded: the user may decline); path `no-fixed-point`, its `visits` |
| "A bad ref … should fail here" | `unresolved` end |
| "… or empty diff should fail here" | `emptyDiff` end |
| the path the user passed holds nothing (owner 2) | `FindSpec` goes on with `docs/`, `specs/`, `.scratch/`; `specNote` tells the user in the form and the report |
| the user's answer holds nothing | `FindSpec` `notFound`, asked again (loop, unbounded); path `no-spec-after-wrong-path`, its `visits` |
| "If they say there isn't one, the Spec sub-agent will skip and report 'no spec available'" and "If the spec is missing, skip the Spec sub-agent and note this in the final report" | one case, two wordings: no Spec child is started (the second, more specific on who acts) and `Aggregate` writes "No spec available" (the first's words); path `no-spec-after-wrong-path`, its `children` |
| the user declines the spec form | `noSpec`: the review can do without |
| an agent's output fails its check | `revise` back to the same state; `checkFailed` on the third (loops of `Pin`, `FindSpec`, `Standards`, `ReviewStandards`, `ReviewSpec`) |
| a reviewer fails, or fails its check three times (owner 3) | `NotDone`, child end `notDone`; the other axis is still reported; path `spec-review-failed`, its `files` |
| another agent fails | `failed` end |
| a child crashes | `childFailed` end |
| success | `reported` end |

## Outside resources

| resource | parameter | who touches it |
| --- | --- | --- |
| the git repository | `repo` | `Pin`, `FindSpec`, `Standards`, `ReviewStandards`, `ReviewSpec`: read only |
| the issue tracker, through its document | `trackerDoc` | `FindSpec`: read only |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `AskFixedPoint`, `AskSpec` | `named`, `noFixedPoint`, `specGiven`, `noSpec` |
| assistant | `Pin`, `FindSpec`, `Standards` | its outputs, sent on by the check |
| reviewer | `ReviewStandards`, `ReviewSpec` | `reviewed` (`ReviewStandards`), `reviewed` (`ReviewSpec`) |
| (check) | `Pin`, `FindSpec`, `Standards`, `ReviewStandards`, `ReviewSpec` | `pinned`, `unresolved`, `emptyDiff`, `specFound`, `notFound`, `listed`, `revise`, `checkFailed` |
| (decision) | `Tracker`, `Given`, `Axis` | `configured`, `missing`, `given`, `notGiven`, `standardsAxis`, `specAxis` |
| (join) | `Reviews` | `reviewed` (`Reviews`) |
| (handler) | `Publish`, `NotDone`, `Aggregate` | `published`, `notDone`, `reported` |

## Goals

- `CodeReview`'s outcome "report.md holds the Standards and the Spec reports side by side, unmerged, and a one-line summary per axis" (`reported`): `Reviews` and `AxisReview` (each report and its summary line), `Aggregate` (the file). At the other ends no report is written: the fixed point does not resolve (`unresolved`, `Pin`), the diff is empty (`emptyDiff`, `Pin`), the user named no fixed point (`noFixedPoint`, `AskFixedPoint`), an agent's output failed its check three times (`checkFailed`: `Pin`, `FindSpec`, `Standards`), an agent failed (`failed`: the same three), a review crashed (`childFailed`, `Reviews`).
- `FixedPoint`'s outcome "diffCommand and commits describe a non-empty diff from a fixed point that resolves" (`pinned`): `Given` or `AskFixedPoint` (the fixed point), `Pin` (the rest).
- `Review`'s outcome "reviews/<axis>.md holds the findings, summaries/<axis>.txt their count and the worst" (`published`): `ReviewStandards` or `ReviewSpec` (the findings), `Publish` (the files); "or both say the review was not done" (`notDone`): `NotDone`.
- Actions the source assigns: "tell the user to run `/setup-matt-pocock-skills`": `Tracker`, assistant; "ask for it": `AskFixedPoint`, user; "ask the user where the spec is": `AskSpec`, user; "fetched via the workflow in the tracker doc": `FindSpec`, assistant.
