# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1939 lines) into 67 files (10127 lines). 34 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 16 pairs, 6 covering routes; CodeReview 50 pairs, 21 covering routes; 13 ms)
cases: ok (24 table leaves, 8052 cases, 28 from cases.json; 1377 ms)
  paths-needed: 15 crossings, 15 covered, 0 no path checks; keep 2 of 35 paths: read-spec-spec-unreadable, real-reviewed
  branches: 10 decision branches, 9 taken by a path
  BRANCH      CodeReview/AnyReport:reviewFailed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       ask-point-point-answered-asked-again (reviewed)
PASS       ask-point-point-answered (reviewed)
PASS       ask-point-point-refused (noFixedPoint)
PASS       ask-spec-no-spec (reviewed)
PASS       axis-review-review-spec-repository-down (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-spec-stopped-review-spec-stopped (reviewed)
PASS       axis-review-review-standards-repository-down (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       axis-review-review-standards-stopped-review-standards-stopped (reviewed)
PASS       empty-diff (emptyDiff)
PASS       find-spec-check-failed (reviewFailed)
PASS       find-spec-failed (reviewFailed)
PASS       find-spec-review-failed (reviewFailed)
PASS       find-spec-tracker-down (reviewed)
PASS       find-standards-check-failed (reviewFailed)
PASS       find-standards-failed (reviewFailed)
PASS       find-standards-nothing-documented (reviewed)
PASS       find-standards-review-failed (reviewFailed)
PASS       no-fixed-point (noFixedPoint)
PASS       pin-point-check-failed (reviewFailed)
PASS       pin-point-failed (reviewFailed)
PASS       pin-point-revised (reviewed)
PASS       read-spec-check-failed (reviewFailed)
PASS       read-spec-failed (reviewFailed)
PASS       read-spec-review-failed (reviewFailed)
PASS       read-spec-revised (reviewed)
PASS       read-spec-spec-read-asked-again (reviewed)
PASS       read-spec-spec-read (reviewed)
PASS       read-spec-spec-unreadable (reviewed)
PASS       read-spec-tracker-down (reviewed)
PASS       review-failed (reviewFailed)
PASS       reviewed (reviewed)
PASS       tracker-missing (trackerMissing)
  unproved  AxisReview: 2 of 16 pair(s) no path's trace takes, each on a covering route: ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 4 of 50 pair(s) no path's trace takes, each on a covering route: SpecSource/AskSpec:specUnanswered, RunReviews:childFailed, AnyReport:reviewFailed, RunReviewsChildFailed:runReviewsChildFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   CodeReview/AnyReport: no generated path sends reviewFailed (a path made for it stops: AnyReport sends reportThere, not reviewFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   CodeReview/RunReviewsChildFailed: no generated path sends runReviewsChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   CodeReview/AskPoint: pointRefused → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/PinPoint: badRef → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/PinPoint: diffEmpty → the end emptyDiff: sent as emptyDiff
EVENT   CodeReview/PinPoint: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindSpec: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/ReadSpec: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindStandards: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/AnyReport: noReport → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/PinPointStopped: pinPointStopped → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindSpecStopped: findSpecStopped → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/ReadSpecStopped: readSpecStopped → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindStandardsStopped: findStandardsStopped → the end reviewFailed: sent as reviewFailed
```

## Findings

- untested `cover:CodeReview/AnyReport`: no generated path sends reviewFailed (a path made for it stops: AnyReport sends reportThere, not reviewFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:CodeReview/RunReviewsChildFailed`: no generated path sends runReviewsChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `empty-diff` | `emptyDiff` | the shortest route to the end `emptyDiff` |
| `tracker-missing` | `trackerMissing` | the shortest route to the end `trackerMissing` |
| `review-failed` | `reviewFailed` | the shortest route to the end `reviewFailed` |
| `ask-point-point-answered` | `reviewed` | `AskPoint` sends `pointAnswered` back to `PinPoint` once |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `read-spec-spec-read` | `reviewed` | `ReadSpec` sends `specRead` back to `FindStandards` once |
| `read-spec-spec-unreadable` | `reviewed` | `ReadSpec` sends `specUnreadable` back to `AskSpec` twice, the second round with the same answers |
| `read-spec-tracker-down` | `reviewed` | `ReadSpec` sends `trackerDown` back to `AskSpec` twice, the second round with the same answers |
| `pin-point-revised` | `reviewed` | the check sends a malformed answer back once: `PinPoint`, `FindSpec`, `FindStandards` |
| `read-spec-revised` | `reviewed` | the check sends a malformed answer back once: `ReadSpec` |
| `ask-point-point-refused` | `noFixedPoint` | `AskPoint` sends `noFixedPoint` (`pointRefused`), declined |
| `pin-point-check-failed` | `reviewFailed` | `PinPoint` sends `checkFailed` |
| `pin-point-failed` | `reviewFailed` | `PinPoint` sends `failed` |
| `find-spec-tracker-down` | `reviewed` | `FindSpec` sends `trackerDown` |
| `find-spec-review-failed` | `reviewFailed` | `FindSpec` sends `reviewFailed` |
| `find-spec-check-failed` | `reviewFailed` | `FindSpec` sends `checkFailed` |
| `find-spec-failed` | `reviewFailed` | `FindSpec` sends `failed` |
| `read-spec-review-failed` | `reviewFailed` | `ReadSpec` sends `reviewFailed` |
| `read-spec-check-failed` | `reviewFailed` | `ReadSpec` sends `checkFailed` |
| `read-spec-failed` | `reviewFailed` | `ReadSpec` sends `failed` |
| `find-standards-nothing-documented` | `reviewed` | `FindStandards` sends `nothingDocumented` |
| `find-standards-review-failed` | `reviewFailed` | `FindStandards` sends `reviewFailed` |
| `find-standards-check-failed` | `reviewFailed` | `FindStandards` sends `checkFailed` |
| `find-standards-failed` | `reviewFailed` | `FindStandards` sends `failed` |
| `axis-review-review-standards-repository-down` | `reviewed` | one AxisReview: `ReviewStandards` sends `repositoryDown`, on the route of `reviewed` |
| `axis-review-review-spec-repository-down` | `reviewed` | one AxisReview: `ReviewSpec` sends `repositoryDown`, on the route of `reviewed` |
| `axis-review-review-standards-stopped-review-standards-stopped` | `reviewed` | one AxisReview: `ReviewStandardsStopped` sends `reviewStandardsStopped`, on the route of `reviewed` |
| `axis-review-review-spec-stopped-review-spec-stopped` | `reviewed` | one AxisReview: `ReviewSpecStopped` sends `reviewSpecStopped`, on the route of `reviewed` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `ask-point-point-answered-asked-again` | `reviewed` | `AskPoint` sends `pointAnswered` back to `PinPoint` once; asked again first (a needed answer left blank): `AskPoint` (speculative) |
| `read-spec-spec-read-asked-again` | `reviewed` | `ReadSpec` sends `specRead` back to `FindStandards` once; asked again first (a needed answer left blank): `AskSpec` (speculative) |

Notes:
- no writer of reportedAxes before it is read
- no writer of specStatus before it is read
- no writer of axes before it is read
- path ask-spec-spec-unanswered dropped: not realizable by the generated data (ChooseAxes sends standardsOnly, not bothAxes)
- path any-report-no-report dropped: not realizable by the generated data (AnyReport sends reportThere, not reviewFailed)
- path ask-spec-spec-unanswered-standards-only dropped: not realizable by the generated data (AnyReport sends reportThere, not reviewFailed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `tracker-missing` | When no issue tracker was provided, does the review stop after telling the user to run /setup-matt-pocock-skills, or go on without fetching issues? | Stop and tell the user to run /setup-matt-pocock-skills. The text presents the tracker as something that should already be there, and going on could silently miss the originating spec. This is my judgement: the text says to tell the user but does not literally say to stop. | assume | TrackerGiven.trackerMissing, the end trackerMissing and its notice |
| `agent-failure:CodeReview.steps[PinPoint,FindSpec,ReadSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? PinPoint (after acting on repository); FindSpec (after acting on repository, issue tracker); ReadSpec (after acting on repository, issue tracker); FindStandards (after acting on repository) | Ending the run as failed is right for all four, with the user told which step failed and why. No review findings exist yet, so there is nothing to keep or hand off. PinPoint: the text wants a bad ref or empty diff to fail here. FindSpec: a failed search is not the same as 'no spec', so it must not be reported as 'no spec available'; finding nothing is a valid answer and leads to asking the user. ReadSpec: a spec that exists but cannot be read should not be silently dropped. FindStandards: going on could omit CODING_STANDARDS.md or CONTRIBUTING.md, which must be on the list; finding no standards files is a valid answer, not a failure. | assume | CodeReview.stops and the end reviewFailed, whose notice names the step and the reason |
| `spec-unanswered` | When the user, asked where the spec is, does not answer, does the review go on along the Standards axis alone or stop? | Go on with the Standards axis alone and report "no spec available", adding that the user did not answer the question about where it is. The axes are independent, so a missing spec should not block the Standards review. | assume | AskSpec.specUnanswered, ChooseAxes.standardsOnly, and the Spec section Aggregate writes |
| `agent-failure:AxisReview.steps[ReviewStandards,ReviewSpec].next.failed` | when an agent step of AxisReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ReviewStandards (after acting on repository); ReviewSpec (after acting on repository) | Do not fail the whole run when only one of the two fails. Keep the other axis's report, and under the failed axis's heading say that its review did not complete and why. Never show it as having no findings or as 'no spec available'. The run ends failed only if no axis that ran produced a report, including the case where Standards fails and Spec was skipped. The text keeps the axes separate, so one finished report is useful on its own. | assume | AxisReview.stops, PublishFailure, the end notReviewed; CodeReview's AnyReport and Aggregate |
| `sub-agent-fails` | When one of the two sub-agents gives no usable report, does the whole review fail, or is the other axis reported alone? | Report the other axis and say which one is missing and why. The two axes are deliberately independent, so one failing does not invalidate the other. If neither produces a report, the review fails. | assume | RunReviews.join (it waits for both), AnyReport, Aggregate, the end reviewFailed |
| `system-failure:roles.repository` | what does the process do when repository refuses or is down? 2 steps reach it with one outcome and no failure route: AxisReview/ReviewStandards, AxisReview/ReviewSpec | If the repository refuses or is down during a review step, treat that axis as giving no usable report: report the other axis if it succeeded and say which one is missing and why. If neither could read the repository, the run fails and the user is told the reason. An unread diff must never be reported as having no findings. No special retry or recovery is needed, since the user can rerun the review. This is common practice; the text does not cover it. | assume | roles.repository.failure and the repositoryDown outcome of every step reaching the repository |

## Outside systems and their fakes

- repository: The git repository under review, checked out at the HEAD to review. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the issues the commits refer to, reached the way the tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- Both axes are one child process, AxisReview, run once per axis at the same time; each reviewer starts with only what it is handed: Every agent step runs in a context of its own, which gives the fresh context window and the separation the source asks for. (source: "Start every sub-agent with a fresh context window")
- A user who is asked for the fixed point and gives none ends the run as noFixedPoint: Without a fixed point there is no diff, as with a ref that does not resolve. (source: "If they didn't specify one, ask for it")
- A spec the user points to that cannot be read sends the question back to the user with what happened: The source asks the user where the spec is whenever none is found. (source: "ask the user where the spec is")
- The reports are put in review.md verbatim by code, with the summary built from each reviewer's own total and worst issue: Verbatim is one of the two ways the source allows, and code cannot merge, rerank or pick a winner across the axes. (source: "Do **not** merge or rerank findings")

## Out of scope

- The section on why there are two axes: It explains the design and asks for no work; the separate reviewers and headings carry it. (source: "Reporting them separately stops one axis from masking the other")
- When to use the skill: It tells the caller when to start a run, which is before the process. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/PinPoint` | review lead | small | low | `pinned`, `badRef`, `diffEmpty`, `repositoryDown` |
| `CodeReview/FindSpec` | review lead | normal | medium | `specFound`, `specNotFound`, `trackerDown`, `repositoryDown` |
| `CodeReview/ReadSpec` | review lead | small | low | `specRead`, `specUnreadable`, `trackerDown`, `repositoryDown` |
| `CodeReview/FindStandards` | review lead | normal | medium | `sourcesListed`, `nothingDocumented`, `repositoryDown` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | high | `standardsReviewed`, `repositoryDown` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | high | `specReviewed`, `repositoryDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1939 lines of JSON; 2 process(es), 24 leaves (6 agent), 28 states with composites;
- library: 67 generated files, 10127 lines; 34 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant Shared as Run's shared data
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  Note over CodeReview: FixedPoint
  CodeReview->>CodeReview_agent: PinPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinPoint_rounds, changedFiles, commits, diffCommand, notice, resolvedCommit
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: PinPoint —failed→ PinPointStopped
  Note over CodeReview: again: AskPoint —pointAnswered→ PinPoint
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (commits, repo, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, notice, spec, specSearch, specStatus
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadSpec (repo, specWhere, trackerDoc)
  CodeReview_agent-->>CodeReview: ReadSpec_rounds, notice, spec, specSearch, specStatus
  Note over CodeReview: again: FindSpec —trackerDown→ AskSpec
  Note over CodeReview: again: FindSpec —failed→ FindSpecStopped
  Note over CodeReview: again: ReadSpec —specUnreadable→ AskSpec
  Note over CodeReview: again: ReadSpec —trackerDown→ AskSpec
  Note over CodeReview: again: ReadSpec —failed→ ReadSpecStopped
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, notice, standardsSources
  Shared-->>CodeReview: RunReviews reads reports/spec.md
  Shared-->>CodeReview: RunReviews reads reports/standards.md
  loop each item of vars.axes
    CodeReview->>+AxisReview: RunReviews spawns AxisReview (axis, repo, diffCommand, commits, standardsSources, smellBaseline, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (commits, diffCommand, repo, smellBaseline, standardsSources)
      AxisReview_agent-->>AxisReview: ReviewStandards_rounds, report, standardsFindings, stopped, total, worst
      AxisReview->>AxisReview_agent: ReviewSpec (commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: ReviewSpec_rounds, report, specFindings, stopped, total, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes summaries/*.md
      AxisReview->>Shared: PublishFailure writes failures/*.md
      Note over AxisReview: again: ReviewStandards —failed→ ReviewStandardsStopped
      Note over AxisReview: again: ReviewSpec —specReviewed→ Publish
      Note over AxisReview: again: ReviewSpec —repositoryDown→ PublishFailure
      Note over AxisReview: again: ReviewSpec —failed→ ReviewSpecStopped
      Note over AxisReview: again: ReviewStandardsStopped —reviewStandardsStopped→ PublishFailure
      Note over AxisReview: again: ReviewSpecStopped —reviewSpecStopped→ PublishFailure
    AxisReview-->>-CodeReview: reported | notReviewed (RunReviews joins)
  end
  Shared-->>CodeReview: AnyReport reads failures/spec.md
  Shared-->>CodeReview: AnyReport reads failures/standards.md
  Shared-->>CodeReview: RunReviewsChildFailed reads reports/spec.md
  Shared-->>CodeReview: RunReviewsChildFailed reads reports/standards.md
  Shared-->>CodeReview: Aggregate reads failures/spec.md
  Shared-->>CodeReview: Aggregate reads failures/standards.md
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.md
  Shared-->>CodeReview: Aggregate reads summaries/standards.md
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: SpecSource —specUnanswered→ FindStandards
  Note over CodeReview: again: SpecSource —specRead→ FindStandards
  Note over CodeReview: again: FindStandards —nothingDocumented→ ChooseAxes
  Note over CodeReview: again: FindStandards —failed→ FindStandardsStopped
  Note over CodeReview: again: ChooseAxes —standardsOnly→ RunReviews
  Note over CodeReview: again: RunReviewsChildFailed —runReviewsChildFailed→ AnyReport
```

