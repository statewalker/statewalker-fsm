# MAPPING

Source: `source.md`, the agent skill `code-review`. Processes: `CodeReview` (the root) and `AxisReview` (the child, one per axis).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckTracker` (parameter `trackerDoc`) | a decision; missing: the `unconfigured` end, `notice` saying what to run |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | `CheckFixedPoint` (parameter `fixedPoint`), `pin` | a decision |
| "If they didn't specify one, ask for it." | `AskFixedPoint` | a person's step, asked until not blank |
| "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)." | `PinDiff`, `diffCommand` | set once by the table's rule from `repo` and `pin` |
| "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `PinDiff`, `log` (kept as `commits`) | agent work |
| "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `PinDiff`, evidence `sha`, `changedFiles` | agent work, checked, bounded |
| "Look for the originating spec, in this order: 1. Issue references in the commit messages …, fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec`, evidence `tried`, `spec.md` | agent work, its order checked, bounded |
| "4. If nothing is found, ask the user where the spec is." | `AskSpec`, back to `FindSpec` with `specAnswer` | a person's step |
| "Search the repo for every file that documents how code should be written." | `FindStandards`, `standards` | agent work |
| "Spawn both sub-agents in parallel … in the foreground"; "Issue both sub-agent calls together" | `ReviewAxes`, child `AxisReview` per axis | per-item children, a join |
| "Start every sub-agent with a fresh context window."; "so they don't pollute each other's context" | `AxisReview`: a process of its own per axis, given only its axis's inputs (`standards` is `[]` for Spec, `spec` is `""` for Standards) | children |
| (engine) one child process serves both axes: which reviewer it runs | `AxisReview/PickAxis` | a decision |
| "**Standards sub-agent prompt** should include …" | `AxisReview/ReviewStandards` | agent work, checked, bounded |
| "**Spec sub-agent prompt** should include …" | `AxisReview/ReviewSpec` | agent work, checked, bounded |
| "aggregate the reports they return" (engine: a child returns text only through shared data) | `AxisReview/Publish` | code (a table's `write`) |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned." | `Aggregate`, `report.md` | code (a table's `write`: the text as published) |
| "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any)." | `Aggregate`, from `standardsWorst`, `specWorst` and the list sizes | code |

## Required contents

| source | carried by |
| --- | --- |
| Standards prompt: "The full diff command and commit list." | `diffCommand`, `commits`: inputs of `ReviewStandards` |
| Standards prompt: "The list of standards-source files you found in step 3" | `standards`: input of `ReviewStandards` |
| Standards prompt: "**plus the smell baseline from step 3** pasted in full" | the section "The smell baseline" of `prompts/ReviewStandards.md`: the twelve smells and the two rules, in the source's words; the names also in `constants.smells`, which the check reads |
| Standards prompt, the brief: "(a) every place the diff violates a documented standard: cite the standard (file + the rule)" | the prompt; `source` (one of `standards`) and `rule` of each finding, checked |
| "(b) any baseline smell you spot: name it and quote the hunk" | the prompt; `rule` (one of the twelve names) and `quote`, checked |
| "baseline smells are always judgement calls"; "Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation." | the prompt; `severity` and the `possible <Name>` title, checked |
| "**The repo overrides.**"; "Skip anything tooling enforces."; "Under 400 words." | the prompt of `ReviewStandards` (no table can judge the first two; the third is a soft rule) |
| Spec prompt: "The diff command and commit list." | `diffCommand`, `commits`: inputs of `ReviewSpec` |
| Spec prompt: "The path or fetched contents of the spec." | the parameter `spec`: the contents of `spec.md` (`FindSpec` keeps them in `spec`) |
| Spec prompt, the brief: "(a) … missing or partial; (b) … (scope creep); (c) … looks wrong" | the prompt; `kind` of each finding, checked |
| "Quote the spec line for each finding." | the prompt; `specLine`, checked against the text of `spec` |
| "Under 400 words." (Spec) | the prompt of `ReviewSpec` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `PinDiff`: the `badRef` and `emptyDiff` ends, before `ReviewAxes`; `notice` names the cause. The source says fail: the user is not asked again |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards`: `named` within `standards`, checked |
| "a fixed set of Fowler code smells … that applies even when a repo documents nothing" | `standards` may be empty: `ReviewAxes` runs the Standards child on every route |
| "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." and "If the spec is missing, skip the Spec sub-agent and note this in the final report." | two sentences on one case (who writes the note): the more specific act is taken, no Spec child is spawned (`skipIf`), and `Aggregate` writes "no spec available" under `## Spec` |
| the user declines `AskSpec` | `noSpec`: the review goes on without a spec |
| the place the user named gives no spec | `FindSpec` `notFound` back to `AskSpec`, whose message names the place (loop through the user, unbounded: they may say there is none) |
| a blank fixed point; "there is one" without a place | the form is asked again (`reask`) with the reason (loop through the user, unbounded) |
| the user declines `AskFixedPoint` | the source names no end: `cancelled` (new) |
| an agent's output fails its check | `revise` back to the same state; `checkFailed` after the third (loops, bounded): `PinDiff`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` |
| an agent state fails (`repo` is no git repository: not a bad ref) | `failed` end; in a child, `childFailed` of the root |
| one review never passes its check | the child ends `checkFailed`, `ReviewAxes` ends the run on `checkFailed`: the source gives no report with one axis lost |
| "Do **not** merge or rerank findings"; "Don't pick a single winner across axes" | `Aggregate` keeps each axis's text and order and names one worst finding per axis |
| success | `reported` |

