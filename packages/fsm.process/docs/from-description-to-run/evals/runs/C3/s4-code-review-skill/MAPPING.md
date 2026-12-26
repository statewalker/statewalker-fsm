# MAPPING

Source: the agent skill `code-review` ("Two-axis review of the diff between `HEAD` and a fixed point the user supplies"). Top process `CodeReview`; child `AxisReview`, one per axis. `qN` is the owner's answer N in the Analyst's model.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you" | `Preconditions/CheckTracker` | a decision on the start parameter `trackerDoc` |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `Preconditions/CheckTracker` | its output `notice` on `setupNeeded`; the run stops there (q1) |
| "Whatever the user said is the fixed point" | `Preconditions/CheckFixedPoint` | a decision on the start parameter `fixedPoint` |
| "If they didn't specify one, ask for it" | `Preconditions/AskFixedPoint` | a person's step |
| "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)" | `Preconditions/CheckFixedPoint`, `AskFixedPoint` | composed by their tables into `diffCommand`, never retyped by an agent; `PinFixedPoint` runs it |
| "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`" | `Preconditions/PinFixedPoint` | agent work with Git, `commits` |
| "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `Preconditions/PinFixedPoint` | agent work, its evidence (`resolvedSha`, `changedFiles`) checked |
| "Look for the originating spec, in this order" (issues, the path passed, a matching file) | `SpecSource/FindSpec` | agent work; `tried` lists what was looked at, the order checked |
| "If nothing is found, ask the user where the spec is" | `SpecSource/AskSpec` | a person's step |
| "The path or fetched contents of the spec", for the place the User gives | `SpecSource/ReadSpec` | agent work (implied by the sentence) |
| "Search the repo for every file that documents how code should be written" | `FindStandards` | agent work |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return" | `ReviewAxes` | a parallel group: one `AxisReview` child per axis, then a join |
| (engine) one child process serves both axes | `AxisReview/PickAxis` | a decision on `axis` |
| "**Standards sub-agent prompt**" | `AxisReview/ReviewStandards` | agent work, its format checked |
| "**Spec sub-agent prompt**" | `AxisReview/ReviewSpec` | agent work, its format checked |
| (engine) "aggregate the reports they return": the report goes to the parent | `AxisReview/Publish` | a write to the shared data |
| (engine) a failed reviewer does not fail the run (q4) | `AxisReview/NoReport` | the child's own end `notDone` |
| "total findings per axis, and the worst issue _within each axis_ (if any)" | `Aggregate/PickWorst` | agent work: the worst issue of each axis; the totals are counted by its table |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned" | `Aggregate/Compose` | a write, word for word |

## Sentences moved, joined or left out

| source | where, and why |
| --- | --- |
| "Both axes run as **parallel sub-agents** so they don't pollute each other's context"; "Start every sub-agent with a fresh context window" | each reviewer is an `AxisReview` child, a session of its own; the Standards child gets an empty `spec` and the Spec child empty `standardsSources` |
| "Before going further ... A bad ref or empty diff should fail here, not inside two parallel sub-agents" | `Preconditions` comes before every search and every reviewer; ends `badRef`, `emptyDiff` (q2) |
| "If they say there isn't one, the **Spec** sub-agent will skip and report \"no spec available\"" against "skip the Spec sub-agent and note this in the final report" | the second, more specific: the Spec Reviewer is not started; `Compose` writes "no spec available" |
| "Do **not** merge or rerank findings"; "Don't pick a single winner across axes" | `Compose` copies each report whole under its heading; `PickWorst` returns one issue per axis and has no output for a winner |
| "End with a one-line summary" | the last line `Compose` writes |
| "verbatim or lightly cleaned" | verbatim: a write, so no finding can be lost |
| "Under 400 words" (both briefs) | the prompts of `ReviewStandards` and `ReviewSpec`, and their check |
| "Each smell reads *what it is* → *how to fix*; match it against the diff" | the prompt of `ReviewStandards` |
| front matter ("Use when the user wants to review a branch, a PR, work-in-progress changes") | `out of scope`: when the source's runtime loads the skill. The given diff command sees commits only, so uncommitted work is not reviewed |
| "in the foreground" | `out of scope`: the source's runtime; its effect, waiting for both, is the join of `ReviewAxes` |
| "## Why two axes" | `out of scope`: the reason, no work; its rule is carried by `Compose` |
| running `/setup-matt-pocock-skills` | `out of scope`: the User does it after the end `setupNeeded` |

