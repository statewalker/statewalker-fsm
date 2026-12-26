# MAPPING: code-review

Two processes: `CodeReview` (the run) and its child `AxisReview` (one review, one sub-agent). Every leaf is an events table; there is no code. "Answers q1" to "q3" are the owner's answers.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/CheckTracker` | a decision on `trackerDoc`, before anything else (Answers q1) |
| "Whatever the user said is the fixed point" | `CodeReview/CheckFixedPointGiven` | a decision on the start parameter `fixedPoint`, taken as said |
| "If they didn't specify one, ask for it" | `CodeReview/AskFixedPoint` | a person's step, asked until not blank |
| "Capture the diff command once"; "Also note the list of commits"; "confirm the fixed point resolves … and the diff is non-empty" | `CodeReview/PinFixedPoint` | agent work: a table cannot run git, so the reviewer runs the source's commands and the table checks the SHA, the changed files, the commits and the three dots |
| "Look for the originating spec, in this order" | `CodeReview/FindSpec` | agent work; `tried` lists the sources in order, and the table checks that the one chosen is the first found |
| "If nothing is found, ask the user where the spec is" | `CodeReview/AskSpec` | a person's step: a choice with text |
| "Search the repo for every file that documents how code should be written" | `CodeReview/ListStandards` | agent work |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return" | `CodeReview/Review` | a parallel group: one `AxisReview` child per axis, joined when all have ended |
| (engine) one child process serves both axes: "Both axes run as **parallel sub-agents**" | `AxisReview/SelectAxis` | a decision on the parameter `axis` |
| "**Standards sub-agent prompt** should include" | `AxisReview/ReviewStandards` | agent work |
| "**Spec sub-agent prompt** should include" | `AxisReview/ReviewSpec` | agent work |
| (engine) "aggregate the reports they return" | `AxisReview/PublishReport` | the report handed back word for word through the shared data |
| (engine) a failed review does not stop the other axis (Answers q2) | `AxisReview/EndWithoutReport` | ends the child without a report |
| "total findings per axis, and the worst issue _within each axis_ (if any)" | `CodeReview/Aggregate` | agent work: the counts and the worst issue of each report, a phrase copied from that report |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned"; "End with a one-line summary" | `CodeReview/Present` | a composed file, `review.md`: verbatim is the source's first choice, and composing it from the data makes merging or reranking impossible |

## Required contents

| source | carried by |
| --- | --- |
| Standards: "The full diff command and commit list" | parameters `diffCommand`, `commits`, read by the prompt `ReviewStandards` |
| Standards: "The list of standards-source files you found in step 3" | parameter `standards`, absolute paths the sub-agent reads |
| Standards: "**plus the smell baseline from step 3** pasted in full" | the prompt `ReviewStandards`: the twelve smells and the two rules, word for word |
| Standards brief: "Report, per file/hunk where relevant, …" "Under 400 words." | the prompt `ReviewStandards`, word for word |
| Spec: "The diff command and commit list" | parameters `diffCommand`, `commits`, read by the prompt `ReviewSpec` |
| Spec: "The path or fetched contents of the spec" | parameters `specLocation` (a path) and `specText` (fetched contents) |
| Spec brief: "Report: (a) requirements the spec asked for …" "Under 400 words." | the prompt `ReviewSpec`, word for word |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" | `ListStandards` returns every such file in `named`; the table checks that each is in `standards` |
| "Do **not** merge or rerank findings"; "Don't pick a single winner across axes" | `Present` pastes each report under its own heading; the prompt `Aggregate` says it for the summary |
| "Start every sub-agent with a fresh context window"; "so they don't pollute each other's context" | each review is a child process of its own, with one agent call; `Review` passes the standards files only to the Standards child and the spec only to the Spec child |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker provided | `setupNeeded` end; `notice` tells the user to run `/setup-matt-pocock-skills`; nothing was reviewed |
| a tracker provided, no issue referenced | `FindSpec` goes on to the next source (Answers q1) |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents" | `badRef` and `emptyDiff` ends from `PinFixedPoint`, `notice` naming the fixed point; no child was started; also when the ref came from `AskFixedPoint` |
| the user declines `AskFixedPoint`, or dismisses `AskSpec` with no statement either way | `cancelled` end (Answers q3), `notice` saying which |
| a blank fixed point | `AskFixedPoint` asked again (loop, unbounded: the user may decline) |
| "located" without a place | `AskSpec` asked again (loop, unbounded: the user may decline) |
| the place the user named holds no readable spec | `FindSpec` `specNotFound` back to `AskSpec`, its message showing what was tried (loop, unbounded: the user names another place, says there is none, or declines) |
| "If they say there isn't one" | `AskSpec` `noSpec` to `ListStandards`; `Review` starts the Standards child only |
| a source that is absent or cannot be read | it holds no spec: noted in `tried`, the search goes on |
| the repository documents no standards: the baseline "applies even when a repo documents nothing" | `ListStandards` `standardsListed` with an empty list; `ReviewStandards` runs |
| one review fails | the child ends `notReported`; `Review` `reviewed` with the other report; `Present` says under the failed axis's heading that its review failed and returned no report, and in the summary that it was not reviewed (Answers q2) |
| no review returned a report | `failed` end from `Review` (Answers q2) |
| a review's empty or missing report | the review fails, with no retry (Answers q2: no automatic retry) |
| a malformed output of `PinFixedPoint`, `FindSpec`, `ListStandards` or `Aggregate` | `revise` back to the state (loop, bounded: three calls in all, then `failed`) |
| `PinFixedPoint`, `FindSpec`, `ListStandards` or `Aggregate` fails | `failed` end (engine) |
| success | `reported` end |