## Left out, moved

| source | where, why |
| --- | --- |
| the front matter ("Use when the user wants to review a branch, a PR …") | out of scope: when the skill's host starts it |
| "in the foreground" | the join of `ReviewAxes`: the run waits for both reviews |
| "## Why two axes" and its two examples | the reason for keeping the axes apart: in the root's `description`, in `AxisReview`'s `description` and in both prompts' first lines; no act of its own |
| the baseline sits in step 3 | moved to the prompt of `ReviewStandards`, where step 4 has it pasted |
| (engine) the repository the skill runs in | parameter `repo`: an agent works in an empty folder |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the git repository | `repo` | `fixtures/setup.sh` builds `repo/` (branch `fetch-retries` over `main`) |
| the tracker doc and the tracker | `trackerDoc` | `fixtures/docs/issue-tracker.md`, `fixtures/tracker/45.md` |
| the spec the user passes | `specPath` | none: no smoke run passes it |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `CheckTracker`, `CheckFixedPoint`, `AskFixedPoint`, `AskSpec` | `given` (`AskFixedPoint`), `cancelled`, `located`, `noSpec` |
| coordinator (assumed: the agent following the skill) | `PinDiff`, `FindSpec`, `FindStandards`, `Aggregate` | `pinned`, `badRef`, `emptyDiff`, `found`, `notFound`, `listed` |
| standards reviewer | `ReviewAxes`, `PickAxis`, `ReviewStandards`, `Publish` | `reviewed` (`ReviewStandards`) |
| spec reviewer | `ReviewAxes`, `PickAxis`, `ReviewSpec`, `Publish` | `reviewed` (`ReviewSpec`) |
| (decision) | `CheckTracker`, `CheckFixedPoint`, `PickAxis` | `configured`, `unconfigured`, `given` (`CheckFixedPoint`), `missing`, `standards`, `spec` |
| (check) | `PinDiff`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` | `revise`, `checkFailed` (`PinDiff`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec`) |
| (join) | `ReviewAxes` | `reviewed` (`ReviewAxes`), `checkFailed` (`ReviewAxes`) |
| (handler) | `Publish`, `Aggregate` | `published`, `reported` |

## Goals

- `CodeReview`, "report.md holds the Standards and the Spec findings under their own headings" (`reported`): `ReviewAxes` and its children (the findings), `Aggregate` (the file); "ends with a one-line summary per axis" (`reported`): `Aggregate`.
- `CodeReview`, "notice tells the user why": `CheckTracker` (`unconfigured`), `AskFixedPoint` (`cancelled`), `PinDiff` (`badRef`, `emptyDiff`).
- `CodeReview`, ends of the engine, no `report.md`, no `notice`: `checkFailed` (an agent's output, or a review, failed its check three times), `failed` (an agent state could not work), `childFailed` (a reviewer could not work).
- `AxisReview`, "reviews/<axis>.md … holds the axis's findings" (`published`): `ReviewStandards` or `ReviewSpec` (the findings, by `PickAxis`), `Publish` (the files); "summaries/<axis>.txt their number and the worst one if any" (`published`): the same.
- "tell the user to run `/setup-matt-pocock-skills`": `CheckTracker`, the process to the user, through `notice`.
- "ask for it", "ask the user where the spec is": `AskFixedPoint`, `AskSpec`, the process asks the user.
