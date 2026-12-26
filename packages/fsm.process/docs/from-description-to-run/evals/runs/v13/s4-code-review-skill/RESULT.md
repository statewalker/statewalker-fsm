# RESULT

The code-review skill, formalized as the process `CodeReview` with the child process `AxisReview` (`processes/CodeReview/`, `processes/AxisReview/`, `processes/cases.json`). The stage-by-stage mapping is in `MAPPING.md`. The static check found **no error** (`verified`: true), with 2 warnings. No stage failed, and no check was contested.

## The check's summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: ok, 2 warning(s) (2 processes, 24/24 states reached, 11 ends witnessed; 18 table leaves, 2992 cases; 24 reads checked)
  time: validate 47 ms, reach 4 ms, triggers 226 ms, dataflow 19 ms, paths 12764 ms; total 13179 ms (engine load 119 ms)
  warnings: 2 DATA READ BEFORE WRITE
warn  DATA  READ BEFORE WRITE CodeReview/FindSpec commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:trackerFound PinFixedPoint:specified CaptureDiff:captured CheckDiff:pinned)
warn  DATA  READ BEFORE WRITE CodeReview/ReviewAxes commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:trackerFound PinFixedPoint:specified CaptureDiff:captured CheckDiff:pinned FindSpec:found FindStandards:listed)
paths: 9 generated for CodeReview (9 pass, 0 fail), 0 not generated; ends 3/3, decision branches 16/16; rows written to 2 stand-in file(s)
  PASS paths/gen-setupNeeded.json  end setupNeeded (setupNeeded, 2 steps, 0 answers)
  PASS paths/gen-notReviewed-1.json  end notReviewed (notReviewed, 4 steps, 0 answers)
  PASS paths/gen-reported-1.json  end reported (reported, 10 steps, 0 answers)
  PASS paths/gen-reported-2.json  loop FetchSpec:unreadable AskSpec:placeGiven (reported, 13 steps, 2 answers)
  PASS paths/gen-notReviewed-2.json  loop AskFixedPoint:reask (notReviewed, 4 steps, 2 answers)
  PASS paths/gen-reported-3.json  loop AskSpec:reask (reported, 12 steps, 2 answers)
  PASS paths/gen-notReviewed-3.json  branch AskFixedPoint:given (notReviewed, 5 steps, 1 answers)
  PASS paths/gen-reported-4.json  branch AskSpec:declined (reported, 11 steps, 1 answers)
  PASS paths/gen-reported-5.json  branch FetchSpec:fetched (reported, 12 steps, 1 answers)

