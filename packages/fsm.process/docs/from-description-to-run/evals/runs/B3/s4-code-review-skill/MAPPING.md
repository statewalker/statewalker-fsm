# MAPPING

Source: the agent skill `code-review` (`source.md`). Root process `CodeReview`; each review sub-agent is a child process `AxisReview`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/CheckRequest` (`unconfigured`) | a decision on the parameter `trackerDoc`; the telling is the output `notice` |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)" | `CheckRequest` (`pointGiven`) | a decision on the parameter `fixedPoint`, kept in `point` |
| "If they didn't specify one, ask for it" | `CheckRequest` (`pointMissing`), `AskFixedPoint` | a decision, a person's form asked until it is not blank |
| "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)" | `PinFixedPoint`, its `set` of `diffCommand` | composed by the table from `repo` with `point`: the same text for both reviewers |
| "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`" | `PinFixedPoint`, `commits` | agent work (git) |
| "Before going further, confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `PinFixedPoint` (`pinned`) | agent work, checked by its evidence (`resolvedSha`, `changedFiles`) |
| "Look for the originating spec, in this order" 1 to 3 | `IdentifySpec` (a composite: its states share `searched` with `specPath`), `FindSpec` | agent work; `searched` proves the order |
| "If nothing is found, ask the user where the spec is" | `FindSpec` (`noneFound`), `AskSpec` | a person's form |
| "Search the repo for every file that documents how code should be written" | `FindStandards` (`listed`) | agent work |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return" | `Reviews`, child `AxisReview` once per axis | a parallel group, a join |
| (engine) one child process serves both axes: serves "Both axes run as parallel sub-agents" | `AxisReview/PickAxis` (`standardsAxis`, `specAxis`) | a decision on the parameter `axis` |
| "**Standards sub-agent prompt** should include" | `AxisReview/ReviewStandards` | agent work |
| "**Spec sub-agent prompt** should include" | `AxisReview/ReviewSpec` | agent work |
| (engine) a child hands its report back: serves "aggregate the reports they return" | `AxisReview/PublishReport` | a write to the run's shared data |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned" | `Aggregate` | a write from the two reports: `review.md` |

## Sentences carried inside a state

