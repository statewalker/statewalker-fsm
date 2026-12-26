# MAPPING: the code-review skill

Two processes: `CodeReview` (the root) and `AxisReview` (its child, one per axis). No path files: the layers prove the routes and rules.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/Tracker` | a decision on the parameter `tracker` (the tracker's doc); absent: the end `unconfigured`, `notice` telling the user what to run |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | `CodeReview/PointGiven` | a decision on the parameter `fixedPoint` |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | a person's step, asked again while blank |
| "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)." | `CodeReview/Pin` | the event `pinned` sets `diffCommand` once from the point (code); every reader uses that variable |
| "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `CodeReview/Pin` | agent work: `commits` |
| "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `CodeReview/Pin` | agent work, checked: `commit` is a full SHA, `changedFiles` is not empty |
| "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `CodeReview/SpecSource/FindSpec` | agent work, checked: `searched` lists the places in that order, ending at the first found |
| "4. If nothing is found, ask the user where the spec is." | `CodeReview/SpecSource/AskSpec` | a person's step; the place goes back to `FindSpec`, which reads it |
| "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `CodeReview/FindStandards` | agent work, checked: every file of `conventional` is in `standards` |
| "Both axes run as **parallel sub-agents** so they don't pollute each other's context"; "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/Reviews` | one `AxisReview` child per axis, started together, joined |
| (engine) one kind of child per spawning leaf: the child routes by its axis; serves "Spawn both sub-agents in parallel" | `AxisReview/Axis` | a decision on the parameter `axis` |
| "**Standards sub-agent prompt**" and its brief | `AxisReview/ReviewStandards` | agent work, checked |
| "**Spec sub-agent prompt**" and its brief | `AxisReview/ReviewSpec` | agent work, checked |
| (engine) a child hands its report back through shared data; serves "aggregate the reports they return" | `AxisReview/Publish` | code (a `write`): the report and its part of the summary line |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned." | `CodeReview/Compose` | code (a `write`): `report.md`, both reports verbatim |
| "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any)." | `CodeReview/Compose` | the last line of `report.md` |

## Sentences moved, narrowed or left out

| source | where |
| --- | --- |
| "Start every sub-agent with a fresh context window." | every agent state is a call of its own with a fresh context; the two axes are two instances, each prompt holding its own axis's inputs only |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `Pin` comes before `Reviews`; ends `noFixedPoint` and `emptyDiff` |
| "The full diff command and commit list." (both prompts) | parameters `diffCommand` and `commits` of `AxisReview`, inputs of both agent states |
| "The list of standards-source files you found in step 3" | `standards`: `FindStandards` → `Reviews` → parameter `standards` → `ReviewStandards` |
| "**plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it)" | `prompts/ReviewStandards.md`: the two rules and the twelve smells, word for word |
| "**The repo overrides.**", "**Always a judgement call.**", "skip anything tooling already enforces" | `prompts/ReviewStandards.md`; the judgement call is also checked (a `baseline` finding has `kind` `judgement` and the label "possible <smell>") |
| "(a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls" | `prompts/ReviewStandards.md`; checked through `findings` (`source`, `rule`, `kind`, `quote`) against `standards` and `report.md` |
| "The path or fetched contents of the spec." | `spec.md`, its text: `FindSpec` → `Reviews` → parameter `spec` → `ReviewSpec` |
| "(a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong." | `prompts/ReviewSpec.md`; `findings` `kind` `missing`, `notAsked`, `wrong` |
| "Quote the spec line for each finding." | `prompts/ReviewSpec.md`; checked: `specLine` is in the spec and in `report.md`. Behaviour nobody asked for quotes the line it goes beyond |
| "Under 400 words." (both briefs) | both prompts; a soft rule, so no check |
| "Do **not** merge or rerank findings"; "Don't pick a single winner across axes" | `Compose` is a `write`, no agent: two sections in a fixed order, a worst issue per axis, none overall |
| "total findings per axis, and the worst issue _within each axis_" | counted by `Publish` from `findings`; `worst` is named by the axis's own sub-agent, so nobody weighs one axis against the other |
| "## Why two axes" (whole section) | context: the reason for two children and an unranked report; no work of its own |
| "Use when the user wants to review a branch, a PR, work-in-progress changes" | out of scope: when to start the skill. Uncommitted work is not in `git diff <fixed-point>...HEAD` (see `RESULT.md`) |

## Two sentences, one case