check.sh out (default layers, every path): exit 0
validate: ok; build: ok
routes: ok (AxisReview 13 pairs, 6 covering routes; CodeReview 53 pairs, 22 covering routes; 14 ms)
cases: ok (18 table leaves, 2992 cases, 7 from cases.json; 296 ms)
  paths-needed: 15 crossings, 6 covered, 9 no path checks; keep 2 of 10 paths: gen-reported-2, reported
  NEEDED      AxisReview: file report.md (StandardsReview, SpecReview → ReviewPublish): no path checks it where it is used
  NEEDED      CodeReview: var diffCommand (CaptureDiff → FindSpec, ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var commits (CaptureDiff → FindSpec, ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var specStatus (FindSpec, AskSpec, FetchSpec → AskSpec, ReviewAxes, ReviewCollect, Aggregate): no path checks it where it is used
  NEEDED      CodeReview: var spec (FindSpec, FetchSpec → ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var specPlace (AskSpec → FetchSpec): no path checks it where it is used
  NEEDED      CodeReview: var standardsFiles (FindStandards → ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (ReviewAxes → AxisReview/ReviewRoute, AxisReview/ReviewPublish): no path checks it where it is used
  NEEDED      CodeReview: parameter reportWordLimit of AxisReview (ReviewAxes → AxisReview/StandardsReview, AxisReview/SpecReview): no path checks it where it is used
  branches: 4 decision branches, 2 taken by a path
  BRANCH      AxisReview/ReviewRoute:standardsAxis: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AxisReview/ReviewRoute:specAxis: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       gen-notReviewed-1 (notReviewed)
PASS       gen-notReviewed-2 (notReviewed)
PASS       gen-notReviewed-3 (notReviewed)
PASS       gen-reported-1 (reported)
PASS       gen-reported-2 (reported)
PASS       gen-reported-3 (reported)
PASS       gen-reported-4 (reported)
PASS       gen-reported-5 (reported)
PASS       gen-setupNeeded (setupNeeded)
PASS       reported (reported)
  unproved  AxisReview: 8 of 13 pair(s) no path's trace takes, each on a covering route: StandardsReview:revise, StandardsReview:failed, StandardsReview:timedOut, SpecReview:revise, SpecReview:failed, SpecReview:timedOut, StandardsReview:checkFailed, SpecReview:checkFailed
  unproved  CodeReview: 29 of 53 pair(s) no path's trace takes, each on a covering route: Pin/CheckTracker:revise, Pin/CheckTracker:failed, Pin/CheckTracker:timedOut, Pin/FixedPointPinning/PinFixedPoint:revise, Pin/FixedPointPinning/PinFixedPoint:failed, Pin/FixedPointPinning/PinFixedPoint:timedOut, Pin/FixedPointPinning/CaptureDiff:revise, Pin/FixedPointPinning/CaptureDiff:failed, Pin/FixedPointPinning/CaptureDiff:timedOut, Pin/CheckTracker:checkFailed, Pin/FixedPointPinning/PinFixedPoint:checkFailed, Review/IdentifySpec/FindSpec:revise …
```

## Verification

```
static: ok, 2 warning(s) (2 processes, 24/24 states reached, 11 ends witnessed; 18 table leaves, 2992 cases; 24 reads checked)
warn  DATA  READ BEFORE WRITE CodeReview/FindSpec commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:trackerFound PinFixedPoint:specified CaptureDiff:captured CheckDiff:pinned)
warn  DATA  READ BEFORE WRITE CodeReview/ReviewAxes commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:trackerFound PinFixedPoint:specified CaptureDiff:captured CheckDiff:pinned FindSpec:found FindStandards:listed)
paths: 9 generated for CodeReview (9 pass, 0 fail), 0 not generated; ends 3/3, decision branches 16/16; rows written to 2 stand-in file(s)
  PASS paths/gen-setupNeeded.json  end setupNeeded (setupNeeded, 2 steps, 0 answers)
  PASS paths/gen-notReviewed-1.json  end notReviewed (notReviewed, 4 steps, 0 answers)
  PASS paths/gen-reported-1.json  end reported (reported, 10 steps, 0 answers)
  PASS paths/gen-reported-2.json  loop FetchSpec:unreadable AskSpec:placeGiven (reported, 13 steps, 2 answers)
  PASS paths/gen-notReviewed-2.json  loop AskFixedPoint:reask (notReviewed, 4 steps, 2 answers)
  PASS paths/gen-reported-3.json  loop AskSpec:reask (reported, 12 steps, 2 answers)
  PASS paths/gen-notReviewed-3.json  branch AskFixedPoint:given (notReviewed, 5 steps, 1 answers)
  PASS paths/gen-reported-4.json  branch AskSpec:declined (reported, 11 steps, 1 answers)
  PASS paths/gen-reported-5.json  branch FetchSpec:fetched (reported, 12 steps, 1 answers)
```

This proves that every state and end is reachable from the start (each with a witness), every trigger is deterministic and able to produce the events its transitions need, every read is written on the way in (apart from the two `warn` lines above), and each generated path runs to its end. The generated paths (`paths/gen-*.json`, the `paths:` lines) were written by the check's generator, not by an agent. The work folder also holds `paths/reported.json`, which is not among the generated ones; the default run passes it (`PASS       reported (reported)`), and the files read for this report do not say who wrote it.

The two warnings concern `commits` in `CodeReview/FindSpec` and `CodeReview/ReviewAxes`: it is written only conditionally (when the fixed point resolves and the diff is non-empty) and read without a guard. By the warning's route, the states that read it follow `CheckDiff`'s `pinned`; the check does not prove that `commits` is set there.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## What is unproved

- What a real agent writes: all runs used the scripted stand-ins (`processes/*/scripted/`).
- Among the lines of the summary that name what no path checks or takes:

```
  paths-needed: 15 crossings, 6 covered, 9 no path checks; keep 2 of 10 paths: gen-reported-2, reported
  NEEDED      AxisReview: file report.md (StandardsReview, SpecReview → ReviewPublish): no path checks it where it is used
  NEEDED      CodeReview: var diffCommand (CaptureDiff → FindSpec, ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var commits (CaptureDiff → FindSpec, ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var specStatus (FindSpec, AskSpec, FetchSpec → AskSpec, ReviewAxes, ReviewCollect, Aggregate): no path checks it where it is used
  NEEDED      CodeReview: var spec (FindSpec, FetchSpec → ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var specPlace (AskSpec → FetchSpec): no path checks it where it is used
  NEEDED      CodeReview: var standardsFiles (FindStandards → ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (ReviewAxes → AxisReview/ReviewRoute, AxisReview/ReviewPublish): no path checks it where it is used
  NEEDED      CodeReview: parameter reportWordLimit of AxisReview (ReviewAxes → AxisReview/StandardsReview, AxisReview/SpecReview): no path checks it where it is used
  branches: 4 decision branches, 2 taken by a path
  BRANCH      AxisReview/ReviewRoute:standardsAxis: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AxisReview/ReviewRoute:specAxis: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  unproved  AxisReview: 8 of 13 pair(s) no path's trace takes, each on a covering route: StandardsReview:revise, StandardsReview:failed, StandardsReview:timedOut, SpecReview:revise, SpecReview:failed, SpecReview:timedOut, StandardsReview:checkFailed, SpecReview:checkFailed
  unproved  CodeReview: 29 of 53 pair(s) no path's trace takes, each on a covering route: Pin/CheckTracker:revise, Pin/CheckTracker:failed, Pin/CheckTracker:timedOut, Pin/FixedPointPinning/PinFixedPoint:revise, Pin/FixedPointPinning/PinFixedPoint:failed, Pin/FixedPointPinning/PinFixedPoint:timedOut, Pin/FixedPointPinning/CaptureDiff:revise, Pin/FixedPointPinning/CaptureDiff:failed, Pin/FixedPointPinning/CaptureDiff:timedOut, Pin/CheckTracker:checkFailed, Pin/FixedPointPinning/PinFixedPoint:checkFailed, Review/IdentifySpec/FindSpec:revise …
```

## Assumptions

Each `assume` answer below is an assumption of this result, with its reason in the answer. There are four: the tracker doc's location, stopping at `setupNeeded`, going on after a declined spec question, and fetching the given spec first. In the last two, the answer differs from the model's recommendation (`End as notReviewed, the reason naming the declined question`; `Hand it to the Spec sub-agent as given`).

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `outside:tracker-doc` | Where does the run find the tracker doc, whose presence also shows that the issue tracker was provided? | A path given by a parameter, defaulting to docs/agents/issue-tracker.md in the repository. The text names no location ("the workflow in the tracker doc"; "The issue tracker should have been provided to you"); a default path with an override fits both the usual setup and a tracker doc provided from elsewhere. | assume | expert |
| `states:next:TellSetup` | When the issue tracker was not provided, does the review stop after telling the user to run the setup, or does it go on without the tracker? | Stop: end as setupNeeded, and the user starts the review again after the setup. The text says only "If not, tell the user to run `/setup-matt-pocock-skills`"; it treats the tracker as a precondition, and going on without it could silently miss the spec referenced in the commits. | assume | expert |
| `states:decline-after:AskSpec` | What happens when the user declines the question about the spec, saying neither where it is nor that there isn't one? | Go on as if there were no spec: the Standards review runs and the report notes "no spec available". The text covers only the user saying there isn't one, but step 4 says "If the spec is missing, skip the Spec sub-agent and note this in the final report", and the Standards axis is independent of the spec, so an unanswered question should not cost the user that review. | assume | expert |
| `states:next:AskSpec` | When the user says where the spec is, is that place handed to the Spec sub-agent as given, or is the spec fetched and checked first? | Fetch it first, and ask the user again when it cannot be read. Step 4 gives the sub-agent "The path or fetched contents of the spec", so for a file path it is enough to check that it is readable and pass the path, while an issue reference is fetched through the tracker workflow and its contents passed. The text does not state the check or the second question; they follow the step 1 principle that bad input "should fail here, not inside two parallel sub-agents". When asked again, the user can still say there is no spec. | assume | expert |
| `gap:conflict:I35+I69` | Which rule wins: Step 2 says the Spec sub-agent itself skips and reports "no spec available"; step 4 says to skip the Spec sub-agent and note it in the final report. Step 4, the more specific on starting the sub-agents, wins: the sub-agent is not started and the final report notes "no spec available".? | Step 4 wins: "If the spec is missing, skip the Spec sub-agent and note this in the final report." The sub-agent is not started, and the final report says "no spec available" under the Spec heading. The user sees the same outcome step 2 describes, without a pointless sub-agent run. | fact | expert |
| `gap:conflict:I1+I18` | Which rule wins: The skill is offered for work-in-progress changes, but `git diff <fixed-point>...HEAD` leaves uncommitted changes out. The exact command wins: only committed changes are reviewed, and uncommitted changes alone give an empty diff, which ends notReviewed.? | The exact command wins: `git diff <fixed-point>...HEAD`, matching the text's "Two-axis review of the diff between `HEAD` and a fixed point". Only committed changes are reviewed; "work-in-progress changes" then means an unfinished branch whose work is committed. Uncommitted changes alone give an empty diff, which "should fail here" in step 1, so the review ends notReviewed. | fact | expert |

No question is left open.

## Outside resources and fakes

- **git repository** (only read): a plain git repository with a base commit and a branch ahead of it with issue references in commit messages, plus optional standards and spec files; variants with no diff, with only uncommitted changes and with no such files.
- **issue tracker**: a tracker doc naming a small script that stands in for the tracker's command-line tool, returns stored issues in the real tool's format, fails for an unknown reference and logs each call; a variant without the doc.
- **setup skill (`/setup-matt-pocock-skills`)**: no fake; the run only names the command and ends `setupNeeded`.

The export holds no `fixtures/`: these are the model's descriptions of fakes for a real run; the scripted runs use `processes/*/scripted/`.

## Ambiguities of the source and the decisions

- Step 2 says the Spec sub-agent skips and reports "no spec available"; step 4 says to skip the sub-agent and note it in the final report. Step 4 wins.
- "work-in-progress changes" against `git diff <fixed-point>...HEAD`, which leaves uncommitted changes out. The command wins; uncommitted changes alone end `notReviewed`.
- No location is named for the tracker doc: a parameter, default `docs/agents/issue-tracker.md`.
- After telling the user to run the setup, the source does not say whether to go on: the run ends `setupNeeded`.
- A declined spec question is not covered: the review goes on with no spec.
- Whether a spec place the user gives is checked: it is fetched first, and asked again when unreadable.

## Sequence

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  Note over CodeReview: Pin
  CodeReview->>CodeReview_agent: CheckTracker (repository, trackerDoc)
  CodeReview_agent-->>CodeReview: CheckTracker_rounds
  Note over CodeReview: FixedPointPinning
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, request)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, pinnedFixedPoint
  CodeReview->>CodeReview_agent: CaptureDiff (pinnedFixedPoint, repository)
  CodeReview_agent-->>CodeReview: CaptureDiff_rounds, commits, diffCommand, diffEmpty, refResolves
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: again: AskFixedPoint —given→ CaptureDiff
  Note over CodeReview: Review
  Note over CodeReview: IdentifySpec
  CodeReview->>CodeReview_agent: FindSpec (commits, diffCommand, repository, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, specStatus
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: FetchSpec (repository, specPlace, trackerDoc)
  CodeReview_agent-->>CodeReview: FetchSpec_rounds, spec, specStatus
  Note over CodeReview: again: FetchSpec —unreadable→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repository)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, standardsFiles
  loop each item of ["standards", "spec"]
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repository, diffCommand, commits, standardsFiles, spec, reportWordLimit)
      AxisReview->>AxisReview_agent: StandardsReview (report.md)
      AxisReview_agent-->>AxisReview: report.md, StandardsReview_rounds
      AxisReview->>AxisReview_agent: SpecReview (report.md)
      AxisReview_agent-->>AxisReview: report.md, SpecReview_rounds
      AxisReview->>Shared: ReviewPublish writes *-report.md
      Note over AxisReview: again: SpecReview —drafted→ ReviewPublish
    AxisReview-->>-CodeReview: failed | checkFailed | timedOut | reviewed (ReviewAxes joins)
  end
  Shared-->>CodeReview: ReviewCollect reads spec-report.md
  Shared-->>CodeReview: ReviewCollect reads standards-report.md
  CodeReview->>CodeReview_agent: Aggregate (spec-report.md, standards-report.md, specStatus)
  CodeReview_agent-->>CodeReview: Aggregate_rounds, summary
  Note over CodeReview: again: IdentifySpec —fetched→ FindStandards
  Note over CodeReview: again: IdentifySpec —noSpec→ FindStandards
  Note over CodeReview: again: IdentifySpec —declined→ FindStandards
```

## Library

Tables only: 18 table leaves, 28 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CodeReview` | 14 | 23 | 2 | 1 | 3 | small: 6, normal: 1 | low: 6, medium: 1 |
| `AxisReview` | 4 | 5 | 0 | 0 | 1 | normal: 2 | medium: 2 |

## Departures

- `CodeReview/FindStandards` (departure): The source says CODING_STANDARDS.md and CONTRIBUTING.md must be on the list of standards files when they exist. The rule only checks that no listed entry is blank; the agent's prompt asks for the two files. No table can check it: a rule does not see which files the repository holds.

## Next step

Run the library with the real agents on a real input: a repository with a branch ahead of its base, a tracker doc and a spec.

## Export check

Run on the export (`logs/export-check.txt`):

```
default: exit 0
static --paths: exit 0
mapping: exit 0
```

The quotes above are from the check run on the work folder. The three commands rewrote `logs/check/` in the export, so the `logs/check/summary.txt` there is the later run's: it has no `MAPPING.md: ok` line first, and its counts can differ (for example, its `cases:` line).
