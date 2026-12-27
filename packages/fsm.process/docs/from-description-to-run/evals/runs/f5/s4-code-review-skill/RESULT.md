# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1518 lines) into 58 files (7528 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 16 pairs, 8 covering routes; CodeReview 35 pairs, 13 covering routes; 8 ms)
cases: ok (17 table leaves, 12320 cases, 17 from cases.json; 959 ms)
  warning   NO CASE AxisReview/ReviewStandards: findingsReported: no case makes its rule hold (when outputs.event == "findingsReported" && "axis-report.md" in files && files["axis-report.md"] != "" && has(outputs.finding); it reads files["axis-report.md"], outputs.findings, outputs.worst, params.reportWords, vars.sentReviewStandards together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (CodeReview/TrackerGiven: the simulated data takes trackerMissing, not trackerProvided (the route's earlier inputs decide it))
  warning   NO CASE AxisReview/ReviewSpec: findingsReported: no case makes its rule hold (when outputs.event == "findingsReported" && "axis-report.md" in files && files["axis-report.md"] != "" && has(outputs.finding); it reads files["axis-report.md"], outputs.findings, outputs.worst, params.reportWords, vars.sentReviewSpec together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (CodeReview/TrackerGiven: the simulated data takes trackerMissing, not trackerProvided (the route's earlier inputs decide it))
  warning   NO CASE CodeReview/AnyReport: oneReport: no case makes its rule hold (when "reports/standards.md" in shared || "reports/spec.md" in shared); unproved: the witness route's data could not be built (CodeReview/PointGiven: the simulated data takes pointMissing, not pointGiven (the route's earlier inputs decide it))
  unreached AxisReview/ReviewStandards: rule 1 (findingsReported) never holds in 3321 cases
  unreached AxisReview/ReviewSpec: rule 1 (findingsReported) never holds in 3321 cases
  unreached CodeReview/AnyReport: rule 1 (oneReport) never holds in 9 cases
  paths-needed: 13 crossings, 12 covered, 1 no path checks; keep 2 of 29 paths: ask-spec-spec-pointed-asked-again, real-reviewed
  NEEDED      CodeReview: parameter reportWords of AxisReview (Review → AxisReview/ReviewStandards, AxisReview/ReviewSpec): no path checks it where it is used
  branches: 8 decision branches, 8 taken by a path
PASS       any-report-no-report-none (failed)
PASS       any-report-one-report (reviewed)
PASS       ask-point-point-answered-asked-again (reviewed)
PASS       ask-point-point-answered (reviewed)
PASS       ask-point-point-refused (noFixedPoint)
PASS       ask-spec-no-spec-2 (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-pointed-asked-again (reviewed)
PASS       ask-spec-spec-pointed (reviewed)
PASS       axis-review-end-not-reviewed-not-reviewed-elsewhere (reviewed)
PASS       axis-review-review-spec-not-reviewed-elsewhere (reviewed)
PASS       axis-review-review-spec-nothing-found (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-standards-nothing-found (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       empty-diff (emptyDiff)
PASS       failed (failed)
PASS       find-spec-check-failed (failed)
PASS       find-spec-failed (failed)
PASS       find-spec-tracker-down (reviewed)
PASS       find-standards-check-failed (failed)
PASS       find-standards-failed (failed)
PASS       find-standards-nothing-documented (reviewed)
PASS       no-fixed-point (noFixedPoint)
PASS       pin-failed (failed)
PASS       pin-revised (reviewed)
PASS       reviewed (reviewed)
PASS       setup-needed (setupNeeded)
  unproved  AxisReview: 3 of 16 pair(s) no path's trace takes, each on a covering route: ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 1 of 35 pair(s) no path's trace takes, each on a covering route: Review:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/TellSetup: setupTold → the end setupNeeded: sent as setupNeeded
EVENT   CodeReview/AskPoint: pointRefused → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Pin: unresolved → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Aggregate: aggregated → the end reviewed: sent as reviewed
EVENT   CodeReview/TellFailure: failureTold → the end failed: sent as failed
EVENT   AxisReview/ReviewStandards: cannotReview → the end notReviewed: sent as notReviewed
EVENT   AxisReview/ReviewSpec: cannotReview → the end notReviewed: sent as notReviewed
EVENT   AxisReview/Publish: published → the end axisReported: sent as axisReported
```

## Findings

- contested `event-is-end-name:CodeReview/Pin.next.failed`: Pin sends failed, the name of an end of CodeReview, to TellFailure: rename the event The writer's reason: failed is the engine's own event for an agent that could not work, so it cannot be renamed; the owner asks that the run end failed, saying which step failed and why, so the note is written between the two.
- contested `event-is-end-name:CodeReview/FindSpec.next.failed`: FindSpec sends failed, the name of an end of CodeReview, to TellFailure: rename the event The writer's reason: failed is the engine's own event for an agent that could not work, so it cannot be renamed; the owner asks that the run end failed, saying which step failed and why, so the note is written between the two.
- contested `event-is-end-name:CodeReview/FindStandards.next.failed`: FindStandards sends failed, the name of an end of CodeReview, to TellFailure: rename the event The writer's reason: failed is the engine's own event for an agent that could not work, so it cannot be renamed; the owner asks that the run end failed, saying which step failed and why, so the note is written between the two.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `empty-diff` | `emptyDiff` | the shortest route to the end `emptyDiff` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-point-point-answered` | `reviewed` | `AskPoint` sends `pointAnswered` back to `Pin` once |
| `ask-spec-spec-pointed` | `reviewed` | `AskSpec` sends `specPointed` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `find-standards-check-failed` | `failed` | `FindStandards` sends `checkFailed` back to `TellFailure` once |
| `find-standards-failed` | `failed` | `FindStandards` sends `failed` back to `TellFailure` once |
| `any-report-one-report` | `reviewed` | `AnyReport` sends `oneReport` back to `Aggregate` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards` |
| `ask-point-point-refused` | `noFixedPoint` | `AskPoint` sends `noFixedPoint` (`pointRefused`), declined |
| `pin-failed` | `failed` | `Pin` sends `failed` |
| `find-spec-tracker-down` | `reviewed` | `FindSpec` sends `trackerDown` |
| `find-spec-check-failed` | `failed` | `FindSpec` sends `checkFailed` |
| `find-spec-failed` | `failed` | `FindSpec` sends `failed` |
| `ask-spec-no-spec-2` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `find-standards-nothing-documented` | `reviewed` | `FindStandards` sends `nothingDocumented` |
| `axis-review-review-standards-nothing-found` | `reviewed` | one AxisReview: `ReviewStandards` sends `nothingFound`, on the route of `reviewed` |
| `axis-review-review-spec-nothing-found` | `reviewed` | one AxisReview: `ReviewSpec` sends `nothingFound`, on the route of `reviewed` |
| `axis-review-review-spec-not-reviewed-elsewhere` | `reviewed` | one AxisReview: `ReviewSpec` sends `notReviewed`, on the route of `any-report-one-report` |
| `axis-review-end-not-reviewed-not-reviewed-elsewhere` | `reviewed` | one AxisReview: `EndNotReviewed` sends `notReviewed`, on the route of `any-report-one-report` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `any-report-no-report-none` | `failed` | `AnyReport` sends `noReport` back to `TellFailure` once, with no child reaching the join |
| `ask-point-point-answered-asked-again` | `reviewed` | `AskPoint` sends `pointAnswered` back to `Pin` once; asked again first (a needed answer left blank, a cancel declined): `AskPoint` (speculative) |
| `ask-spec-spec-pointed-asked-again` | `reviewed` | `AskSpec` sends `specPointed` back to `FindSpec` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskSpec` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop after telling the user to run the setup skill, or go on without the tracker? | Stop until the setup is done: tell the user to run `/setup-matt-pocock-skills` and do not go on. The text says the tracker "should have been provided" but does not say whether to stop; treating it as a prerequisite avoids a Spec review that silently misses the issues the commits name. | assume | CodeReview: TrackerGiven → TellSetup → end setupNeeded |
| `agent-failure:CodeReview.steps[Pin,FindSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindSpec (after acting on repository, issue tracker); FindStandards (after acting on repository) | Yes, for all three the run ends failed, saying which step failed and why. These steps only read the repository or tracker, so there is no report or hand-off worth keeping, and the reviews depend on them. This does not change the handled cases: an unanswered tracker or a missing spec is not a failure of FindSpec and follows step 2 (try the other sources, then ask the user). | assume | CodeReview: failed and checkFailed of Pin, FindSpec and FindStandards → TellFailure (failure.md: which step, why) → end failed; FindSpec sends trackerDown and specNotFound to AskSpec |
| `trackerDown` | When the tracker does not answer for an issue the commits name, and no other place gives a spec, what happens? | Ask the user where the spec is, mentioning that the named issue could not be fetched. The text says: "If nothing is found, ask the user where the spec is. If they say there isn't one, the Spec sub-agent will skip and report "no spec available"." | fact | CodeReview: FindSpec.trackerDown → AskSpec, whose message shows specNote, naming the issue not fetched |
| `agent-failure:AxisReview.steps[ReviewStandards,ReviewSpec].next.failed` | when an agent step of AxisReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ReviewStandards (after acting on repository); ReviewSpec (after acting on repository) | Neither failure alone should end the run failed. Keep the other axis's report and say plainly that the failed axis was not reviewed (not that it has no findings), because the two axes are deliberately separate. If no axis produces a report, the run ends failed. | assume | AxisReview: failed, checkFailed and cannotReview → end notReviewed; CodeReview: Review.reportMissing → AnyReport → Aggregate (says not reviewed), or TellFailure → end failed |
| `pointedSpecMissing` | When no spec is found where the user said it is, is the user asked again? | Ask again, until they give one or say there is none. This is common practice rather than explicit text: a wrong path is usually a typo, and the text skips the Spec axis only "If they say there isn't one". | fact | CodeReview: AskSpec.specPointed → FindSpec, whose specNotFound → AskSpec again |
| `reviewerFails` | When one of the two sub-agents fails to give a report, does the run fail or report the other axis alone? | Report the other axis and note that the failed one was not reviewed. The text reports the axes separately so that one does not mask the other, so a failure on one should not discard the other's findings. If both fail, the run fails. | assume | CodeReview: AnyReport → Aggregate, which says the failed axis was not reviewed; no report at all → TellFailure → end failed |

## Outside systems and their fakes

- repository: The git repository under review, checked out at the HEAD to review. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the originating issues. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- Pin sends failed to TellFailure, and the end after it is also named failed: failed is the engine's own event for an agent that could not work, so it cannot be renamed; the owner asks that the run end failed, saying which step failed and why, so the note is written between the two. (source: "(assumed) the owner: the run ends failed, saying which step failed and why")
- FindSpec sends failed to TellFailure, and the end after it is also named failed: failed is the engine's own event for an agent that could not work, so it cannot be renamed; the owner asks that the run end failed, saying which step failed and why, so the note is written between the two. (source: "(assumed) the owner: the run ends failed, saying which step failed and why")
- FindStandards sends failed to TellFailure, and the end after it is also named failed: failed is the engine's own event for an agent that could not work, so it cannot be renamed; the owner asks that the run end failed, saying which step failed and why, so the note is written between the two. (source: "(assumed) the owner: the run ends failed, saying which step failed and why")

## Assumptions and ambiguities

- A user who turns down the question about the spec is taken as naming none: the Standards review still runs: The source lets the review go on without a spec, and no end of it fits. (source: "If they say there isn't one")
- A missing spec skips the Spec sub-agent, and the report's Spec section says no spec is available: Step 2 has the sub-agent skip and report it, step 4 skips the sub-agent and notes it in the report: the user reads the same. (source: "If the spec is missing, skip the Spec sub-agent and note this in the final report")
- The smell baseline stands in full in the Standards reviewer's brief: The sub-agent has no other access to it. (source: "plus the smell baseline from step 3")
- Every sub-agent starts with a fresh context window: Each reviewer runs in a child process of its own, seeing only its parameters. (source: "Start every sub-agent with a fresh context window")

## Out of scope

- When to use the skill: It is the source's trigger, before the run starts. (source: "Use when the user wants to review a branch")
- Running the sub-agents in the foreground: The source's own runtime; here the parent waits for its children at the join. (source: "in the foreground")
- The section Why two axes: A rationale asking for no work; the separation it explains is kept by the two reports. (source: "A change can pass one axis and fail the other")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | review lead | small | low | `pinned`, `unresolved`, `emptyDiff` |
| `CodeReview/FindSpec` | review lead | normal | medium | `specFound`, `specNotFound`, `trackerDown` |
| `CodeReview/FindStandards` | review lead | small | low | `standardsFound`, `nothingDocumented` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `findingsReported`, `nothingFound`, `cannotReview` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `findingsReported`, `nothingFound`, `cannotReview` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1518 lines of JSON; 2 process(es), 17 leaves (5 agent), 21 states with composites;
- library: 58 generated files, 7528 lines; 28 generated paths.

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
  Note over CodeReview: PinPoint
  CodeReview->>CodeReview_agent: Pin (point, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, changedFiles, commits, diffCommand, pinNote
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: AskPoint —pointAnswered→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, repo, sentFindSpec, specAnswer, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, sentFindSpec, specNote, specStatus
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  Note over CodeReview: again: FindSpec —trackerDown→ AskSpec
  Note over CodeReview: again: AskSpec —specPointed→ FindSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standardsFiles
  loop each item of vars.specStatus == "found" ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, spec, reportWords)
      AxisReview->>AxisReview_agent: ReviewStandards (axis-report.md, commits, diffCommand, repo, reportWords, sentReviewStandards, standardsFiles)
      AxisReview_agent-->>AxisReview: axis-report.md, ReviewStandards_rounds, findings, sentReviewStandards, whyNot, worst
      AxisReview->>AxisReview_agent: ReviewSpec (axis-report.md, commits, diffCommand, repo, reportWords, sentReviewSpec, spec)
      AxisReview_agent-->>AxisReview: axis-report.md, ReviewSpec_rounds, findings, sentReviewSpec, whyNot, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes reports/*-summary.txt
      Note over AxisReview: again: ReviewStandards —nothingFound→ Publish
      Note over AxisReview: again: ReviewStandards —failed→ EndNotReviewed
      Note over AxisReview: again: ReviewSpec —findingsReported→ Publish
      Note over AxisReview: again: ReviewSpec —nothingFound→ Publish
      Note over AxisReview: again: ReviewSpec —checkFailed→ EndNotReviewed
      Note over AxisReview: again: ReviewSpec —failed→ EndNotReviewed
    AxisReview-->>-CodeReview: notReviewed | axisReported (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads reports/spec-summary.txt
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards-summary.txt
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Shared-->>CodeReview: AnyReport reads reports/spec.md
  Shared-->>CodeReview: AnyReport reads reports/standards.md
  Note over CodeReview: again: PinPoint —failed→ TellFailure
  Note over CodeReview: again: SpecSource —checkFailed→ TellFailure
  Note over CodeReview: again: SpecSource —failed→ TellFailure
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: FindStandards —nothingDocumented→ Review
  Note over CodeReview: again: FindStandards —checkFailed→ TellFailure
  Note over CodeReview: again: FindStandards —failed→ TellFailure
  Note over CodeReview: again: Review —childFailed→ AnyReport
  Note over CodeReview: again: AnyReport —oneReport→ Aggregate
  Note over CodeReview: again: AnyReport —noReport→ TellFailure
```

