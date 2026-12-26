# MAPPING: code review along two axes

Source: `source.md`, an agent skill. Two processes: `CodeReview` (the skill, "this skill aggregates their findings") and its child `AxisReview`, one per axis, started together by `CodeReview/ReviewBothAxes`. Owner's answers: q1 to q4 of the analysis.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/CheckTracker` | a decision on the parameter `tracker` |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)" | `CodeReview/CheckFixedPoint` | a decision on the parameter `fixedPoint` |
| "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | a person's step |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`"; "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`"; "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `CodeReview/PinFixedPoint` | agent work running git commands, checked; its table composes `diffCommand` |
| "Look for the originating spec, in this order" (issue references, the user's path, a matching file) | `CodeReview/FindSpec` | agent work; the table checks the order through `tried` |
| "If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | a person's step |
| "Search the repo for every file that documents how code should be written." | `CodeReview/FindStandards` | agent work, checked |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/ReviewBothAxes`, child `AxisReview` | a parallel group: one child per axis, a join |
| (engine) "Both axes run as **parallel sub-agents**": one child process serves both axes | `AxisReview/ChooseAxis` | a decision on the parameter `axis` |
| "**Standards sub-agent prompt** should include" | `AxisReview/ReviewStandards` | agent work, checked |
| "**Spec sub-agent prompt** should include" | `AxisReview/ReviewSpec` | agent work, checked |
| (engine) "aggregate the reports they return": the report goes back to the parent | `AxisReview/PublishReport` | code (a shared write) |
| (engine) q4: a failed reviewer does not stop the other axis | `AxisReview/NoReport` | a pass-through leaf |
| "the worst issue _within each axis_ (if any)" | `CodeReview/NameWorstIssues` | agent work, checked |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned."; "End with a one-line summary: total findings per axis" | `CodeReview/Aggregate` | code (a composed file) |

## Rules, and what carries them

| source | carried by |
| --- | --- |
| "Start every sub-agent with a fresh context window." | each axis is a child with its own agent call; the Standards child is not given the spec, nor the Spec child the standards; neither is given the other's report |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `PinFixedPoint` comes before every other agent; its ends `badRef` and `emptyDiff` |
| "three-dot, so the comparison is against the merge-base" | `PinFixedPoint`'s prompt, and the `set` of `diffCommand` |
| "in this order" (the spec's sources) | `FindSpec`'s prompt; its rule: `tried` starts with the commits, has the user's path before a file, and stops at the first source found |
| "fetched via the workflow in the tracker doc" | `FindSpec`'s prompt, input `tracker` |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards`: `mandatory` lists those that exist, the rule wants each in `standardsFiles` |
| "it applies even when a repo documents nothing" (the smell baseline) | `ReviewStandards`'s prompt; an empty `standardsFiles` passes the check |
| the **smell baseline**: the 12 smells, what each is and how to fix it, "pasted in full" | `ReviewStandards`'s prompt, word for word; the names in the chart's `constants.smells` |
| "**The repo overrides.**" | `ReviewStandards`'s prompt |
| "**Always a judgement call.**" | `ReviewStandards`'s prompt; its rule: a smell is tagged `[judgement call] possible <Smell>` |
| "skip anything tooling already enforces" | `ReviewStandards`'s prompt |
| "The full diff command and commit list." (both reviewers) | parameters `diffCommand`, `commits` |
| "The list of standards-source files you found in step 3" | parameter `standardsFiles` |
| "The path or fetched contents of the spec." | parameter `spec` |
| "(a) every place the diff violates a documented standard: cite the standard (file + the rule)"; "(b) any baseline smell you spot: name it and quote the hunk" | `ReviewStandards`'s prompt (the brief in the source's words) and rule (tags, `Standard: `, the smell's name) |
| "(a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding." | `ReviewSpec`'s prompt (the brief in the source's words) and rule (tags, `Spec: "`) |
| "Under 400 words." | both reviewers' prompts; a soft rule, not checked |
| "Do **not** merge or rerank findings" | `Aggregate` copies each report whole under its heading; no agent rewrites them |
| "Don't pick a single winner across axes" | `NameWorstIssues`'s prompt; its rule wants each worst issue in the words of its own report |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no issue tracker (q1) | `CheckTracker` to the end `trackerMissing`; `message` names `/setup-matt-pocock-skills` |
| the fixed point does not resolve, given at the start or in the form | end `badRef`; `message` names it |
| the diff is empty | end `emptyDiff`; `message` says that only committed changes count |
| the user says there isn't a spec ("If the spec is missing, skip the Spec sub-agent and note this in the final report.") | `AskSpec` `noSpec`; `ReviewBothAxes` starts no Spec child; `review.md` says "no spec available" |
| nothing readable where the user said the spec is (q2) | `FindSpec` `nothingFound` back to `AskSpec`, whose message says what was not found (loop, unbounded: the user ends it) |
| the user declines a form (q3) | end `cancelled`, from `AskFixedPoint` and from `AskSpec` |
| a spaces-only fixed point, or no place given for the spec | the form is asked again (`reask`, by the engine) |
| one reviewer fails (q4) | its child ends `unreported` (also when `PublishReport` fails); the join goes on `reviewed` with that axis `failed`; `review.md` says so under its heading and in the summary line |
| no reviewer reports (q4; also Standards failed with Spec skipped) | end `childFailed`, no report |
| an agent's output fails its check | `revise` back to the same state (loop, bounded: the third failure is `checkFailed`; in `AxisReview` it goes to `NoReport`) |
| an agent of `CodeReview` fails | end `failed` |
| success | end `reported` |