## Two sentences on one case

| case | sentences | chosen |
| --- | --- | --- |
| no spec | step 2: "the **Spec** sub-agent will skip and report "no spec available""; step 4: "skip the Spec sub-agent and note this in the final report" | step 4, which starts the sub-agents: the child is not started; `Present` writes step 2's words under `## Spec` |
| uncommitted work | the description: "work-in-progress changes"; step 1: `git diff <fixed-point>...HEAD` | step 1, the exact command: only committed work is reviewed |
| an issue reference and a path passed | "Look for the originating spec, in this order" | the issue first, even when a path was passed |

## Readings and sentences left out

| source | what became of it |
| --- | --- |
| several issues referenced | all that can be fetched are the spec together (prompt `FindSpec`) |
| "**Speculative Generality**: … needs the spec doesn't have" | the Standards list of step 4 holds no spec: judged from the diff and the commits (prompt `ReviewStandards`) |
| "Under 400 words" | stays in the briefs; the source gives no route for a longer report, so no check fails one |
| "cite the standard", "quote the hunk", "Quote the spec line for each finding" | in the briefs; not checked, since a failed check would lose the report (no retry) |
| "Use when the user wants to review a branch, a PR, …" | out of scope: when the source's own runtime loads the skill |
| "in the foreground" | out of scope as a way of calling; its purpose, both reports in before aggregating, is the join of `Review` |
| "Why two axes" | explanation; its reason is in the prompt `Aggregate`; no step gives a pass or fail verdict |
| running `/setup-matt-pocock-skills` | out of scope: another skill the user runs after the end |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| the git repository, only read | `repo` | `fixtures/setup.sh` builds `repos/orders` (standards, a commit closing an issue) and `repos/plain` (neither) |
| the issue tracker, only read, through its document | `trackerDoc` | `fixtures/tracker/issue-tracker.md` and `fixtures/tracker/issues/45.md` |

Nothing is written outside: no comment, no issue, no change of code.

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `AskFixedPoint`, `AskSpec` | `fixedPointSupplied`, `specLocated`, `noSpec`, `cancelled` |
| reviewer (assumed: the skill's main agent) | `PinFixedPoint`, `FindSpec`, `ListStandards`, `Aggregate`, `Present` | `pinned`, `specFound`, `standardsListed`, `aggregated` |
| standards sub-agent | `Review`, `ReviewStandards` | `standardsReported` |
| spec sub-agent | `Review`, `ReviewSpec` | `specReported` |
| (check, decision) | `CheckTracker`, `CheckFixedPointGiven`, `PinFixedPoint`, `FindSpec`, `SelectAxis`, `EndWithoutReport` | `trackerProvided`, `setupNeeded`, `fixedPointGiven`, `fixedPointMissing`, `badRef`, `emptyDiff`, `specNotFound`, `standards`, `spec`, `notReported`, `revise` |
| (handler, join) | `Review`, `PublishReport`, `Present` | `reviewed`, `published`, `reported`, `failed` (`Review`) |

## Goals

- `CodeReview`'s outcome "review.md holds the Standards and Spec reports unmerged" (`reported`): `Review` with `AxisReview` (the reports), `Present` (the file).
- "then a one-line summary per axis" (`reported`): `Aggregate` (the counts, the worst issue within each axis), `Present` (the line).
- "notice tells the user why there is no review" (`setupNeeded`): `CheckTracker`; (`cancelled`): `AskFixedPoint`, `AskSpec`; (`badRef`, `emptyDiff`): `PinFixedPoint`.
- No review and no `notice`, the engine's reason instead (`failed`): `PinFixedPoint`, `FindSpec`, `ListStandards`, `Review`, `Aggregate`.
- `AxisReview`'s outcome "reviews/<axis>.md holds the sub-agent's report" (`published`): `SelectAxis`, `ReviewStandards` or `ReviewSpec` (the report), `PublishReport` (the shared file); "when the review returned one", else (`notReported`): `EndWithoutReport`.
- Action "tell the user to run `/setup-matt-pocock-skills`": `CheckTracker` (reviewer's words, in `notice`).
- Action "ask for it", "ask the user where the spec is": `AskFixedPoint`, `AskSpec` (user).
