# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2531 lines) into 74 files (15227 lines). 39 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 16 pairs, 6 covering routes; CodeReview 69 pairs, 26 covering routes; 18 ms)
cases: ok (34 table leaves, 7515 cases, 35 from cases.json; 1424 ms)
  paths-needed: 25 crossings, 25 covered, 0 no path checks; keep 2 of 38 paths: real-reviewed, summarize-stopped
  branches: 15 decision branches, 15 taken by a path
PASS       all-back-axis-missing-complete-reviewed (reviewed)
PASS       ask-point-named-asked-again (reviewed)
PASS       ask-point-named (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-declined (reviewed)
PASS       axis-review-end-no-report-no-report-elsewhere (reviewed)
PASS       axis-review-has-report-no-report-elsewhere (reviewed)
PASS       axis-review-spec-review-no-report-elsewhere (reviewed)
PASS       axis-review-spec-review-revise (reviewed)
PASS       axis-review-standards-review-revise (reviewed)
PASS       fetch-issue-failed (reviewed)
PASS       fetch-issue-no-reference (reviewed)
PASS       fetch-issue-not-fetched (reviewed)
PASS       fetch-issue-stopped (reviewed)
PASS       find-standards-failed (workStopped)
PASS       find-standards-none-documented (reviewed)
PASS       find-standards-stopped (workStopped)
PASS       fixed-point-rejected (fixedPointRejected)
PASS       incomplete (incomplete)
PASS       look-in-repo-failed (workStopped)
PASS       look-in-repo-revised (reviewed)
PASS       look-in-repo-spec-in-repo-sets (reviewed)
PASS       look-in-repo-stopped (workStopped)
PASS       no-fixed-point (noFixedPoint)
PASS       pin-point-diff-empty (fixedPointRejected)
PASS       pin-point-failed (workStopped)
PASS       pin-point-revised (reviewed)
PASS       read-answer-failed (workStopped)
PASS       read-answer-readable (reviewed)
PASS       read-answer-revised (reviewed)
PASS       read-answer-stopped (workStopped)
PASS       reviewed (reviewed)
PASS       spec-asks-bound-asked-again (reviewed)
PASS       spec-asks-bound (reviewed)
PASS       summarize-failed (workStopped)
PASS       summarize-stopped (workStopped)
PASS       work-stopped (workStopped)
  unproved  AxisReview: 3 of 16 pair(s) no path's trace takes, each on a covering route: SpecReview:failed, StandardsReview:checkFailed, SpecReview:checkFailed
  unproved  CodeReview: 6 of 69 pair(s) no path's trace takes, each on a covering route: Pin/AskPoint:deadlinePassed, Pin/AskPointLate:noFixedPoint, FindSpec/AskSpec:deadlinePassed, FindSpec/AskSpecLate:specUnanswered, Review/ReviewAxes:childFailed, Review/ReviewAxesChildFailed:reviewAxesChildFailed
(the paths a deadline ends, the timers shortened:)
PASS       ask-point-deadline-passed (noFixedPoint)
PASS       ask-spec-late-spec-unanswered (reviewed)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `ask-spec-late-spec-unanswered`, `ask-point-deadline-passed`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   CodeReview/ReviewAxesChildFailed: no generated path sends reviewAxesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   CodeReview/AskPoint: noPoint → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/Tell: told → the end workStopped: sent as workStopped
EVENT   CodeReview/AskPointLate: pointUnanswered → the end noFixedPoint: sent as noFixedPoint
EVENT   AxisReview/StandardsReview: couldNotReview → the end noReport: sent as noReport
EVENT   AxisReview/SpecReview: couldNotReview → the end noReport: sent as noReport
EVENT   AxisReview/HasReport: reportBlank → the end noReport: sent as noReport
```

## Acceptance criteria nothing proves

- `CodeReview/Summarize`: The counts are those of the reports.
- `AxisReview/StandardsReview`: Each documented breach cites its standard, each smell quotes its hunk as a judgement call, in under 400 words.
- `AxisReview/SpecReview`: Each finding quotes the spec line it is about, in under 400 words.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 0 | 0 |
| 1 | results | 2 | 0 | 0 |
| 1 | words | 3 | 0 | 0 |
| 2 | bounds | 0 | 0 | 0 |
| 2 | results | 0 | 0 | 0 |
| 2 | words | 0 | 0 | 0 |

Sent to the writer:

- medium `CodeReview/LookInRepo`: When the path the user passed cannot be read but a file under docs/, specs/ or .scratch/ matches, LookInRepo returns specInRepo with only specSource; it has no specNote output, and report.md does not name the spec used. The diff is then held to a different spec and the user is never told their path was not read. (it says: "A path the user passed as an argument.") Suggested: Give LookInRepo a specNote output that must say the passed path could not be read, on specInRepo and on notFound, added to the note already there so that it reaches report.md.
- medium `CodeReview/Tell`: When Summarize gives no result after the reviews, stopped.md joins the raw reports with no ## Standards or ## Spec headings and no "not reviewed" or "no spec available" mark for a blank one, so the user cannot tell which axis a lone report belongs to. The specNote and uncommitted-changes lines, which only Present writes, are also lost. (it says: "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned.") Suggested: Have Tell write each report under its own heading, mark a missing or skipped axis, and include the uncommitted and specNote lines when they are set.
- low `CodeReview/Brief`: If FetchIssue writes spec.md and then gives up (for example, its headings fail the check three times, or it fails after writing), the run goes on to LookInRepo or AskSpec and the file is never cleared. Where that file is kept, Brief puts its contents into spec-prompt.md in place of "Read the spec at that path", so the Spec sub-agent reviews against the rejected fetch while the prompt names another spec. (it says: "The path or fetched contents of the spec.") Suggested: Embed spec.md only when specSource names the fetched issues (for example, spec.md has a heading for its first reference); otherwise tell the sub-agent to read the path.
- high `CodeReview/LookInRepo`: When the path the user passed cannot be read (a typo, say) but a file in docs/, specs/ or .scratch/ matches, LookInRepo returns specInRepo, which carries no searchNote and no specNote. The Spec axis then reviews against another document, and report.md neither says the passed path was unreadable nor names the spec used. When nothing is found, the fact stays in searchNote, which appears only in the AskSpec question and never in report.md. (it says: "A path the user passed as an argument.") Suggested: Have LookInRepo record an unreadable specPath in specNote on both specInRepo and notFound (keeping what FetchIssue already put there), and have Present name specSource in report.md.
- medium `CodeReview/Tell`: When Summarize gives no result, stopped.md appends the returned reports one after the other with no `## Standards` or `## Spec` heading and no mark for a missing or skipped axis, so with one report the user cannot tell which axis it is. It also drops specNote, so an issue that could not be fetched or an unreadable spec path is never told on any stopped route, and it drops the note that uncommitted changes were not reviewed. (it says: "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned.") Suggested: In Tell's write, put each report under its own heading, marked as not reviewed or "no spec available" where that applies, and include specNote and the uncommitted-changes line.
- medium `CodeReview/LookInRepo`: When the path the user passed cannot be read, LookInRepo can say so only in searchNote, and only with notFound. If another file in docs/, specs/ or .scratch/ matches (specInRepo), the Spec axis is held to that file, and report.md neither says the passed path was unreadable nor names the spec used. After notFound followed by "no spec", report.md says "no spec available" and also drops the note about the passed path. (it says: "A path the user passed as an argument.") Suggested: Have LookInRepo add the unreadable passed path to specNote on both specInRepo and notFound, keeping what specNote already holds, so report.md carries it.
- medium `CodeReview/Brief`: Brief pastes spec.md into the Spec prompt whenever it is not blank, whatever specSource names. If FetchIssue wrote spec.md but then failed or was refused to the end (e.g. headings that do not match), FetchIssueStopped goes on to LookInRepo and nothing clears the file. The Spec sub-agent is then given the rejected fetch under the name of the spec the user passed or answered with, and never reads the user's file. (it says: "A path the user passed as an argument.") Suggested: Use spec.md's contents only when specSource came from a successful fetch (e.g. FetchIssueStopped empties spec.md, or the fetch sets a flag that Brief tests).
- low `CodeReview/Tell`: When Summarize stops, stopped.md hands the user both reports but leaves out specNote and the line about uncommitted changes. The user then reads a Spec report without learning that the referenced issue could not be fetched, or that uncommitted work was not reviewed. Suggested: Have Tell write specNote and, when uncommitted is true, the uncommitted-changes line into stopped.md, treating both as optional for stops that happen before they are set.

## Findings

- untested `cover:CodeReview/ReviewAxesChildFailed`: no generated path sends reviewAxesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- contested `merged-event:CodeReview.ends.noFixedPoint`: AskPoint end noFixedPoint both when the deadline passes and when the person declines: the end cannot tell them apart; give each its own end or record which in a cell The writer's reason: The end does tell them apart: AskPoint sets pointReply to declined or unanswered, with its own problem text, and the end gives both cells. What the user does next is the same, so the owner's one end for no fixed point stays one.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `incomplete` | `incomplete` | the shortest route to the end `incomplete` |
| `fixed-point-rejected` | `fixedPointRejected` | the shortest route to the end `fixedPointRejected` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `spec-asks-bound` | `reviewed` | loop `specAsks` taken 1 time(s), then `stillUnreadable` |
| `ask-point-named` | `reviewed` | `AskPoint` sends `named` back to `PinPoint` once |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `ask-spec-spec-declined` | `reviewed` | `AskSpec` sends `specDeclined` back to `FindStandards` once |
| `read-answer-readable` | `reviewed` | `ReadAnswer` sends `readable` back to `FindStandards` once |
| `ask-spec-late-spec-unanswered` | `reviewed` | `AskSpecLate` sends `specUnanswered` back to `FindStandards` once |
| `fetch-issue-stopped` | `reviewed` | `FetchIssueStopped` sends `fetchIssueStopped` back to `LookInRepo` once |
| `look-in-repo-stopped` | `workStopped` | `LookInRepoStopped` sends `lookInRepoStopped` back to `Tell` once |
| `read-answer-stopped` | `workStopped` | `ReadAnswerStopped` sends `readAnswerStopped` back to `Tell` once |
| `find-standards-stopped` | `workStopped` | `FindStandardsStopped` sends `findStandardsStopped` back to `Tell` once |
| `summarize-stopped` | `workStopped` | `SummarizeStopped` sends `summarizeStopped` back to `Tell` once |
| `pin-point-revised` | `reviewed` | the check sends a malformed answer back once: `PinPoint`, `FetchIssue`, `FindStandards`, `Summarize` |
| `look-in-repo-revised` | `reviewed` | the check sends a malformed answer back once: `LookInRepo` |
| `read-answer-revised` | `reviewed` | the check sends a malformed answer back once: `ReadAnswer` |
| `ask-point-deadline-passed` | `noFixedPoint` | `AskPoint`'s deadline passes: `deadlinePassed` |
| `pin-point-diff-empty` | `fixedPointRejected` | `PinPoint` sends `diffEmpty` |
| `pin-point-failed` | `workStopped` | `PinPoint` sends `failed` |
| `fetch-issue-not-fetched` | `reviewed` | `FetchIssue` sends `notFetched` |
| `fetch-issue-no-reference` | `reviewed` | `FetchIssue` sends `noReference` |
| `fetch-issue-failed` | `reviewed` | `FetchIssue` sends `failed` |
| `look-in-repo-failed` | `workStopped` | `LookInRepo` sends `failed` |
| `read-answer-failed` | `workStopped` | `ReadAnswer` sends `failed` |
| `find-standards-none-documented` | `reviewed` | `FindStandards` sends `noneDocumented` |
| `find-standards-failed` | `workStopped` | `FindStandards` sends `failed` |
| `summarize-failed` | `workStopped` | `Summarize` sends `failed` |
| `look-in-repo-spec-in-repo-sets` | `reviewed` | `LookInRepo` sets `specNote` where `outputs.passedPath == "unreadable"` |
| `all-back-axis-missing-complete-reviewed` | `reviewed` | `AllBack` sends `axisMissing`, then `Complete` sends `reviewed` |
| `axis-review-spec-review-no-report-elsewhere` | `reviewed` | one AxisReview: `SpecReview` sends `noReport`, on the route of `all-back-axis-missing-complete-reviewed` |
| `axis-review-has-report-no-report-elsewhere` | `reviewed` | one AxisReview: `HasReport` sends `noReport`, on the route of `all-back-axis-missing-complete-reviewed` |
| `axis-review-end-no-report-no-report-elsewhere` | `reviewed` | one AxisReview: `EndNoReport` sends `noReport`, on the route of `all-back-axis-missing-complete-reviewed` |
| `axis-review-standards-review-revise` | `reviewed` | one AxisReview: the check sends `StandardsReview`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-spec-review-revise` | `reviewed` | one AxisReview: the check sends `SpecReview`'s malformed answer back once, on the route of `reviewed` |
| `spec-asks-bound-asked-again` | `reviewed` | loop `specAsks` taken 1 time(s), then `stillUnreadable`; asked again first (a needed answer left blank): `AskSpec` (speculative) |
| `ask-point-named-asked-again` | `reviewed` | `AskPoint` sends `named` back to `PinPoint` once; asked again first (a needed answer left blank): `AskPoint` (speculative) |

Notes:
- path look-in-repo-spec-in-repo-sets-2 dropped: not realizable by the generated data (LookInRepo sends revise, not specInRepo)
- path look-in-repo-not-found-sets-2 dropped: not realizable by the generated data (LookInRepo sends revise, not notFound)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The user asks for a review since `mian`, a branch that does not exist, or since a commit with no changes after it. Does the run end there, or does it ask the user for another fixed point? | The run ends there, before any sub-agent starts, and tells the user whether the ref was bad or the diff empty. The user starts again with another fixed point. The text says: "A bad ref or empty diff should fail here, not inside two parallel sub-agents." Asking for a fixed point is only prescribed when none was given. | fact | PinPoint: refNotFound and diffEmpty lead to the end fixedPointRejected, whose output problem says which. |
| `i2` | The user asks to review work in progress, and some or all of it is not committed yet. The diff command sees only commits. Are the uncommitted changes reviewed? | No. The text fixes the scope: "Two-axis review of the diff between `HEAD` and a fixed point", using `git diff <fixed-point>...HEAD`. "Work-in-progress changes" therefore means work committed so far. If nothing is committed since the fixed point, it fails as an empty diff. As practice (not text), if there are uncommitted changes, tell the user in one line that they were not reviewed. | fact | PinPoint returns uncommitted; Present writes one line that such changes were not reviewed. |
| `i3` | No issue tracker was provided to the run. After telling the user to run the setup, does the run stop, or does it carry on with the review? | Carry on. Tell the user to run `/setup-matt-pocock-skills`, skip fetching issue references, and look for the spec in the remaining places (passed path, spec folders, then ask). The Standards axis does not need a tracker, and the Spec axis has other sources. | assume | Tracker sets setupNote, which every end gives; TrackerRoute sends the search to LookInRepo without fetching. |
| `i4` | A commit says `Closes #45`, but issue 45 cannot be fetched (no access, or it was deleted). Does the run stop, or move on to the next place to look for the spec? | This is practice, not text. Move on to the next place in the order, and ask the user only if none gives a spec. Tell the user that the referenced issue could not be fetched, so they know the spec used may not be that issue. | fact | FetchIssue.notFetched leads to LookInRepo; specNote is shown by AskSpec and by Present. |
| `i5` | The run asks the user where the spec is, and the user answers with a path that does not exist or cannot be read. Is the user asked again, and how many times? | Say the path could not be read and ask once more. If there is still no readable spec, continue without one: skip the Spec sub-agent and report "no spec available", noting that the given path was unreadable. This allows a typo to be fixed without looping. | assume | ReadAnswer.unreadable goes back to AskSpec once (loop specAsks), then stillUnreadable goes on without a spec; specNote says so in the report. |
| `i6` | The run asks the user for the fixed point or for the spec, and no answer comes. What happens in each case? | Without a fixed point, the run ends with no review, because there is nothing to diff. Without an answer about the spec, it continues as if there were none: only Standards is reviewed and the report says "no spec available". | assume | AskPoint.noPoint and pointUnanswered lead to the end noFixedPoint; AskSpec.specDeclined and specUnanswered go on with an empty specSource. |
| `i7` | One of the two sub-agents crashes or returns nothing, while the other returns a good report. Is the failed one repeated, and can the run still end with one report? | Repeat the failed sub-agent once with a fresh context. If it fails again, present the good report and mark the other axis as not reviewed, never as passed or as having zero findings. The run is reported as incomplete. | assume | AllBack.axisMissing goes back to ReviewAxes once (loop repeats, skipIf spares the axis that reported); axisUnreviewed leads to a report marking the axis and to the end incomplete. |
| `i8` | A sub-agent returns a report that breaks its brief, for example findings that do not quote a spec line or cite a standard. Is it sent back, or presented as it is? | Present it as it came, at most lightly cleaned: "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned." The text calls for no checking or send-back step. Repeat only a missing or empty report. | fact | Collect and Present copy the reports word for word; HasReport asks only that a report is not blank, and a blank one is repeated in a fresh context, never sent back. |

## Outside systems and their fakes

- repository: The git repository under review. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- tracker: The issue tracker the commits refer to. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- A decline and a day of silence about the fixed point share the end noFixedPoint: The end does tell them apart: AskPoint sets pointReply to declined or unanswered, with its own problem text, and the end gives both cells. What the user does next is the same, so the owner's one end for no fixed point stays one. (source: "If they didn't specify one, ask for it.")

## Assumptions and ambiguities

- A question to the user that stays unanswered for one day counts as no answer: The owner said what silence leads to, not how long it lasts. (source: "If they didn't specify one, ask for it.")
- The reports are copied word for word by code; the lead only counts the findings and names the worst of each axis: The source allows verbatim, and so nothing is merged or reranked. (source: "verbatim or lightly cleaned")
- When an agent of the lead's own cannot work, the run writes stopped.md and ends workStopped: The source is silent; the user must not wait for nothing.
- A sub-agent whose answer leaves out the report field or names no outcome is asked once to hand its answer in properly: That is the form of the answer, not the review: a blank report is still never sent back, and a sub-agent that failed, gave none or gave a blank one is repeated once in a fresh context, as the owner said. (source: "aggregate the reports they return")

## Out of scope

- The section on why there are two axes, as a step: It explains the separation; the parallel sub-agents and the unmerged report carry it. (source: "A change can pass one axis and fail the other:")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/PinPoint` | review lead | small | low | `pinned`, `refNotFound`, `diffEmpty` |
| `CodeReview/FetchIssue` | review lead | normal | medium | `fetched`, `notFetched`, `noReference` |
| `CodeReview/LookInRepo` | review lead | small | low | `specInRepo`, `notFound` |
| `CodeReview/ReadAnswer` | review lead | small | low | `readable`, `unreadable` |
| `CodeReview/FindStandards` | review lead | small | low | `listed`, `noneDocumented` |
| `CodeReview/Summarize` | review lead | small | low | `summarized` |
| `AxisReview/StandardsReview` | standards reviewer | normal | medium | `reviewDone`, `couldNotReview` |
| `AxisReview/SpecReview` | spec reviewer | normal | medium | `reviewDone`, `couldNotReview` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2531 lines of JSON; 2 process(es), 34 leaves (8 agent), 40 states with composites;
- library: 74 generated files, 15227 lines; 39 generated paths.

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
  Note over CodeReview: Pin
  CodeReview->>CodeReview_agent: PinPoint (point, repo)
  CodeReview_agent-->>CodeReview: PinPoint_rounds, changedFiles, commits, diffCommand, problem, uncommitted
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: Tracker —notProvided→ PointGiven
  Note over CodeReview: again: PinPoint —diffEmpty→ EndFixedPointRejected
  Note over CodeReview: again: PinPoint —failed→ PinPointStopped
  Note over CodeReview: again: AskPoint —named→ PinPoint
  Note over CodeReview: FindSpec
  CodeReview->>CodeReview_agent: FetchIssue (spec.md, commits, point, repo, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FetchIssue_rounds, specFetched, specNote, specSource
  CodeReview->>CodeReview_agent: LookInRepo (commits, repo, specNote, specPath)
  CodeReview_agent-->>CodeReview: LookInRepo_rounds, passedPath, searchNote, specNote, specSource
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadAnswer (repo, specAnswer, specAsks, specNote)
  CodeReview_agent-->>CodeReview: ReadAnswer_rounds, specAsks, specNote, specOpening, specSource
  Note over CodeReview: again: FetchIssue —notFetched→ LookInRepo
  Note over CodeReview: again: FetchIssue —noReference→ LookInRepo
  Note over CodeReview: again: FetchIssue —failed→ FetchIssueStopped
  Note over CodeReview: again: LookInRepo —failed→ LookInRepoStopped
  Note over CodeReview: again: FetchIssueStopped —fetchIssueStopped→ LookInRepo
  Note over CodeReview: again: ReadAnswer —unreadable→ AskSpec
  Note over CodeReview: again: ReadAnswer —failed→ ReadAnswerStopped
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedGuides, standardsSources
  Note over CodeReview: Review
  Shared-->>CodeReview: ReviewAxes reads reports/*.md
  loop each item of vars.axes
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, prompt)
      AxisReview->>AxisReview_agent: StandardsReview (prompt, repo)
      AxisReview_agent-->>AxisReview: StandardsReview_rounds, report
      AxisReview->>AxisReview_agent: SpecReview (prompt, repo)
      AxisReview_agent-->>AxisReview: SpecReview_rounds, report
      AxisReview->>Shared: Publish writes reports/*.md
      Note over AxisReview: again: StandardsReview —failed→ EndNoReport
      Note over AxisReview: again: SpecReview —reviewDone→ HasReport
      Note over AxisReview: again: SpecReview —checkFailed→ EndNoReport
      Note over AxisReview: again: SpecReview —failed→ EndNoReport
    AxisReview-->>-CodeReview: noReport | reported (ReviewAxes joins)
  end
  Shared-->>CodeReview: Collect reads reports/spec.md
  Shared-->>CodeReview: Collect reads reports/standards.md
  Note over CodeReview: again: ReviewAxes —reportMissing→ Collect
  Note over CodeReview: again: ReviewAxesChildFailed —reviewAxesChildFailed→ Collect
  Note over CodeReview: again: AllBack —axisMissing→ ReviewAxes
  Note over CodeReview: Report
  CodeReview->>CodeReview_agent: Summarize (spec-report.md, standards-report.md)
  CodeReview_agent-->>CodeReview: Summarize_rounds, specFindings, specWorst, standardsFindings, standardsWorst
  Note over CodeReview: again: Summarize —failed→ SummarizeStopped
  Note over CodeReview: again: FindSpec —specInRepo→ FindStandards
  Note over CodeReview: again: FindSpec —noSpec→ FindStandards
  Note over CodeReview: again: FindSpec —specDeclined→ FindStandards
  Note over CodeReview: again: FindSpec —readable→ FindStandards
  Note over CodeReview: again: FindSpec —stillUnreadable→ FindStandards
  Note over CodeReview: again: FindSpec —specUnanswered→ FindStandards
  Note over CodeReview: again: FindSpec —lookInRepoStopped→ Tell
  Note over CodeReview: again: FindSpec —readAnswerStopped→ Tell
  Note over CodeReview: again: FindStandards —noneDocumented→ Review
  Note over CodeReview: again: FindStandards —failed→ FindStandardsStopped
  Note over CodeReview: again: Review —axisUnreviewed→ Report
  Note over CodeReview: again: FindStandardsStopped —findStandardsStopped→ Tell
  Note over CodeReview: again: Report —summarizeStopped→ Tell
```

