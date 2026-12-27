# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1647 lines) into 59 files (8024 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 14 pairs, 6 covering routes; CodeReview 37 pairs, 15 covering routes; 9 ms)
cases: ok (16 table leaves, 14368 cases, 24 from cases.json; 1397 ms)
  unreached CodeReview/NameFailure: rule 1 (reviewFailed) never holds in 70 cases
  paths-needed: 17 crossings, 16 covered, 1 no path checks; keep 2 of 29 paths: ask-spec-spec-located-asked-again, real-reviewed
  NEEDED      CodeReview: parameter wordLimit of AxisReview (Review → AxisReview/ReviewStandards, AxisReview/ReviewSpec): no path checks it where it is used
  branches: 8 decision branches, 8 taken by a path
PASS       ask-point-point-named-asked-again (reviewed)
PASS       ask-point-point-named (reviewed)
PASS       ask-point-point-refused (noFixedPoint)
PASS       ask-spec-no-spec-2 (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-located-asked-again (reviewed)
PASS       ask-spec-spec-located (reviewed)
PASS       axis-review-review-spec-repository-down-elsewhere (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       find-spec-check-failed (reviewFailed)
PASS       find-spec-failed (reviewFailed)
PASS       find-spec-review-failed (reviewFailed)
PASS       find-spec-tracker-down (reviewed)
PASS       find-standards-check-failed (reviewFailed)
PASS       find-standards-failed (reviewFailed)
PASS       find-standards-nothing-documented (reviewed)
PASS       find-standards-review-failed (reviewFailed)
PASS       no-fixed-point (noFixedPoint)
PASS       nothing-to-review (nothingToReview)
PASS       pin-check-failed (reviewFailed)
PASS       pin-failed (reviewFailed)
PASS       pin-revised (reviewed)
PASS       review-failed (reviewFailed)
PASS       review-report-missing-none-review-failed (reviewFailed)
PASS       review-report-missing (reviewed)
PASS       reviewed (reviewed)
PASS       setup-needed (setupNeeded)
  unproved  AxisReview: 4 of 14 pair(s) no path's trace takes, each on a covering route: ReviewStandards:failed, ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 1 of 37 pair(s) no path's trace takes, each on a covering route: Review:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/TrackerGiven: trackerMissing → the end setupNeeded: sent as setupNeeded
EVENT   CodeReview/AskPoint: pointRefused → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Pin: badRef → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Pin: emptyDiff → the end nothingToReview: sent as nothingToReview
EVENT   CodeReview/Pin: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindSpec: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindStandards: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/NameFailure: pinFailed → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/NameFailure: specSearchFailed → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/NameFailure: standardsSearchFailed → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/AnyReport: someReport → the end reviewed: sent as reviewed
EVENT   CodeReview/AnyReport: noReport → the end reviewFailed: sent as reviewFailed
EVENT   AxisReview/Publish: published → the end reported: sent as reported
EVENT   AxisReview/NoReport: failureNoted → the end notReported: sent as notReported
```

## Findings

- owner `end-merges:CodeReview.ends.reviewFailed`: 5 different results all end CodeReview as reviewFailed ("The review could not be made; notice says which step failed and why."): repositoryDown (FindStandards), pinFailed (NameFailure), specSearchFailed (NameFailure), standardsSearchFailed (NameFailure), noReport (AnyReport). Does whoever started it do something else after some of them, so that they need ends of their own?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `nothing-to-review` | `nothingToReview` | the shortest route to the end `nothingToReview` |
| `review-failed` | `reviewFailed` | the shortest route to the end `reviewFailed` |
| `ask-point-point-named` | `reviewed` | `AskPoint` sends `pointNamed` back to `Pin` once |
| `ask-spec-spec-located` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `find-standards-check-failed` | `reviewFailed` | `FindStandards` sends `checkFailed` back to `NameFailure` once |
| `find-standards-failed` | `reviewFailed` | `FindStandards` sends `failed` back to `NameFailure` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards` |
| `ask-point-point-refused` | `noFixedPoint` | `AskPoint` sends `noFixedPoint` (`pointRefused`), declined |
| `pin-check-failed` | `reviewFailed` | `Pin` sends `checkFailed` |
| `pin-failed` | `reviewFailed` | `Pin` sends `failed` |
| `find-spec-tracker-down` | `reviewed` | `FindSpec` sends `trackerDown` |
| `find-spec-review-failed` | `reviewFailed` | `FindSpec` sends `reviewFailed` |
| `find-spec-check-failed` | `reviewFailed` | `FindSpec` sends `checkFailed` |
| `find-spec-failed` | `reviewFailed` | `FindSpec` sends `failed` |
| `ask-spec-no-spec-2` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `find-standards-nothing-documented` | `reviewed` | `FindStandards` sends `nothingDocumented` |
| `find-standards-review-failed` | `reviewFailed` | `FindStandards` sends `reviewFailed` |
| `review-report-missing` | `reviewed` | `Review` sends `reportMissing` |
| `axis-review-review-spec-repository-down-elsewhere` | `reviewed` | one AxisReview: `ReviewSpec` sends `repositoryDown`, on the route of `review-report-missing` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `review-report-missing-none-review-failed` | `reviewFailed` | `Review` sends `reportMissing`, with no child reaching the join; there `AnyReport` sends `reviewFailed` |
| `ask-point-point-named-asked-again` | `reviewed` | `AskPoint` sends `pointNamed` back to `Pin` once; asked again first (a needed answer left blank, a cancel declined): `AskPoint` (speculative) |
| `ask-spec-spec-located-asked-again` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskSpec` (speculative) |

Notes:
- no writer of reportedAxes before it is read
- no writer of changedFiles before it is read
- no writer of axes before it is read
- no writer of axisFailures before it is read
- path any-report-no-report dropped: not realizable by the generated data (AnyReport sends reviewed, not reviewFailed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop once the user is told to run the setup, or go on without the tracker? | Stop and tell the user to run /setup-matt-pocock-skills. The text does not say 'stop' outright, so this is a choice: the tracker is treated as a precondition ('The issue tracker should have been provided to you'), and going on without it could silently miss the originating spec. | assume | CodeReview/TrackerGiven: trackerMissing sets notice and ends setupNeeded |
| `agent-failure:CodeReview.steps[Pin,FindSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindSpec (after acting on repository, issue tracker); FindStandards (after acting on repository) | Yes, end the run as failed for all three, telling the user which step failed and why. These steps only read the repository and tracker, so there is no report or partial work worth keeping. A tracker that cannot supply an issue is not such a failure (see trackerDown), and neither is finding no spec or no documented standards: with no standards documents, the smell baseline still applies. | assume | CodeReview/Pin, FindSpec, FindStandards: failed and checkFailed go to NameFailure, which sets notice, and end reviewFailed; trackerDown, specNotFound and nothingDocumented go on |
| `trackerDown` | When the tracker does not give the issue a commit refers to and no other place holds a spec, what happens? | Ask the user where the spec is. The text's lookup order ends with 'If nothing is found, ask the user where the spec is'; tell them the referenced issue could not be fetched. If they say there is none, skip the Spec axis and report 'no spec available'. | fact | CodeReview/FindSpec: trackerDown goes to AskSpec, whose message shows specSearch; noSpec leaves spec out of axes, and Aggregate writes that no spec is available |
| `agent-failure:AxisReview.steps[ReviewStandards,ReviewSpec].next.failed` | when an agent step of AxisReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ReviewStandards (after acting on repository); ReviewSpec (after acting on repository) | For each, keep the other axis's report: deliver it, and state under the failed axis's heading that it has no report and why. Do not present the failed axis as having zero findings. The run fails only if no axis that was run produces a report. The two axes are deliberately separate and independent. | assume | AxisReview/NoReport and its end notReported; CodeReview/AnyReport ends reviewFailed only when no axis has a report; Aggregate writes no report and why |
| `specLocationWrong` | When no spec is found where the user said it is, is the user asked again? | Ask again, saying what was tried. The user can answer that there is no spec, in which case the Spec axis is skipped and reported as 'no spec available'. | assume | CodeReview/FindSpec: specNotFound goes to AskSpec, whose message shows specSearch and which offers none |
| `system-failure:roles.repository` | what does the process do when repository refuses or is down? 2 steps reach it with one outcome and no failure route: AxisReview/ReviewStandards, AxisReview/ReviewSpec | Practice, not text: a review cannot be done without reading the diff, so report the repository error to the user and do not invent findings. If only one reviewer is affected, the other axis's report still goes out, with a note that this axis has no report and why. If no reviewer can read the repository, the run ends failed. | fact | roles.repository.failure: repositoryDown on every step reaching it, to reviewFailed in CodeReview and to NoReport in AxisReview; CodeReview/AnyReport |
| `reviewerFails` | When one sub-agent fails or returns no valid report, does the other axis's report still go out? | Yes, with a note that the other axis has no report. The two axes are deliberately separate, so one failing does not invalidate the other's findings. | assume | CodeReview/Review: reportMissing goes to Aggregate, which writes under the axis's heading that it has no report and why |
| `end-merges:CodeReview.ends.reviewFailed` | 5 different results all end CodeReview as reviewFailed ("The review could not be made; notice says which step failed and why."): repositoryDown (FindStandards), pinFailed (NameFailure), specSearchFailed (NameFailure), standardsSearchFailed (NameFailure), noReport (AnyReport). Does whoever started it do something else after some of them, so that they need ends of their own? | No. Keep one reviewFailed end for all five results, with the notice saying which step failed and why. The text does not ask whoever started the review to follow a different path for any of them. Its purpose is to hand a review to the user who asked for it, and when that cannot be done the user reads the reason, fixes it and runs the review again. | assume | CodeReview.ends.reviewFailed, whose output notice is set on every route into it: by the repositoryDown outcomes, NameFailure and AnyReport |

## Outside systems and their fakes

- repository: The git repository holding the changes under review. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repository`.
- issue tracker: The tracker holding the issues the commits refer to. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A user who turns down the question for the fixed point ends the review at noFixedPoint: The source does not say; without a fixed point there is nothing to compare with. (source: "If they didn't specify one, ask for it")
- A user who turns down the question for the spec counts as naming none, and the review goes on with the Standards axis: The source goes on without a spec when there isn't one. (source: "If they say there isn't one")
- Without a spec no Spec sub-agent starts, and the report itself says no spec is available: Step 2 has the sub-agent skip and report it, step 4 skips the sub-agent and notes it in the final report: the reader sees the same. (source: "If the spec is missing, skip the Spec sub-agent and note this in the final report")
- Each finding has its own `### ` line, and each reviewer returns its count and worst issue: The summary needs the total and the worst issue per axis without ranking across the axes; the counts can then be checked against the report. (source: "total findings per axis")
- The reports are presented verbatim, by code: The source allows verbatim or lightly cleaned; code cannot merge or rerank findings. (source: "Do **not** merge or rerank findings")

## Out of scope

- Starting every sub-agent with a fresh context window: The engine runs each child's agent in a session of its own, with only the inputs its step names. (source: "Start every sub-agent with a fresh context window")
- The section on why there are two axes: It explains the design and asks for no work; the separation it argues for is kept by the two children and the unmerged report. (source: "Reporting them separately stops one axis from masking the other")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | review lead | small | medium | `pinned`, `badRef`, `emptyDiff`, `repositoryDown` |
| `CodeReview/FindSpec` | review lead | small | medium | `specFound`, `specNotFound`, `trackerDown`, `repositoryDown` |
| `CodeReview/FindStandards` | review lead | small | medium | `standardsListed`, `nothingDocumented`, `repositoryDown` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `standardsReviewed`, `repositoryDown` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `specReviewed`, `repositoryDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1647 lines of JSON; 2 process(es), 16 leaves (5 agent), 20 states with composites;
- library: 59 generated files, 8024 lines; 28 generated paths.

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
  CodeReview->>CodeReview_agent: Pin (fixedPoint, repository)
  CodeReview_agent-->>CodeReview: Pin_rounds, changedFiles, commits, diffCommand, notice
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: AskPoint —pointNamed→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, fixedPoint, repository, sentFindSpec, specLocation, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, axes, notice, sentFindSpec, specSearch, specSource
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  Note over CodeReview: again: FindSpec —trackerDown→ AskSpec
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  CodeReview->>CodeReview_agent: FindStandards (repository)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, foundDocs, namedDocs, notice, standardsSearch, standardsSources
  loop each item of vars.axes
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repository, diffCommand, commits, standardsSources, smellBaseline, spec, wordLimit)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repository, sentReviewStandards, smellBaseline, standardsSources, wordLimit)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, failure, findings, sentReviewStandards, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repository, sentReviewSpec, spec, wordLimit)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, failure, findings, sentReviewSpec, worst
      AxisReview->>Shared: Publish writes axes/*.md
      AxisReview->>Shared: Publish writes axes/*-summary.md
      AxisReview->>Shared: NoReport writes axes/*-failure.md
      Note over AxisReview: again: ReviewStandards —checkFailed→ NoReport
      Note over AxisReview: again: ReviewStandards —failed→ NoReport
      Note over AxisReview: again: ReviewSpec —specReviewed→ Publish
      Note over AxisReview: again: ReviewSpec —repositoryDown→ NoReport
      Note over AxisReview: again: ReviewSpec —checkFailed→ NoReport
      Note over AxisReview: again: ReviewSpec —failed→ NoReport
    AxisReview-->>-CodeReview: reported | notReported (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads axes/spec-failure.md
  Shared-->>CodeReview: Aggregate reads axes/spec-summary.md
  Shared-->>CodeReview: Aggregate reads axes/spec.md
  Shared-->>CodeReview: Aggregate reads axes/standards-failure.md
  Shared-->>CodeReview: Aggregate reads axes/standards-summary.md
  Shared-->>CodeReview: Aggregate reads axes/standards.md
  Note over CodeReview: again: FixedPoint —failed→ NameFailure
  Note over CodeReview: again: SpecSource —checkFailed→ NameFailure
  Note over CodeReview: again: SpecSource —failed→ NameFailure
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: FindStandards —nothingDocumented→ Review
  Note over CodeReview: again: FindStandards —checkFailed→ NameFailure
  Note over CodeReview: again: FindStandards —failed→ NameFailure
  Note over CodeReview: again: Review —reportMissing→ Aggregate
  Note over CodeReview: again: Review —childFailed→ Aggregate
```