| source | order chosen |
| --- | --- |
| "the **Spec** sub-agent will skip and report "no spec available"" and "If the spec is missing, skip the Spec sub-agent and note this in the final report." | the second, the more specific: no `spec` child is started, and `Compose` writes "no spec available" under `## Spec` and in the summary line |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker doc given | `Tracker` `unconfigured` → end `unconfigured`, `notice` naming `/setup-matt-pocock-skills` |
| no fixed point given | `PointGiven` `missing` → `AskFixedPoint` |
| a blank fixed point | `AskFixedPoint` `reask` (loop, unbounded: the user may decline) |
| the user declines to name one | `AskFixedPoint` `noFixedPoint` → end `noFixedPoint` (the source's failure for a fixed point that is no use), `notice` naming the cause |
| "A bad ref" | `Pin` `noFixedPoint` → end `noFixedPoint`, `notice` holding git's message |
| "or empty diff" | `Pin` `emptyDiff` → end `emptyDiff` |
| no spec in the three places | `FindSpec` `notFound` → `AskSpec` |
| the user says where it is | `AskSpec` `placed` → `FindSpec`; nothing there: `notFound` → `AskSpec` again, showing the place tried (loop through a person, unbounded) |
| "there is a spec" without its place | `AskSpec` `reask` |
| "If they say there isn't one" | `AskSpec` `noSpec` → `FindStandards`, `specSource` empty; a declined form goes the same way |
| the repository documents no standard | `standards` is empty; `ReviewStandards` works from the baseline ("applies even when a repo documents nothing") |
| an agent's output fails its check | `revise` back to the same state, `checkFailed` on the third (loop, bounded): `Pin`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` |
| a child ends without its report | `Reviews` `checkFailed` → end `checkFailed` |
| an agent or a child crashes | `failed`, `childFailed` ends |
| no findings on an axis | the report says so, the summary line gives "0 findings" and no worst issue |
| success | `reported` |

## Outside resources

| resource | how |
| --- | --- |
| the git repository | parameter `repo`, only read; fake: `fixtures/setup.sh` builds `repo/` |
| the issue tracker | its doc is the parameter `tracker`; `FindSpec` follows the workflow it describes, only reading; fake: `fixtures/tracker/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `AskFixedPoint`, `AskSpec` | `named`, `noFixedPoint` (`AskFixedPoint`), `placed`, `noSpec` |
| reviewer | `Pin`, `FindSpec`, `FindStandards` | `pinned`, `noFixedPoint` (`Pin`), `emptyDiff`, `found`, `notFound`, `listed` |
| standards sub-agent | `ReviewStandards` | `written` (`ReviewStandards`) |
| spec sub-agent | `ReviewSpec` | `written` (`ReviewSpec`) |
| (check) | `Pin`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec`, `Reviews` | `revise`, `checkFailed` |
| (decision) | `Tracker`, `PointGiven`, `Axis` | `configured`, `unconfigured`, `given`, `missing`, `standards`, `spec` |
| (join) | `Reviews` | `reviewed` (`Reviews`) |
| (handler) | `Compose`, `Publish` | `reported`, `reviewed` (`Publish`) |

The reviewer is the skill's own agent. `SpecSource` groups `FindSpec` and `AskSpec`, which alone share `searched` and `specPlace`.

## Goals

- `CodeReview`'s outcome, "report.md holds the Standards report under ## Standards" (`reported`): `diffCommand` and `commits` from `Pin`, `standards` from `FindStandards`, the report from `Reviews` (`AxisReview`: `ReviewStandards`, `Publish`), the file from `Compose`.
- "the Spec report under ## Spec ("no spec available" when there is no spec)" (`reported`): the spec from `SpecSource` (`FindSpec`, `AskSpec`), the report from `Reviews` (`ReviewSpec`, `Publish`), the section from `Compose`.
- "a last line with each axis's number of findings and its worst issue" (`reported`): `Publish` per axis, `Compose` the line.
- "when no review could start, notice says why": `unconfigured` (`Tracker`), `noFixedPoint` (`AskFixedPoint`, `Pin`), `emptyDiff` (`Pin`).
- No report and no notice, the run's own failures: `checkFailed` (an agent's output failed its check three times), `failed` (an agent could not work), `childFailed` (an axis's agent could not work).
- `SpecSource`'s outcome "spec.md holds its text and specSource says where it was found": `FindSpec` (`found`); "otherwise specSource is empty": `AskSpec` (`noSpec`).
- `AxisReview`'s outcome "reports/<axis>.md … summaries/<axis>.txt" (`reviewed`): `ReviewStandards` or `ReviewSpec` for the content, `Publish` for the files; its other ends are `checkFailed` and `failed`.
- Actions the source assigns: "ask the user where the spec is": `AskSpec`, the user; "tell the user to run `/setup-matt-pocock-skills`": `Tracker`'s `notice`.
