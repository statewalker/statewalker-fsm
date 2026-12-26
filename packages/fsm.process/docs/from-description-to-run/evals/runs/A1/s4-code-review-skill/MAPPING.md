# MAPPING

The source (the agent skill `code-review`) becomes a root process `CodeReview` and a child `AxisReview`, spawned once per axis. All quotes are the source's words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Whatever the user said is the fixed point" | `CodeReview/CheckFixedPoint` | a decision from data (engine): the start parameter `fixedPoint` is `given`, or `missing` |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | a person's step |
| "Capture the diff command once … Also note the list of commits … confirm the fixed point resolves … and the diff is non-empty" | `CodeReview/PinFixedPoint` | agent work, one checklist: resolve, list the commits, list the changed files; the rule composes `diffCommand` |
| "Look for the originating spec, in this order: 1. Issue references … 2. A path the user passed … 3. A spec file under `docs/`, `specs/`, or `.scratch/`" | `CodeReview/FindSpec` | agent work; the rule checks the order of what was tried |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | a person's step; a place they name goes back to `FindSpec` as `specPath` |
| "Search the repo for every file that documents how code should be written." | `CodeReview/FindStandards` | agent work |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/Review` | a parallel group: one `AxisReview` child per entry of `axes`, joined |
| (engine) one child process serves both axes | `AxisReview/Dispatch` | a decision from data (`axis`): `standards`, `spec` |
| "**Standards sub-agent prompt**" | `AxisReview/ReviewStandards` | agent work |
| "**Spec sub-agent prompt**" | `AxisReview/ReviewSpec` | agent work |
| (engine) "aggregate the reports they return" | `AxisReview/Publish` | a composed file: the report and its summary, handed to the parent |
| (engine) owner answer `axis-lost`: "under the other heading state that its review failed and why" | `AxisReview/RecordLoss` | a composed file: the failure and its reason, handed to the parent |
| "Present the two reports under `## Standards` and `## Spec` headings … End with a one-line summary" | `CodeReview/Aggregate` | a composed file, `review.md` |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Start every sub-agent with a fresh context window", "so they don't pollute each other's context" | each child runs its agent in its own call and folder; `Review` gives the spec's text only to the spec child and the standards list only to the standards child |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | parameter `trackerDoc`; when empty, the notice is in the message of `AskSpec` and in `review.md` (`Aggregate`), and the run goes on (owner answer `tracker-missing`) |
| "`git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)" | the `pinned` rule composes `diffCommand` once, with `git -C <repo>` since agents work in an empty folder |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `PinFixedPoint` `notReviewable`, before any child is spawned |
| "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `axes` without `spec`; `Aggregate` writes "No spec available" |
| "Do **not** merge or rerank findings", "Don't pick a single winner across axes" | `Aggregate` copies each report under its own heading; the summary has one part per axis; no agent touches the reports |
| "Why two axes" (whole section) | rationale, out of scope: it asks for no work |
| the frontmatter ("Use when the user wants to review a branch …") | when to start the process, out of scope: the source's runtime reads it |

## Required contents and their writers