## Two sentences, one case

| sentences | reading |
| --- | --- |
| "the **Spec** sub-agent will skip and report "no spec available"" against "skip the Spec sub-agent and note this in the final report" | the second, more specific: the reviewer is not started and `Aggregate` writes "no spec available" under `## Spec` |
| "work-in-progress changes" against "`git diff <fixed-point>...HEAD`" | the exact command: committed changes only; `emptyDiff`'s message says so |

## Moved or left out

| source | where, and why |
| --- | --- |
| "Use when the user wants to review a branch, a PR, work-in-progress changes" | out of scope: tells the source's runtime when to start the skill |
| "in the foreground" | the source's runtime; its meaning, waiting for both reports, is the join |
| "run `/setup-matt-pocock-skills`" | out of scope: another skill the user runs after the end `trackerMissing` |
| "## Why two axes" | a rationale; its rule, "Reporting them separately stops one axis from masking the other.", is carried by `Aggregate` |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| the git repository, read only | `repo` | `fixtures/shop`, built by `fixtures/setup.sh`: a feature branch with an issue reference, a spec file and a commit with neither |
| the issue tracker, read only, through its document | `tracker` | `fixtures/tracker/TRACKER.md` and `issues/12.md` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskFixedPoint`, `AskSpec` | `supplied`, `specNamed`, `noSpec`, `cancelled` |
| coordinator (assumed; "this skill") | `CheckTracker`, `CheckFixedPoint`, `PinFixedPoint`, `FindSpec`, `FindStandards`, `NameWorstIssues`, `Aggregate` | `failed` (engine) |
| standards reviewer | `ReviewBothAxes`, `ReviewStandards` | `standardsReported` |
| spec reviewer | `ReviewBothAxes`, `ReviewSpec` | `specReported` |
| (check) | `PinFixedPoint`, `FindSpec`, `FindStandards`, `NameWorstIssues`, `ReviewStandards`, `ReviewSpec` | `pinned`, `badRef`, `emptyDiff`, `specFound`, `nothingFound`, `standardsListed`, `worstNamed`, `revise`, `checkFailed` |
| (decision) | `CheckTracker`, `CheckFixedPoint`, `ChooseAxis`, `NoReport` | `trackerProvided`, `trackerMissing`, `specified`, `notSpecified`, `standards`, `spec`, `unreported` |
| (join) | `ReviewBothAxes` | `reviewed`, `childFailed` |
| (handler) | `Aggregate`, `PublishReport` | `reported`, `published` |

## Goals

- `CodeReview`'s outcome "review.md holds the reports under ## Standards and ## Spec, unmerged and unranked" (`reported`): `ReviewBothAxes` and `AxisReview` (the reports), `Aggregate` (the file); the inputs they need: `PinFixedPoint`, `FindSpec` or `AskSpec`, `FindStandards`.
- "ends with a one-line summary per axis" (`reported`): `ReviewBothAxes` (the counts), `NameWorstIssues` (the worst issues), `Aggregate` (the line).
- "when it could not start, message tells the user why": `CheckTracker` (`trackerMissing`), `PinFixedPoint` (`badRef`, `emptyDiff`).
- "when the user cancelled, there is no report" (`cancelled`): `AskFixedPoint`, `AskSpec`.
- No report either when the run itself fails (`failed`, `checkFailed`, `childFailed`): `PinFixedPoint`, `FindSpec`, `FindStandards`, `NameWorstIssues`; `childFailed` from `ReviewBothAxes`.
- `AxisReview`'s outcome "reviews/<axis>.md holds the report" (`published`): `ReviewStandards` or `ReviewSpec`, as `ChooseAxis` reads, then `PublishReport`; "when the reviewer failed, there is none" (`unreported`): `NoReport`.
- Actions: "ask for it", "ask the user where the spec is": `AskFixedPoint`, `AskSpec` (user); "tell the user to run": `CheckTracker` (coordinator).

## Departures and assumptions (for RESULT.md)

- `PinFixedPoint` is agent work, not code: a table cannot run git. "Fail here" keeps its meaning: no spec search and no reviewer starts before it passes.
- The analysis has one state for the aggregation. Here `NameWorstIssues` judges and `Aggregate` composes, so the reports are copied by the engine and cannot be merged, reordered or shortened.
- Each finding is one tagged line (`- [hard] …`, `- [missing] …`): a shape added so that the findings can be counted and checked. "None." stands for an empty section.
- `git log --oneline` shows subjects only; `FindSpec` also reads the full messages, where `Closes #45` usually stands.
- An issue that cannot be fetched counts as nothing found, and the search goes on with the next source.
- Standards failed with Spec skipped: the run fails, since no axis was reviewed (our reading of q4).
- Not checked by any rule, only asked by the prompts: the 400 words, quotes matching the spec or the hunk, smells suppressed by a repository standard, findings a tool enforces, a mandatory file the agent did not see.
- The smoke paths run the ends `reported`, `badRef`, `trackerMissing` and `cancelled` (from both forms). No path runs `emptyDiff`, `noSpec`, a failed reviewer (q4), or the ends `failed`, `childFailed` and `checkFailed`: the routes and the rule cases prove them (`processes/cases.json` holds cases for `emptyDiff` and q4), and the text `Aggregate` writes for a skipped or a failed axis is untested. No stand-in row is keyed on a path name.
- The smoke paths give `tracker` as text; the fake document `fixtures/tracker/TRACKER.md` is for a run with a real agent.
