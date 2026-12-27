# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1688 lines) into 61 files (8468 lines). 30 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/CodeReview/process.fsm.json: FindSpec.trackerDown "The coordinator got no answer from the issue tracker and found no spec elsewhere." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (AxisReview 14 pairs, 6 covering routes; CodeReview 42 pairs, 16 covering routes; 9 ms)
cases: ok (18 table leaves, 13205 cases, 23 from cases.json; 1257 ms)
  warning   NO CASE AxisReview/ReviewStandards: standardsReviewed: no case makes its rule hold (when outputs.event == "standardsReviewed" && "review.md" in files && files["review.md"] != "" && ((("review.md" in files) ? f); it reads files["review.md"], params.wordLimit together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (CodeReview/TrackerProvided: the simulated data takes trackerMissing, not trackerProvided (the route's earlier inputs decide it))
  warning   NO CASE AxisReview/ReviewSpec: specReviewed: no case makes its rule hold (when outputs.event == "specReviewed" && "review.md" in files && files["review.md"] != "" && ((("review.md" in files) ? files[); it reads files["review.md"], params.wordLimit together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (CodeReview/TrackerProvided: the simulated data takes trackerMissing, not trackerProvided (the route's earlier inputs decide it))
  unreached AxisReview/ReviewStandards: rule 1 (standardsReviewed) never holds in 501 cases
  unreached AxisReview/ReviewSpec: rule 1 (specReviewed) never holds in 501 cases
  paths-needed: 21 crossings, 20 covered, 1 no path checks; keep 2 of 31 paths: ask-spec-located-asked-again, real-reported
  NEEDED      CodeReview: parameter wordLimit of AxisReview (Reviews → AxisReview/ReviewStandards, AxisReview/ReviewSpec): no path checks it where it is used
  branches: 8 decision branches, 8 taken by a path
PASS       ask-fixed-point-answered-asked-again (reported)
PASS       ask-fixed-point-answered (reported)
PASS       ask-fixed-point-fixed-point-unresolved (fixedPointUnresolved)
PASS       ask-spec-located-asked-again (reported)
PASS       ask-spec-located (reported)
PASS       ask-spec-no-spec-2 (reported)
PASS       ask-spec-no-spec (reported)
PASS       axis-review-review-spec-repository-down-elsewhere (reported)
PASS       axis-review-review-spec-revise (reported)
PASS       axis-review-review-standards-revise (reported)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       find-spec-check-failed (reviewFailed)
PASS       find-spec-failed (reviewFailed)
PASS       find-spec-review-failed (reviewFailed)
PASS       find-spec-tracker-down (reported)
PASS       find-standards-check-failed (reviewFailed)
PASS       find-standards-failed (reviewFailed)
PASS       find-standards-none-documented (reported)
PASS       find-standards-review-failed (reviewFailed)
PASS       fixed-point-unresolved (fixedPointUnresolved)
PASS       nothing-to-review (nothingToReview)
PASS       pin-check-failed (reviewFailed)
PASS       pin-failed (reviewFailed)
PASS       pin-revised (reported)
PASS       reported (reported)
PASS       review-failed (reviewFailed)
PASS       reviews-review-missing-none-review-failed (reviewFailed)
PASS       reviews-review-missing (reported)
PASS       tracker-missing (trackerMissing)
  unproved  AxisReview: 4 of 14 pair(s) no path's trace takes, each on a covering route: ReviewStandards:failed, ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 1 of 42 pair(s) no path's trace takes, each on a covering route: Reviews:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/AskFixedPoint: notNamed → the end fixedPointUnresolved: sent as fixedPointUnresolved
EVENT   CodeReview/Pin: badRef → the end fixedPointUnresolved: sent as fixedPointUnresolved
EVENT   CodeReview/Pin: emptyDiff → the end nothingToReview: sent as nothingToReview
EVENT   CodeReview/Pin: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindSpec: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindStandards: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/AnyReport: noneReported → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/TellFailure: failureTold → the end reviewFailed: sent as reviewFailed
```

## Findings

- owner `agent-failure:CodeReview.steps[Summarise].next.failed`: when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Summarise

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reported` | `reported` | the shortest route to the end `reported` |
| `tracker-missing` | `trackerMissing` | the shortest route to the end `trackerMissing` |
| `fixed-point-unresolved` | `fixedPointUnresolved` | the shortest route to the end `fixedPointUnresolved` |
| `nothing-to-review` | `nothingToReview` | the shortest route to the end `nothingToReview` |
| `review-failed` | `reviewFailed` | the shortest route to the end `reviewFailed` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-fixed-point-answered` | `reported` | `AskFixedPoint` sends `answered` back to `Pin` once |
| `ask-spec-located` | `reported` | `AskSpec` sends `located` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reported` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `find-standards-check-failed` | `reviewFailed` | `FindStandards` sends `checkFailed` back to `TellFailure` once |
| `find-standards-failed` | `reviewFailed` | `FindStandards` sends `failed` back to `TellFailure` once |
| `pin-revised` | `reported` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards`, `Summarise` |
| `ask-fixed-point-fixed-point-unresolved` | `fixedPointUnresolved` | `AskFixedPoint` sends `fixedPointUnresolved`, declined |
| `pin-check-failed` | `reviewFailed` | `Pin` sends `checkFailed` |
| `pin-failed` | `reviewFailed` | `Pin` sends `failed` |
| `find-spec-tracker-down` | `reported` | `FindSpec` sends `trackerDown` |
| `find-spec-review-failed` | `reviewFailed` | `FindSpec` sends `reviewFailed` |
| `find-spec-check-failed` | `reviewFailed` | `FindSpec` sends `checkFailed` |
| `find-spec-failed` | `reviewFailed` | `FindSpec` sends `failed` |
| `ask-spec-no-spec-2` | `reported` | `AskSpec` sends `noSpec`, declined |
| `find-standards-none-documented` | `reported` | `FindStandards` sends `noneDocumented` |
| `find-standards-review-failed` | `reviewFailed` | `FindStandards` sends `reviewFailed` |
| `reviews-review-missing` | `reported` | `Reviews` sends `reviewMissing` |
| `axis-review-review-spec-repository-down-elsewhere` | `reported` | one AxisReview: `ReviewSpec` sends `repositoryDown`, on the route of `reviews-review-missing` |
| `axis-review-review-standards-revise` | `reported` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reported` |
| `axis-review-review-spec-revise` | `reported` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reported` |
| `reviews-review-missing-none-review-failed` | `reviewFailed` | `Reviews` sends `reviewMissing`, with no child reaching the join; there `AnyReport` sends `reviewFailed` |
| `ask-fixed-point-answered-asked-again` | `reported` | `AskFixedPoint` sends `answered` back to `Pin` once; asked again first (a needed answer left blank, a cancel declined): `AskFixedPoint` (speculative) |
| `ask-spec-located-asked-again` | `reported` | `AskSpec` sends `located` back to `FindSpec` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskSpec` (speculative) |

Notes:
- no writer of reportedAxes before it is read
- path reviews-child-failed dropped: not realizable by the generated data (Reviews: AxisReview has no agent on its way to fail)
- path any-report-review-failed dropped: not realizable by the generated data (AnyReport sends someReported, not reviewFailed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `tracker-missing` | When no issue tracker was provided, does the review stop once the user is told to run the setup? | Stop: the user runs the setup and asks again. The text treats the tracker as a prerequisite, and going on without it risks missing the originating spec that the Spec axis exists to check against. | assume | CodeReview.TrackerProvided: trackerMissing ends the run, stopNote naming the setup. |
| `agent-failure:CodeReview.steps[Pin,FindSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindSpec (after acting on repository, tracker); FindStandards (after acting on repository) | End the run failed for all three, saying which step failed and why. This is practice, not text: these steps only read and no review report exists yet, so there is nothing to keep. Going on after a failed FindSpec or FindStandards would silently weaken the review. This covers the step itself failing; finding no spec or no standards files is a normal result, not a failure. | fact | Pin, FindSpec and FindStandards: repositoryDown → reviewFailed, stopNote naming the step and why; failed and checkFailed → TellFailure, which names the step, then reviewFailed. |
| `spec-unanswered` | When the user does not answer where the spec is, does the review go on without one? | Go on with Standards alone and report "no spec available", as the text does when the spec is missing, because the Standards review is still useful without one. | assume | CodeReview.AskSpec: the declined answer sends noSpec, with axes standards alone; Collect writes "no spec available". |
| `agent-failure:AxisReview.steps[ReviewStandards,ReviewSpec].next.failed` | when an agent step of AxisReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ReviewStandards (after acting on repository); ReviewSpec (after acting on repository) | For each, keep the other axis's report and say plainly that the failed axis produced none (not that it found nothing). The run fails only if no axis that was started returns a report. The axes are deliberately separate, so one failing does not invalidate the other. | assume | AxisReview: failed and checkFailed → PublishFailure → notReviewed; CodeReview.Collect says the axis has no report, and AnyReport ends reviewFailed when no axis has one. |
| `tracker-down` | When the tracker cannot be reached and no other place gives a spec, what happens? | Ask the user where the spec is, and tell them the tracker could not be reached. The text says "If nothing is found, ask the user where the spec is". | fact | CodeReview.FindSpec: trackerDown → AskSpec, whose message opens with trackerNote. |
| `system-failure:roles.repository` | what does the process do when repository refuses or is down? 2 steps reach it with one outcome and no failure route: AxisReview/ReviewStandards, AxisReview/ReviewSpec | This is practice, not text: without the repository an axis cannot be reviewed, so treat it as that axis failing and report the reason. Keep the other axis's report if it has one; if neither axis can be reviewed, end the run failed. Do not report a clean result for a review that did not happen. | fact | roles.repository.failure (repositoryDown): in AxisReview → PublishFailure with failureNote; CodeReview.AnyReport ends reviewFailed when neither axis was reviewed. |
| `review-fails` | When one sub-agent fails to give a report, what happens to the other axis's report? | Report the other axis and note the missing one, because the two axes are deliberately separate and a finished report remains valid on its own. | assume | CodeReview.Reviews: reviewMissing and childFailed → Aggregate; Collect and Report note the missing report. |

## Outside systems and their fakes

- repository: The git repository under review. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- tracker: The issue tracker holding the originating issues. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- The Spec sub-agent itself does not run to report "no spec available": the final report says it: The source says both that the sub-agent skips and reports it, and that the sub-agent is skipped and the final report notes it; the later, fuller sentence is kept. (source: "the **Spec** sub-agent will skip and report "no spec available"")
- The reports are kept word for word, never lightly cleaned: Code copies them, which the source allows and which cannot merge or rerank a finding. (source: "verbatim or lightly cleaned")

## Assumptions and ambiguities

- A user who names no fixed point when asked ends the run as one whose fixed point does not resolve: There is no commit to compare with either way. (source: "If they didn't specify one, ask for it")
- A place the user names that gives no spec makes the run ask again: Nothing was found there, and the source asks the user when nothing is found. (source: "If nothing is found, ask the user where the spec is")

## Out of scope

- When to use the skill: It says when a caller starts the process, not what the process does. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to "review since X".")
- Fresh context windows and foreground calls: The engine's own runtime: every agent step starts with a fresh context, and the join waits for both reviews. (source: "Start every sub-agent with a fresh context window.")
- Why two axes: The rationale for keeping the axes apart; the separate children and headings carry it. (source: "Reporting them separately stops one axis from masking the other.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | coordinator | small | low | `pinned`, `badRef`, `emptyDiff`, `repositoryDown` |
| `CodeReview/FindSpec` | coordinator | normal | medium | `specFound`, `specNotFound`, `trackerDown`, `repositoryDown` |
| `CodeReview/FindStandards` | coordinator | small | low | `standardsListed`, `noneDocumented`, `repositoryDown` |
| `CodeReview/Summarise` | coordinator | small | low | `summarised` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `standardsReviewed`, `repositoryDown` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `specReviewed`, `repositoryDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1688 lines of JSON; 2 process(es), 18 leaves (6 agent), 23 states with composites;
- library: 61 generated files, 8468 lines; 30 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  Note over CodeReview: FixedPoint
  CodeReview->>CodeReview_agent: Pin (fixedRef, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, baseCommit, commits, diffCommand, diffStat, stopNote
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: again: AskFixedPoint —answered→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, repo, specPath, specWhere, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, axes, specSearch, specSource, stopNote, trackerNote
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  Note over CodeReview: again: FindSpec —trackerDown→ AskSpec
  Note over CodeReview: again: AskSpec —located→ FindSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, conventionFiles, standardsFiles, stopNote
  loop each item of vars.axes
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, smellBaseline, spec, wordLimit)
      AxisReview->>AxisReview_agent: ReviewStandards (review.md, commits, diffCommand, repo, smellBaseline, standardsFiles, wordLimit)
      AxisReview_agent-->>AxisReview: review.md, ReviewStandards_rounds, failureNote
      AxisReview->>AxisReview_agent: ReviewSpec (review.md, commits, diffCommand, repo, spec, wordLimit)
      AxisReview_agent-->>AxisReview: review.md, ReviewSpec_rounds, failureNote
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: PublishFailure writes reviews/*.failed.md
      Note over AxisReview: again: ReviewStandards —checkFailed→ PublishFailure
      Note over AxisReview: again: ReviewStandards —failed→ PublishFailure
      Note over AxisReview: again: ReviewSpec —specReviewed→ Publish
      Note over AxisReview: again: ReviewSpec —repositoryDown→ PublishFailure
      Note over AxisReview: again: ReviewSpec —checkFailed→ PublishFailure
      Note over AxisReview: again: ReviewSpec —failed→ PublishFailure
    AxisReview-->>-CodeReview: reported | notReviewed (Reviews joins)
  end
  Note over CodeReview: Aggregate
  Shared-->>CodeReview: Collect reads reviews/spec.failed.md
  Shared-->>CodeReview: Collect reads reviews/spec.md
  Shared-->>CodeReview: Collect reads reviews/standards.failed.md
  Shared-->>CodeReview: Collect reads reviews/standards.md
  CodeReview->>CodeReview_agent: Summarise (spec-report.md, standards-report.md)
  CodeReview_agent-->>CodeReview: Summarise_rounds, specTotal, specWorst, standardsTotal, standardsWorst
  Note over CodeReview: again: FixedPoint —failed→ TellFailure
  Note over CodeReview: again: SpecSource —checkFailed→ TellFailure
  Note over CodeReview: again: SpecSource —failed→ TellFailure
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: FindStandards —noneDocumented→ Reviews
  Note over CodeReview: again: FindStandards —checkFailed→ TellFailure
  Note over CodeReview: again: FindStandards —failed→ TellFailure
  Note over CodeReview: again: Reviews —reviewMissing→ Aggregate
  Note over CodeReview: again: Reviews —childFailed→ Aggregate
```