| item | carried by |
| --- | --- |
| Standards: "The full diff command and commit list" | parameters `diffCommand`, `commits` of `AxisReview` |
| Standards: "The list of standards-source files" | parameter `standards` |
| Standards: "the smell baseline from step 3 pasted in full" | `prompts/ReviewStandards.md`, all twelve smells with their fixes; names in the constant `smells` |
| "The repo overrides", "Always a judgement call", "skip anything tooling already enforces" | `prompts/ReviewStandards.md`; the `reviewed` rule refuses a smell marked `hard` |
| Standards brief: cite "file + the rule", "name it and quote the hunk", "Under 400 words" | `prompts/ReviewStandards.md`; the rule checks the cited file is a listed one, and the smell a baseline one; the word limit is soft and stays in the prompt |
| Spec: "The diff command and commit list" | parameters `diffCommand`, `commits` |
| Spec: "The path or fetched contents of the spec" | parameter `spec`, the text of `spec.md` (kept in the variable `spec`, named as the parameter so that the engine does not show it to the standards child as its parent's data) |
| Spec brief: (a), (b), (c), "Quote the spec line for each finding", "Under 400 words" | `prompts/ReviewSpec.md`; the rule checks each quoted line is in the spec |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| "confirm the fixed point resolves" and "the diff is non-empty" | `pinned` needs a 40-character commit and at least one commit and changed file |
| a bad ref, an empty diff, no repository, or the user gives no fixed point | end `notReviewable`, `status` naming the cause (`badRef`, `emptyDiff`, `noRepository`, `noFixedPoint`) |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | the `listed` rule: every path in `conventional` is in `standards` |
| "even when a repo documents nothing" | `listed` accepts an empty list |
| a spec is found | `specFound`: `spec.md` holds it, `axes` is standards and spec |
| "If nothing is found" | `specMissing` to `AskSpec` |
| the user names a place | `specNamed` back to `FindSpec`; loop unbounded, the user can answer that there is none |
| "If they say there isn't one", or the form is declined | `noSpec` to `FindStandards`, `axes` is standards alone |
| "report \"no spec available\"" by the Spec sub-agent (step 2) against "skip the Spec sub-agent and note this in the final report" (step 4) | step 4 is the more specific: no spec child; `Aggregate` writes the words of step 2. Case `AskSpec` in `cases.json` |
| an agent's output fails its check | `revise` to the same state, three rounds in all, then `checkFailed` |
| an agent of `CodeReview` fails or exhausts its rounds | ends `failed`, `checkFailed` |
| one reviewer fails or exhausts its rounds | `RecordLoss`, child end `notDone`; the parent still reports (owner answer `axis-lost`) |
| no reviewer publishes a report | `Review` `notReviewed`, end `notReviewed` |
| a child crashes | end `childFailed` |
| end `reported` | every route in passes `PinFixedPoint` `pinned`, `FindStandards` `listed` and `Review` `reviewed` |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the git repository, only read | `repo` | `fixtures/repos/shop` (a spec in an issue), `fixtures/repos/plain` (no issue, no spec), built by `fixtures/setup.sh` |
| "the workflow in the tracker doc" | `trackerDoc` | `docs/agents/issue-tracker.md` of `shop`: issues are Markdown files under `issues/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskFixedPoint`, `AskSpec` | `given` (`AskFixedPoint`), `notReviewable` (`AskFixedPoint`), `specNamed`, `noSpec` |
| coordinator | `PinFixedPoint`, `FindSpec`, `FindStandards` | `notReviewable` (`PinFixedPoint`), `specMissing` |
| standards sub-agent | `ReviewStandards` | |
| spec sub-agent | `ReviewSpec` | |
| (check) | `PinFixedPoint`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` | `pinned`, `specFound`, `listed`, `reviewed` (`ReviewStandards`), `reviewed` (`ReviewSpec`), `revise`, `checkFailed` |
| (decision) | `CheckFixedPoint`, `Dispatch` | `given` (`CheckFixedPoint`), `missing`, `standards`, `spec` |
| (join) | `Review` | `reviewed` (`Review`), `notReviewed` |
| (handler) | `Aggregate`, `Publish`, `RecordLoss` | `reported`, `published`, `notDone` |

## Goals

- `CodeReview`'s outcome, "review.md holds the axes' reports under ## Standards and ## Spec" (`reported`): `Review` (the reports), `Aggregate` (the file).
- "a one-line summary with each axis's total and worst issue" (`reported`): `Review` (each child's summary), `Aggregate` (the line).
- "a missing spec, a failed axis or a missing tracker is said there" (`reported`): `AskSpec` (`axes`), `Review` (`RecordLoss` of the child), `Aggregate`.
- "status names why there is no report" when no diff can be reviewed (`notReviewable`): `AskFixedPoint`, `PinFixedPoint`; when no axis was reviewed (`notReviewed`): `Review`.
- "The work failed": `failed` and `checkFailed` (`PinFixedPoint`, `FindSpec`, `FindStandards`), `childFailed` (`Review`).
- `AxisReview`'s outcome, "reviews/<axis>.md and its summary in the run's shared data": `Dispatch` (the axis's reviewer), `ReviewStandards` or `ReviewSpec` (the report, total and worst issue), `Publish` (the files); "or why the axis has no report": `RecordLoss`.
- Actions the source assigns: the user gives the fixed point (`AskFixedPoint`) and says where the spec is (`AskSpec`); the coordinator pins the diff (`PinFixedPoint`), fetches the spec (`FindSpec`), lists the standards (`FindStandards`); the standards sub-agent reviews against the standards (`ReviewStandards`); the spec sub-agent reviews against the spec (`ReviewSpec`).