| source | where |
| --- | --- |
| "Start every sub-agent with a fresh context window"; "so they don't pollute each other's context" | every agent state is a call of its own; each reviewer is a child with its own folder; `Reviews` passes `standards` to the Standards child only, `specSource` with `spec` to the Spec child only |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents" | `PinFixedPoint` (`notReviewable`) comes before `Reviews` |
| "Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc" | prompt `FindSpec`, place `commits`: it reads the full messages, then follows `trackerDoc` |
| "A path the user passed as an argument" | parameter `specPath`; prompt `FindSpec`, place `argument` |
| "A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature" | prompt `FindSpec`, place `files` |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" | prompt `FindStandards`; the rule of `listed` compares `named` with `standards` |
| "the Standards axis always carries the **smell baseline**": the twelve smells, "The repo overrides", "Always a judgement call", "skip anything tooling already enforces" | prompt `ReviewStandards`, "The smell baseline", in full; the rule of `standardsReviewed` accepts a smell by its baseline name, never as a violation (constant `smells`) |
| Standards prompt: "The full diff command and commit list" | parameters `diffCommand`, `commits` of `AxisReview`, inputs of `ReviewStandards` |
| Standards prompt: "The list of standards-source files you found in step 3, plus the smell baseline from step 3 pasted in full" | parameter `standards`; the baseline in the prompt `ReviewStandards` |
| Standards prompt: the brief "Report, per file/hunk where relevant…" | prompt `ReviewStandards`, "Your brief", word for word; `findings` holds its facts: `basis` cites the standard, `hunk` quotes the hunk, `kind` tells hard violations from judgement calls |
| Spec prompt: "The diff command and commit list" | parameters `diffCommand`, `commits`, inputs of `ReviewSpec` |
| Spec prompt: "The path or fetched contents of the spec" | parameters `specSource` (the path), `spec` (the contents, from `spec.md`) |
| Spec prompt: the brief "Report: (a) requirements the spec asked for that are missing…" | prompt `ReviewSpec`, "Your brief", word for word; `kind` is (a) `missing`, (b) `scope creep`, (c) `wrong`; `basis` is the quoted spec line, compared with `spec` |
| "Under 400 words" (both briefs) | both prompts; a soft rule, so no check counts the words |
| "Do **not** merge or rerank findings" | `PublishReport` writes the findings in the sub-agent's order; `Aggregate` puts one report after the other |
| "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any)" | `worst` of each reviewer; `PublishReport` writes `reviews/<axis>.txt`, `Aggregate` the last line of `review.md` |
| "Don't pick a single winner across axes" | `Aggregate` names a worst issue per axis, no other |
| "## Why two axes" with its two examples | out of scope: the reason for the shape; the root's description says that neither axis masks the other |
| the front matter's "Use when the user wants to review a branch, a PR…" | out of scope: when to start the process |
| "in the foreground" | out of scope: the source's own runtime; here `Reviews` waits for both children |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | end `unconfigured`, `status` `unconfigured`, `notice` naming the command |
| "A bad ref or empty diff should fail here" | end `notReviewable`, `status` `badRef`, else `emptyDiff` |
| the user declines `AskFixedPoint` | the same end `notReviewable`, `status` `withdrawn` (the source's only non-success end) |
| a blank fixed point | `reask` of `AskFixedPoint` (a loop through the user, who may decline) |
| "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"" | `AskSpec` (`noSpec`), `specSource` `""`; `Reviews` starts the Standards child only; `Aggregate` writes "no spec available" under `## Spec` |
| the user declines `AskSpec` | `noSpec` too: the review can do without a spec |
| the user says where the spec is | `AskSpec` (`located`) to `FindSpec`, the place in `specPath`; nothing there: `noneFound`, asked again showing the places tried (a loop through the user, unbounded: they may answer that there is none) |
| two sentences on a missing spec: "the **Spec** sub-agent will skip and report "no spec available"" against "If the spec is missing, skip the Spec sub-agent and note this in the final report" | the second, more specific to the spawning, is followed: no Spec child runs; the report carries the first one's words |
| the user passed a path, the commits also refer to an issue | the source's order holds: `commits` first |
| an agent's output breaks its state's rule | `revise` back to the same state (loop, three calls in all), then `checkFailed` (`PinFixedPoint`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec`) |
| the repository cannot be read, an agent call fails | end `failed` (`PinFixedPoint`, `FindSpec`, `FindStandards`); in a child, its `failed` is the parent's `childFailed` |
| an axis ends without its report | `Reviews`: `checkFailed`; a failed child: `childFailed` |
| success | `published` (`AxisReview`), `reviewed` (`CodeReview`) |

## Outside resources

| resource | carried by |
| --- | --- |
| the git repository | parameter `repo` (the source works in the current one), only read |
| the tracker, "the workflow in the tracker doc" | parameter `trackerDoc`, a document `FindSpec` follows with its own tools |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskFixedPoint`, `AskSpec` | `pointNamed`, `notReviewable` (`AskFixedPoint`), `located`, `noSpec` |
| assistant (the skill's own agent) | `CheckRequest`, `PinFixedPoint`, `FindSpec`, `FindStandards`, `Aggregate` | `pinned`, `notReviewable` (`PinFixedPoint`), `found`, `noneFound`, `listed` |
| standards reviewer | `Reviews`, `ReviewStandards` | `standardsReviewed` |
| spec reviewer | `Reviews`, `ReviewSpec` | `specReviewed` |
| (decision) | `CheckRequest`, `PickAxis` | `unconfigured`, `pointGiven`, `pointMissing`, `standardsAxis`, `specAxis` |
| (check) | `PinFixedPoint`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` | `revise`, `checkFailed` (`PinFixedPoint`), `checkFailed` (`FindSpec`), `checkFailed` (`FindStandards`), `checkFailed` (`ReviewStandards`), `checkFailed` (`ReviewSpec`) |
| (join) | `Reviews` | `reported`, `checkFailed` (`Reviews`) |
| (handler) | `Aggregate`, `PublishReport` | `reviewed`, `published` |

## Goals

- `CodeReview`, "review.md holds the Standards report under ## Standards" (`reviewed`): `FindStandards` (its sources), `Reviews` with `AxisReview` (the report), `Aggregate` (the file).
- `CodeReview`, "the Spec report under ## Spec" (`reviewed`): `IdentifySpec` (the spec), `Reviews` with `AxisReview`, `Aggregate`; "no spec available" when there is no spec: `AskSpec`, `Aggregate`.
- `CodeReview`, "unmerged, then one summary line" (`reviewed`): `PublishReport`, `Aggregate`.
- `CodeReview`, "when there was nothing to review, status says why, notice what the user is told": `CheckRequest` (`unconfigured`), `AskFixedPoint` with `PinFixedPoint` (`notReviewable`).
- `CodeReview`, engine ends, with no review: `checkFailed` (an agent's output kept failing its check), `failed` (an agent could not work), `childFailed` (a reviewer could not work); the engine's facts say why, `status` is not set.
- `IdentifySpec`, "spec.md holds its text with specSource naming where it is": `FindSpec`; "when the user says there is none, specSource is empty": `AskSpec`.
- `AxisReview`, "the axis's report, with its number of findings with its worst issue": `ReviewStandards`, `ReviewSpec` (the findings, the worst), `PublishReport` (the files).
- Action "tell the user to run `/setup-matt-pocock-skills`": the assistant, in `CheckRequest` (`notice`).
- Action "ask the user where the spec is": the assistant, in `AskSpec`.