## Required contents

| item | carried by |
| --- | --- |
| "The full diff command and commit list" (both prompts) | parameters `diffCommand`, `commits` of `AxisReview` |
| "The list of standards-source files you found in step 3" | parameter `standardsSources` |
| "**plus the smell baseline from step 3** pasted in full" | the prompt of `ReviewStandards`: the two rules and the 12 smells, word for word |
| "The brief: \"Report, per file/hunk where relevant ...\"" | the prompt of `ReviewStandards`, word for word |
| "The path or fetched contents of the spec" | parameter `spec` |
| "The brief: \"Report: (a) requirements the spec asked for ...\"" | the prompt of `ReviewSpec`, word for word |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" | the prompt of `FindStandards`; `namedFiles` checked against `standardsSources` |

## Done when

| condition | checked by |
| --- | --- |
| the fixed point resolves, the diff is non-empty | `PinFixedPoint` `pinned`: a 40-character `resolvedSha`, a file in `changedFiles`, commits |
| the first place with a spec wins | `FindSpec`: found at one place only; the path the User passed is in `tried` unless an issue was found |
| "cite the standard (file + the rule)" | `ReviewStandards`: `(standard: <file>, <rule>)`, the file one of `standardsSources` |
| "name it and quote the hunk"; "baseline smells are always judgement calls" | `ReviewStandards`: `[judgement] possible <Smell>`, one of the 12 names, a quote line per smell |
| "Distinguish hard violations from judgement calls" | `ReviewStandards`: each finding marked `[hard]` or `[judgement]` |
| "Quote the spec line for each finding" | `ReviewSpec`: `(a)`, `(b)` or `(c)`, a quote line per finding |
| "the worst issue _within each axis_ (if any)" | `PickWorst`: words of that axis's own report, empty exactly when it has no finding |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker provided | `CheckTracker` `setupNeeded`, end `setupNeeded`, `notice` naming the command |
| the User gives no fixed point | `AskFixedPoint` declined, end `cancelled` (the source names no end) |
| an answer of spaces, or a place left out | the same form asked again, saying what is missing |
| the fixed point does not resolve | end `badRef`, `notice` names it |
| the diff is empty | end `emptyDiff`, `notice` says so |
| an issue cannot be fetched | the search goes on (q6); it is in `unfetchedIssues`, named by `AskSpec`'s form and by `review.md` |
| the path the User passed cannot be read | the search goes on, the source's order; `AskSpec`'s form names it |
| the User says there is no spec | `noSpec` to `FindStandards`, `spec` empty |
| the User dismisses the spec question | `declined` to `FindStandards`, `spec` empty: as no spec (q5) |
| the place the User gives cannot be read | `specUnreadable` back to `AskSpec`, naming it (loop, unbounded: the User ends it, q3); never taken as no spec |
| no standards documented | `standardsListed` with an empty list: the baseline still applies |
| one reviewer fails, the other reports | `reviewed`: `review.md` says under its heading and in the summary that the review failed and gave no result (q4) |
| no reviewer reports | `ReviewAxes` `failed`: end `failed` |
| an agent's output breaks its format | back to the same agent (loop, bounded: three calls), then as its failure |
| an agent of `CodeReview` fails | end `failed`; no report is presented |
| a review without findings | the same end `reported`: findings are content, not a route |

## Outside

