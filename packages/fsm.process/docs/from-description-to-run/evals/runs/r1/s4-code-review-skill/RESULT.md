# RESULT

**Unverified**: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1725 lines) into 63 files (9873 lines). 30 generated path(s) pass; 1 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 16 pairs, 8 covering routes; CodeReview 41 pairs, 15 covering routes; 7 ms)
cases: ok (19 table leaves, 17676 cases, 18 from cases.json; 1116 ms)
  warning   NO CASE AxisReview/ReviewSpec: specFindings: no case makes its rule hold (when outputs.event == "specFindings" && "findings.md" in files && files["findings.md"] != "" && has(outputs.total) && has(out); it reads files["findings.md"], outputs.total, outputs.worst, params.maxWords, vars.sentReviewSpec together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (CodeReview/FixedPointGiven: the simulated data takes unnamed, not named (the route's earlier inputs decide it))
  warning   NO CASE CodeReview/AnyReport: someReported: no case makes its rule hold (when true); unproved: the witness route's data could not be built (CodeReview/Pin: no output of its agent takes pinned (schema-minimal, its stand-in rows, built from its rule))
  unreached AxisReview/ReviewSpec: rule 1 (specFindings) never holds in 3321 cases
  unreached CodeReview/AnyReport: rule 2 (someReported) holds only where an earlier rule holds first in 9 cases
  paths-needed: 18 crossings, 18 covered, 0 no path checks; keep 2 of 32 paths: read-spec-stopped, real-reviewed
  branches: 6 decision branches, 6 taken by a path
PASS       any-report-some-reported (reviewed)
PASS       ask-fixed-point-not-pointed (noFixedPoint)
PASS       ask-fixed-point-pointed-asked-again (reviewed)
PASS       ask-fixed-point-pointed (reviewed)
PASS       ask-spec-no-spec-2 (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       axis-review-end-axis-unreported-axis-unreported-elsewhere (reviewed)
PASS       axis-review-review-spec-axis-unreported-elsewhere (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-spec-spec-clean (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       axis-review-review-standards-standards-clean (reviewed)
PASS       empty-diff (emptyDiff)
PASS       find-spec-failed (reviewed)
PASS       find-spec-stopped (reviewed)
PASS       find-spec-tracker-down (reviewed)
PASS       find-standards-failed (reviewed)
PASS       find-standards-no-standards (reviewed)
PASS       find-standards-stopped (reviewed)
PASS       no-fixed-point (noFixedPoint)
PASS       pin-check-failed (noFixedPoint)
PASS       pin-failed (noFixedPoint)
PASS       pin-revised (reviewed)
PASS       read-spec-failed (reviewed)
PASS       read-spec-spec-read-asked-again (reviewed)
PASS       read-spec-spec-read (reviewed)
PASS       read-spec-spec-unreadable (reviewed)
FAIL       read-spec-stopped (route ReadSpec:checkFailed: not found after AskSpec;visits ReadSpec: 4, expected 6;forms askSpec#3: nothing containing "ReadSpec stopped: its answers did not pass the check")
PASS       read-spec-tracker-down (reviewed)
PASS       review-failed-none (reviewFailed)
PASS       reviewed (reviewed)
  unproved  AxisReview: 3 of 16 pair(s) no path's trace takes, each on a covering route: ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 1 of 41 pair(s) no path's trace takes, each on a covering route: Review:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/AskFixedPoint: notPointed → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Pin: unresolved → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Pin: diffEmpty → the end emptyDiff: sent as emptyDiff
EVENT   CodeReview/AnyReport: noneReported → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/Aggregate: reportWritten → the end reviewed: sent as reviewed
EVENT   CodeReview/PinStopped: pinStopped → the end noFixedPoint: sent as noFixedPoint
EVENT   AxisReview/ReviewStandards: standardsUnreviewed → the end axisUnreported: sent as axisUnreported
EVENT   AxisReview/ReviewSpec: specUnreviewed → the end axisUnreported: sent as axisUnreported
EVENT   AxisReview/Publish: published → the end axisReported: sent as axisReported
```

## Findings

- writer `path:read-spec-stopped`: route ReadSpec:checkFailed: not found after AskSpec;visits ReadSpec: 4, expected 6;forms askSpec#3: nothing containing "ReadSpec stopped: its answers did not pass the check" (this path: `ReadSpecStopped` sends `readSpecStopped` back to `AskSpec` twice, the second round with the same answers)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `empty-diff` | `emptyDiff` | the shortest route to the end `emptyDiff` |
| `ask-fixed-point-pointed` | `reviewed` | `AskFixedPoint` sends `pointed` back to `Pin` once |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `read-spec-spec-read` | `reviewed` | `ReadSpec` sends `specRead` back to `FindStandards` once |
| `read-spec-spec-unreadable` | `reviewed` | `ReadSpec` sends `specUnreadable` back to `AskSpec` twice, the second round with the same answers |
| `read-spec-tracker-down` | `reviewed` | `ReadSpec` sends `trackerDown` back to `AskSpec` twice, the second round with the same answers |
| `any-report-some-reported` | `reviewed` | `AnyReport` sends `someReported` back to `Aggregate` once |
| `find-spec-stopped` | `reviewed` | `FindSpecStopped` sends `findSpecStopped` back to `AskSpec` once |
| `read-spec-stopped` | `reviewed` | `ReadSpecStopped` sends `readSpecStopped` back to `AskSpec` twice, the second round with the same answers |
| `find-standards-stopped` | `reviewed` | `FindStandardsStopped` sends `findStandardsStopped` back to `Review` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards` |
| `ask-fixed-point-not-pointed` | `noFixedPoint` | `AskFixedPoint` sends `noFixedPoint` (`notPointed`), declined |
| `pin-check-failed` | `noFixedPoint` | `Pin` sends `checkFailed` |
| `pin-failed` | `noFixedPoint` | `Pin` sends `failed` |
| `find-spec-tracker-down` | `reviewed` | `FindSpec` sends `trackerDown` |
| `find-spec-failed` | `reviewed` | `FindSpec` sends `failed` |
| `ask-spec-no-spec-2` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `read-spec-failed` | `reviewed` | `ReadSpec` sends `failed` |
| `find-standards-no-standards` | `reviewed` | `FindStandards` sends `noStandards` |
| `find-standards-failed` | `reviewed` | `FindStandards` sends `failed` |
| `axis-review-review-standards-standards-clean` | `reviewed` | one AxisReview: `ReviewStandards` sends `standardsClean`, on the route of `reviewed` |
| `axis-review-review-spec-spec-clean` | `reviewed` | one AxisReview: `ReviewSpec` sends `specClean`, on the route of `reviewed` |
| `axis-review-review-spec-axis-unreported-elsewhere` | `reviewed` | one AxisReview: `ReviewSpec` sends `axisUnreported`, on the route of `any-report-some-reported` |
| `axis-review-end-axis-unreported-axis-unreported-elsewhere` | `reviewed` | one AxisReview: `EndAxisUnreported` sends `axisUnreported`, on the route of `any-report-some-reported` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `review-failed-none` | `reviewFailed` | the shortest route to the end `reviewFailed`, with no child reaching the join |
| `ask-fixed-point-pointed-asked-again` | `reviewed` | `AskFixedPoint` sends `pointed` back to `Pin` once; asked again first (a needed answer left blank): `AskFixedPoint` (speculative) |
| `read-spec-spec-read-asked-again` | `reviewed` | `ReadSpec` sends `specRead` back to `FindStandards` once; asked again first (a needed answer left blank): `AskSpec` (speculative) |

Notes:
- path read-spec-revised dropped: not realizable by the generated data (ReadSpec sends revise, not specRead)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop until the user has run the setup, or go on? | Go on without fetching issues; the report tells the user to run /setup-matt-pocock-skills. The other spec sources (a path argument, a spec file, asking the user) and the Standards axis still apply. The text says to tell the user but not to stop, and only issue fetching depends on the tracker. | assume | As built: FindSpec passes over the issues when trackerDoc is empty and goes on to the other places; Aggregate tells the user to run the setup. |
| `child-failure:CodeReview/Review.next.childFailed` | when one AxisReview child fails, what happens to the others and to CodeReview? Today the whole run fails | Do not cancel the other sub-agent, and do not fail the whole run. Let the other finish, report its findings under its own heading, and say under the failed axis's heading that no report was obtained (not that it found nothing). The axes are deliberately independent, so one failing should not discard the other. If both fail, the review fails. | assume | AxisReview.stops ends a failed sub-agent at axisUnreported, so the other axis runs to its end; Review sends axisMissing (or childFailed) to AnyReport; Aggregate says under the failed axis's heading that no report was obtained; with no report from any axis AnyReport ends the run reviewFailed. |
| `specUnanswered` | When the user turns down the question where the spec is, does the review go on? | Go on as when there is no spec: run the Standards axis alone, and the report notes "no spec available". The text says "If they say there isn't one, the **Spec** sub-agent will skip" and "If the spec is missing, skip the Spec sub-agent and note this in the final report". Treating a declined question the same way is practice, not text. | fact | As built: a declined AskSpec sends noSpec with axes [standards]; Aggregate writes "No spec available" under Spec. |
| `axisUnreported` | When a sub-agent gives no usable report, does the final report still go out? | Yes, with the other axis, saying which report is missing. The summary line must not count the missing axis as zero findings. This is practice, not text: the axes are separate so that neither masks the other, and a clearly labelled partial review is still useful. | fact | Aggregate names the missing report under its heading, and its summary line says "no report obtained" in place of a total. |

## Outside systems and their fakes

- repository: The git repository under review, read with git. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the originating issues, reached as the tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A tracker that refuses or is down is treated as a spec not found: the user is asked where the spec is, and is asked again when the place they name cannot be read: The source names no other way to a spec once its places are spent. (source: "If nothing is found, ask the user where the spec is")
- Only committed changes are reviewed: The description mentions work-in-progress changes, but the diff command the source gives ends at HEAD. (source: "work-in-progress changes")
- The two reports go into the final report verbatim, put together by code: The source allows verbatim, and code cannot merge or rerank findings. (source: "Do **not** merge or rerank findings")
- Each finding starts with a fixed label: The totals of the summary can then be checked against the reports. (source: "total findings per axis")
- When the search for standards files stops, the Standards axis is reviewed against the smell baseline alone and the report says so: The baseline applies even when no standards file is known, and the Spec axis does not need them. (source: "applies even when a repo documents nothing")

## Out of scope

- Start every sub-agent with a fresh context window: Each axis runs as a child process whose agent gets only that child's inputs; the engine sees to it. (source: "Start every sub-agent with a fresh context window.")
- Why two axes: It explains the separation and asks for no work; the separate children and headings carry it. (source: "Reporting them separately stops one axis from masking the other.")
- When to use the skill: It says what starts a run, before the process. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | review lead | small | low | `pinned`, `unresolved`, `diffEmpty` |
| `CodeReview/FindSpec` | review lead | small | low | `specFound`, `specNotFound`, `trackerDown` |
| `CodeReview/ReadSpec` | review lead | small | low | `specRead`, `specUnreadable`, `trackerDown` |
| `CodeReview/FindStandards` | review lead | small | low | `standardsListed`, `noStandards` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `standardsFindings`, `standardsClean`, `standardsUnreviewed` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `specFindings`, `specClean`, `specUnreviewed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1725 lines of JSON; 2 process(es), 19 leaves (6 agent), 23 states with composites;
- library: 63 generated files, 9873 lines; 31 generated paths.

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
  CodeReview->>CodeReview_agent: Pin (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, changedFiles, commits, diffCommand, problem
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: again: Pin —failed→ PinStopped
  Note over CodeReview: again: AskFixedPoint —pointed→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, fixedPoint, repo, sentFindSpec, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, acceptedSpecNote, axes, sentFindSpec, sentReadSpec, specKind, specNote, specSource
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadSpec (spec.md, repo, sentReadSpec, specSource, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, ReadSpec_rounds, acceptedSpecNote, axes, sentFindSpec, sentReadSpec, specNote
  Note over CodeReview: again: FindSpec —trackerDown→ AskSpec
  Note over CodeReview: again: FindSpec —failed→ FindSpecStopped
  Note over CodeReview: again: FindSpecStopped —findSpecStopped→ AskSpec
  Note over CodeReview: again: ReadSpec —specUnreadable→ AskSpec
  Note over CodeReview: again: ReadSpec —trackerDown→ AskSpec
  Note over CodeReview: again: ReadSpec —failed→ ReadSpecStopped
  Note over CodeReview: again: ReadSpecStopped —readSpecStopped→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedFiles, standardsFiles, standardsNote
  loop each item of vars.axes
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, specSource, spec, maxWords)
      AxisReview->>AxisReview_agent: ReviewStandards (findings.md, commits, diffCommand, maxWords, repo, sentReviewStandards, standardsFiles)
      AxisReview_agent-->>AxisReview: findings.md, ReviewStandards_rounds, obstacle, sentReviewSpec, sentReviewStandards, total, worst
      AxisReview->>AxisReview_agent: ReviewSpec (findings.md, commits, diffCommand, maxWords, repo, sentReviewSpec, spec, specSource)
      AxisReview_agent-->>AxisReview: findings.md, ReviewSpec_rounds, obstacle, sentReviewSpec, sentReviewStandards, total, worst
      AxisReview->>Shared: Publish writes axes/*.md
      AxisReview->>Shared: Publish writes axes/*-summary.md
      Note over AxisReview: again: ReviewStandards —standardsClean→ Publish
      Note over AxisReview: again: ReviewStandards —failed→ EndAxisUnreported
      Note over AxisReview: again: ReviewSpec —specFindings→ Publish
      Note over AxisReview: again: ReviewSpec —specClean→ Publish
      Note over AxisReview: again: ReviewSpec —checkFailed→ EndAxisUnreported
      Note over AxisReview: again: ReviewSpec —failed→ EndAxisUnreported
    AxisReview-->>-CodeReview: axisUnreported | axisReported (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads axes/spec-summary.md
  Shared-->>CodeReview: Aggregate reads axes/spec.md
  Shared-->>CodeReview: Aggregate reads axes/standards-summary.md
  Shared-->>CodeReview: Aggregate reads axes/standards.md
  Shared-->>CodeReview: AnyReport reads axes/spec.md
  Shared-->>CodeReview: AnyReport reads axes/standards.md
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: SpecSource —specRead→ FindStandards
  Note over CodeReview: again: FindStandards —noStandards→ Review
  Note over CodeReview: again: FindStandards —failed→ FindStandardsStopped
  Note over CodeReview: again: Review —childFailed→ AnyReport
  Note over CodeReview: again: FindStandardsStopped —findStandardsStopped→ Review
  Note over CodeReview: again: AnyReport —someReported→ Aggregate
```