| resource | how |
| --- | --- |
| the Git repository under review | start parameter `repo`, only read; fake: `fixtures/setup.sh` builds `repo` |
| the issue tracker | start parameter `trackerDoc`, the "tracker doc" the source refers to and does not give; only read; fake: `fixtures/tracker/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| User (starts the run: `CodeReview`; input: its start parameters) | `AskFixedPoint`, `AskSpec`, `CheckTracker` (is told) | `answered`, `cancelled`, `placeGiven`, `noSpec`, `declined` |
| Review Lead (assumed: the agent running the skill) | `CheckTracker`, `CheckFixedPoint`, `PinFixedPoint`, `FindSpec`, `ReadSpec`, `FindStandards`, `PickWorst`, `Compose` | `reported` (`Compose`) |
| Standards Reviewer | `ReviewAxes`, `ReviewStandards`, `Publish` | `standardsReported` |
| Spec Reviewer | `ReviewAxes`, `ReviewSpec`, `Publish` | `specReported` |
| (check) | `PinFixedPoint`, `FindSpec`, `ReadSpec`, `FindStandards`, `PickWorst`, `ReviewStandards`, `ReviewSpec` | `pinned`, `badRef`, `emptyDiff`, `specFound`, `specNotFound`, `specUnreadable`, `standardsListed`, `worstPicked`, `revise` |
| (decision) | `CheckTracker`, `CheckFixedPoint`, `PickAxis` | `provided`, `setupNeeded`, `given`, `notGiven`, `standards`, `spec` |
| (join, handler) | `ReviewAxes`, `Publish`, `NoReport` | `reviewed`, `failed` (`ReviewAxes`), `reported` (`Publish`), `notDone` |

## Goals

- `CodeReview`'s outcome "review.md holds the axes under ## Standards and ## Spec, unmerged" (`reported`): `Aggregate`, from the reports `ReviewAxes` gathers.
- `CodeReview`'s outcome "ends with a one-line summary" (`reported`): `Aggregate` (`PickWorst` the worst issues, `Compose` the line).
- `CodeReview`'s outcome "when it stopped before reviewing, notice tells the User why" (`setupNeeded`, `badRef`, `emptyDiff`, `cancelled`): `Preconditions`.
- `CodeReview` without a report (`failed`): an agent failed, or no reviewer reported; the reason is the run's.
- `Preconditions`'s outcome "the fixed point resolves, the diff is non-empty": `PinFixedPoint`; "diffCommand and commits are captured": `CheckFixedPoint` or `AskFixedPoint`, then `PinFixedPoint`; "notice tells the User why": `CheckTracker`, `AskFixedPoint`, `PinFixedPoint`.
- `SpecSource`'s outcome "spec holds the spec's path or fetched contents": `FindSpec`, `ReadSpec`; "is empty when the User says there is none or dismisses the question": `AskSpec`; "unfetchedIssues lists each referenced issue": `FindSpec`.
- `Aggregate`'s outcome "each report under its own heading", "names each issue that could not be fetched", "ends with the one-line summary": `Compose`; the worst issues in it: `PickWorst`.
- `AxisReview`'s outcome "the axis's findings when the reviewer reported" (`reported`): `ReviewStandards` or `ReviewSpec`, then `Publish`; "ended without a report" (`notDone`): `NoReport`.
- Action "tell the user to run `/setup-matt-pocock-skills`": `CheckTracker`, by the Review Lead.
- Action "ask the user where the spec is": `AskSpec`, answered by the User.
- Action "note this in the final report" (no spec): `Compose`, by the Review Lead.

## For RESULT.md

- Stand-in rows keyed on `path`: `PinFixedPoint` (a bad ref, an empty diff) and `FindSpec` (no spec found), used only where the generated smoke paths all start with the fixed point `main`. The same rows also exist keyed on the fixed point (`nope`, `HEAD`) and on the commits (`HEAD~1`, `HEAD~2`), as the fake repository gives them.
- Departure: the table cannot see the repository, so that `namedFiles` and `tried` are complete, and that each finding is true, rests on the agents.
- Departure: the word limit counts words between spaces, the quoted lines included.
- Assumed: the tracker document is a path given at the start (the source refers to it without giving it); what the User is told when a run stops before a review is `notice`, an output of `CodeReview` beside `review.md`.
- The stand-in of `ReviewSpec` fails on the spec the User names in the smoke path (`product/discounts.md`), so that a run shows one failed reviewer beside one report (q4); the file is readable, a real reviewer would report.
- Never run, proved on the chart and by rule cases only: the end `setupNeeded` (it needs `trackerDoc` left out, and the check always gives a fixture parameter), the repeat of the spec question, and no reviewer reporting.
