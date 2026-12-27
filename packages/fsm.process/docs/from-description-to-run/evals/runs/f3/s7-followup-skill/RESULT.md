# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (4966 lines) into 100 files (24809 lines). 30 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: RunLanes.lanesDone "Every lane merged and released its repository's work." joins two facts ("and released"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 47 pairs, 16 covering routes; Gate 20 pairs, 9 covering routes; Lane 36 pairs, 13 covering routes; Release 40 pairs, 14 covering routes; 21 ms)
cases: ok (51 table leaves, 23325 cases, 24 from cases.json; 2 events produced only with route data; 1921 ms)
  warning   NO CASE Release/VersionPr: newPackageHandedBack: no case makes its rule hold (when outputs.event == "newPackageHandedBack" && has(outputs.pullRequest) && has(outputs.headSha) && trim(outputs.headSha) != ); it reads outputs.pullRequest, outputs.headSha, outputs.firstPublishes together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Lane/NextIssue: the simulated data takes issueLeft, not issuesSettled (the route's earlier inputs decide it))
  warning   NO CASE Release/Ship/WatchPublish: noTrustedPublisher: no case makes its rule hold (when outputs.event == "noTrustedPublisher" && has(outputs.releaseProblem) && trim(outputs.releaseProblem) != "" && (outputs.r); unproved: the witness route's data could not be built (Lane/NextIssue: the simulated data takes issueLeft, not issuesSettled (the route's earlier inputs decide it))
  unreached Release/VersionPr: rule 2 (newPackageHandedBack) never holds in 3110 cases
  unreached Release/Ship/WatchPublish: rule 2 (noTrustedPublisher) never holds in 392 cases
  paths-needed: 60 crossings, 20 covered, 40 no path checks; keep 2 of 31 paths: commit-note-check-failed, real-resolved
  NEEDED      Followup: parameter checkout of Lane (RunLanes → Lane/RunGate, Lane/RunRelease): no path checks it where it is used
  NEEDED      Followup: parameter mechanics of Lane (RunLanes → Lane/RunRelease): no path checks it where it is used
  NEEDED      Followup: parameter brief of Lane (RunLanes → Lane/RunGate, Lane/RunRelease): no path checks it where it is used
  NEEDED      Followup: parameter workspace of Lane (RunLanes → Lane/RunGate, Lane/RunRelease): no path checks it where it is used
  NEEDED      Gate: var filed (Review, Fix → Review, Fix, PassGate, StopGate): no path checks it where it is used
  NEEDED      Gate: var findings (Review → Judge): no path checks it where it is used
  NEEDED      Gate: var record (Judge → Review, PassGate, StopGate): no path checks it where it is used
  NEEDED      Gate: var decision (Judge → AfterFix): no path checks it where it is used
  NEEDED      Gate: var judged (Judge → Fix): no path checks it where it is used
  NEEDED      Gate: var fixedFindings (Fix → PassGate, StopGate): no path checks it where it is used
  NEEDED      Gate: var fixedSha (Fix → Review, PassGate, StopGate): no path checks it where it is used
  NEEDED      Lane: var ticket (Work → RunGate, TakeRecord, MergeIssue, TakeVerdict): no path checks it where it is used
  NEEDED      Lane: var note (Work → RunGate): no path checks it where it is used
  NEEDED      Lane: var pullRequest (Work → RunGate, MergeIssue, TakeStuck): no path checks it where it is used
  NEEDED      Lane: var headSha (Work → RunGate): no path checks it where it is used
  NEEDED      Lane: var stopReason (Work → TakeStuck): no path checks it where it is used
  NEEDED      Lane: var blocked (HoldIssue, HoldUnposted, AskBranch → NextIssue): no path checks it where it is used
  NEEDED      Lane: var newBranch (AskBranch → Work): no path checks it where it is used
  NEEDED      Lane: file gate.md (TakeRecord, TakeVerdict, TakeStuck, HoldUnposted → MergeIssue, HoldIssue): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (RunGate → Gate/PassGate, Gate/StopGate): no path checks it where it is used
  NEEDED      Lane: parameter pullRequest of Gate (RunGate → Gate/PassGate, Gate/StopGate): no path checks it where it is used
  NEEDED      Lane: parameter headSha of Gate (RunGate → Gate/Review, Gate/PassGate, Gate/StopGate): no path checks it where it is used
  NEEDED      Lane: parameter id of Release (RunRelease → Release/PublishRelease, Release/PublishNone, Release/PublishHeld): no path checks it where it is used
  NEEDED      Lane: parameter repository of Release (RunRelease → Release/VersionPr, Release/GateVersion, Release/PublishHeld): no path checks it where it is used
  NEEDED      Lane: parameter checkout of Release (RunRelease → Release/GateVersion): no path checks it where it is used
  NEEDED      Lane: parameter workspace of Release (RunRelease → Release/GateVersion): no path checks it where it is used
  NEEDED      Lane: parameter brief of Release (RunRelease → Release/GateVersion): no path checks it where it is used
  NEEDED      Release: var ticket (VersionPr → GateVersion, TakeRecord, TakeVerdict, PublishRelease, PublishNone, PublishHeld): no path checks it where it is used
  NEEDED      Release: var newPackages (VersionPr → FirstPublish, HoldFirstPublish): no path checks it where it is used
  NEEDED      Release: var filed (VersionPr, WatchPublish, HoldRelease → WatchPublish, HoldRelease, PublishRelease, PublishNone, PublishHeld): no path checks it where it is used
  NEEDED      Release: var pullRequest (VersionPr → GateVersion, MergeVersion, ConfirmNpm, HoldFirstPublish): no path checks it where it is used
  NEEDED      Release: var headSha (VersionPr → GateVersion): no path checks it where it is used
  NEEDED      Release: var releaseProblem (VersionPr, WatchPublish, ConfirmNpm → HoldRelease): no path checks it where it is used
  NEEDED      Release: var mergeSha (MergeVersion → WatchPublish, ConfirmNpm): no path checks it where it is used
  NEEDED      Release: var versions (ConfirmNpm → PublishRelease): no path checks it where it is used
  NEEDED      Release: var waitingLine (HoldFirstPublish, HoldRelease → PublishHeld): no path checks it where it is used
  NEEDED      Release: file gate.md (TakeRecord, TakeVerdict → MergeVersion, HoldRelease): no path checks it where it is used
  NEEDED      Release: parameter ticket of Gate (GateVersion → Gate/PassGate, Gate/StopGate): no path checks it where it is used
  NEEDED      Release: parameter pullRequest of Gate (GateVersion → Gate/PassGate, Gate/StopGate): no path checks it where it is used
  NEEDED      Release: parameter headSha of Gate (GateVersion → Gate/Review, Gate/PassGate, Gate/StopGate): no path checks it where it is used
  branches: 12 decision branches, 8 taken by a path
  BRANCH      Gate/AfterFix:recheck: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:fixSettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/FirstPublish:versionMerge: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/FirstPublish:firstPublish: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       brief-lanes-check-failed-brief-lanes-check-failed (waitingOnHuman)
PASS       brief-lanes-failed-brief-lanes-failed (waitingOnHuman)
PASS       check-issues-failed (waitingOnHuman)
PASS       check-issues-issues-found-sets (resolved)
PASS       check-issues-nothing-to-resolve-sets (nothingToResolve)
PASS       check-issues-revised (resolved)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-no-root-ticket (resolved)
PASS       commit-note-check-failed (resolved)
PASS       commit-note-failed (resolved)
PASS       commit-note-note-committed (resolved)
PASS       commit-note-revised (resolved)
PASS       draft-note-check-failed (resolved)
PASS       draft-note-failed (resolved)
PASS       lane-hold-issue-issue-waits-twice-elsewhere (waitingOnHuman)
PASS       lane-hold-issue-revise-elsewhere (waitingOnHuman)
PASS       lane-merge-issue-merged-twice (resolved)
PASS       lane-merge-issue-revise (resolved)
PASS       lane-work-revise (resolved)
PASS       mark-ticket-check-failed (waitingOnHuman)
PASS       mark-ticket-failed (waitingOnHuman)
PASS       mark-ticket-revised (waitingOnHuman)
PASS       nothing-to-resolve (nothingToResolve)
PASS       order-lanes-check-failed (waitingOnHuman)
PASS       order-lanes-failed (waitingOnHuman)
PASS       prepare-check-failed (waitingOnHuman)
PASS       prepare-failed (waitingOnHuman)
PASS       resolved (resolved)
PASS       waiting-on-human (waitingOnHuman)
  unproved  Followup: 1 of 47 pair(s) no path's trace takes, each on a covering route: Start/RunLanes:childFailed
  unproved  Gate: 17 of 20 pair(s) no path's trace takes, each on a covering route: Review:revise, Review:failed, Judge:fixThenMerge, Judge:passesSpent, Judge:reverify, Judge:humanNeeded, Judge:revise, Judge:failed, StopGate:gateStopped, Fix:fixed, Fix:revise, Fix:failed …
  unproved  Lane: 13 of 36 pair(s) no path's trace takes, each on a covering route: AskBranch:reask, RunRelease:releaseWaits, RunRelease:childFailed, Issue/RunGate:stopped, Issue/RunGate:childFailed, Issue/HoldIssue:failed, PublishWaiting:laneWaiting, Issue/TakeVerdict:verdictTaken, Issue/Work:checkFailed, Issue/HoldUnposted:lineKept, Issue/MergeIssue:failed, Issue/HoldIssue:checkFailed …
  unproved  Release: 38 of 40 pair(s) no path's trace takes, each on a covering route: VersionPr:versionHandedBack, VersionPr:newPackageHandedBack, VersionPr:dependencyUnpublished, VersionPr:revise, VersionPr:failed, GateVersion:passed, GateVersion:stopped, GateVersion:childFailed, HoldRelease:holdPosted, HoldRelease:revise, HoldRelease:failed, TakeRecord:recordTaken …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Followup/CheckIssues: noneLeft → the end nothingToResolve: sent as nothingToResolve
EVENT   Followup/ReportStuck: stuckReported → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/Report: reported → the end resolved: sent as resolved
EVENT   Followup/ReportWaiting: waitingReported → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Lane/LaneEnd: nothingWaits → the end laneResolved: sent as laneResolved
EVENT   Lane/LaneEnd: humanWaits → the end laneWaiting: sent as laneWaiting
EVENT   Lane/PublishWaiting: waitingPublished → the end laneWaiting: sent as laneWaiting
EVENT   Gate/PassGate: passWritten → the end gatePassed: sent as gatePassed
EVENT   Gate/StopGate: stopWritten → the end gateStopped: sent as gateStopped
EVENT   Release/PublishRelease: releasePublished → the end released: sent as released
EVENT   Release/PublishNone: nonePublished → the end nothingToRelease: sent as nothingToRelease
EVENT   Release/PublishHeld: heldPublished → the end releaseHeld: sent as releaseHeld
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `nothing-to-resolve` | `nothingToResolve` | the shortest route to the end `nothingToResolve` |
| `prepare-check-failed` | `waitingOnHuman` | `Prepare` sends `checkFailed` back to `ReportStuck` once |
| `prepare-failed` | `waitingOnHuman` | `Prepare` sends `failed` back to `ReportStuck` once |
| `commit-note-note-committed` | `resolved` | `CommitNote` sends `noteCommitted` back to `NeedsHuman` once |
| `commit-note-check-failed` | `resolved` | `CommitNote` sends `checkFailed` back to `NeedsHuman` once |
| `commit-note-failed` | `resolved` | `CommitNote` sends `failed` back to `NeedsHuman` once |
| `brief-lanes-failed-brief-lanes-failed` | `waitingOnHuman` | `BriefLanesFailed` sends `briefLanesFailed` back to `ReportStuck` once |
| `brief-lanes-check-failed-brief-lanes-check-failed` | `waitingOnHuman` | `BriefLanesCheckFailed` sends `briefLanesCheckFailed` back to `ReportStuck` once |
| `check-issues-revised` | `resolved` | the check sends a malformed answer back once: `CheckIssues`, `OrderLanes`, `Prepare`, `BriefLanes`, `Checkpoint`, `DraftNote` |
| `commit-note-revised` | `resolved` | the check sends a malformed answer back once: `CommitNote` |
| `mark-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `MarkTicket` |
| `check-issues-failed` | `waitingOnHuman` | `CheckIssues` sends `failed` |
| `order-lanes-check-failed` | `waitingOnHuman` | `OrderLanes` sends `checkFailed` |
| `order-lanes-failed` | `waitingOnHuman` | `OrderLanes` sends `failed` |
| `checkpoint-no-root-ticket` | `resolved` | `Checkpoint` sends `noRootTicket` |
| `checkpoint-check-failed` | `resolved` | `Checkpoint` sends `checkFailed` |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` |
| `draft-note-check-failed` | `resolved` | `DraftNote` sends `checkFailed` |
| `draft-note-failed` | `resolved` | `DraftNote` sends `failed` |
| `mark-ticket-check-failed` | `waitingOnHuman` | `MarkTicket` sends `checkFailed` |
| `mark-ticket-failed` | `waitingOnHuman` | `MarkTicket` sends `failed` |
| `check-issues-issues-found-sets` | `resolved` | `CheckIssues` sets `rootTicket` by the then side of `has(outputs.foundTicket)`, `setAside` by the then side of `has(outputs.skipped)` |
| `check-issues-nothing-to-resolve-sets` | `nothingToResolve` | `CheckIssues` sets `rootTicket` by the then side of `has(outputs.foundTicket)`, `setAside` by the then side of `has(outputs.skipped)` |
| `lane-merge-issue-merged-twice` | `resolved` | one Lane: `MergeIssue` sends `merged` back to `NextIssue` twice, on the route of `resolved` |
| `lane-hold-issue-issue-waits-twice-elsewhere` | `waitingOnHuman` | one Lane: `HoldIssue` sends `issueWaits` back to `NextIssue` twice, on the route of `mark-ticket-revised` |
| `lane-work-revise` | `resolved` | one Lane: the check sends `Work`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-issue-revise` | `resolved` | one Lane: the check sends `MergeIssue`'s malformed answer back once, on the route of `resolved` |
| `lane-hold-issue-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `HoldIssue`'s malformed answer back once, on the route of `mark-ticket-revised` |

Notes:
- path run-lanes-child-failed dropped: not realizable by the generated data (RunLanes: Lane has no agent on its way to fail)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Does the first review count among the three passes of the gate? | Yes: one review and at most two re-verifications. The text counts passes of the gate ('re-verify after a critical fix (at most three passes)'; 'a critical finding is still open after three passes'), and the first review is a pass of the gate. If docs/process/merging.md counts differently, it governs. | assume | Gate loop reverifyRounds (bound 2, then passesSpent) and Gate/Judge's brief |
| `noRootTicket` | When the human gives a list of issues and no root ticket, where does the checkpoint go? | Nowhere extra: the report to the human carries the table and the numbered Waiting on human list, and each held issue gets its own 'Waiting on human' comment. Do not file a root ticket just to hold the checkpoint. A handoff note is written only under the text's own condition, 'when the issues can't hold what is left'. | assume | Followup/Checkpoint noRootTicket, Followup/MarkTicket, Followup/DraftNote; Followup/ReportWaiting; the comments of Lane/HoldIssue |
| `noBranch` | What happens to the rest of a blocked lane when the human gives no other branch name? | The lane releases what it merged, and the rest waits on human. The block is on the lane's session branch and on starting more issues, while the version pull request is separate and holds only merged work, which the process wants released. The unstarted issues are reported as waiting on human, needing another branch name. The usual release holds still apply, such as a first publish. | assume | Lane/AskBranch noBranch, which routes to Lane/RunRelease and adds a waiting line for each issue not started |
| `releaseWithHeld` | When a repository's last issue is waiting on human, is the repository's version pull request still released? | Yes: it releases what was merged. The held issue's work is not on main, so it cannot ship by accident, and holding the release would only delay finished fixes. The text's own exception stands: a version pull request that would release a brand-new package stays open. The text does not address a held last issue. | assume | Lane/NextIssue issuesSettled, which routes to Lane/RunRelease; Release/HoldFirstPublish for a brand-new package |
| `publishBroken` | What happens when the publish job fails without a 404, or passes and npm does not serve a version? | First apply the CI flake rule: if the failure looks transient, re-run only the failed jobs once and file the flake. If the job passed but npm does not yet serve the version, allow a few minutes and check 'npm view' again. If it still fails or the version is still not served, it waits on human with the error. Do not improvise a fix on the release path. A real defect is filed as a new issue, and releases that depend on the unpublished version wait too. | assume | Release/WatchPublish, Release/ConfirmNpm, Release/HoldRelease (its filed issues) and Release/VersionPr dependencyUnpublished |
| `laneStuck` | What happens to an issue whose lane cannot bring a pull request to green CI, or cannot claim it? | It depends on whether a pull request is left open, since 'A pull request left open blocks the branch'. If one is (CI cannot be made green), the issue waits on human, and the lane stops, hands back and asks for another branch name for the rest. If no pull request was opened (for example, the claim fails because someone else holds a live claim), the branch is free: set the issue aside with the reason and go on with the same branch. Issues that build on the skipped or held one wait with it. | fact | Lane/Work setAside (the lane goes on with its branch) and stuckOpen, Lane/TakeStuck, Lane/HoldIssue (blocked only with an open pull request), Lane/AskBranch, Lane/NextIssue dependencyHeld and Lane/KeepWaiting |

## Outside systems and their fakes

- tracker: GitHub: issues, pull requests, checks and the publish job, through gh. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- npm: The npm registry, through npm view. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- workspace: The root project's folder: process docs, the skill's briefs, the checkouts. Fake: a git repository in `fixtures/workspace`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.

## Departures (what the model cannot express)

- Lanes start in layer order but run at the same time: a higher repository may merge or release before a lower one: The source also starts all lanes at once; the model cannot order the work of parallel children. (source: "so lower layers merge and release first")
- A batch is a number on each issue, and each issue is worked by its own agent call; the release follows the last batch: The model's lane is a process, so no agent's context holds all issues; batches bound the plan only. (source: "Split a lane of more than about seven issues into sequential batches")
- The gate and the version pull request's merge run in child processes of each lane, played by the session role: A parent cannot act on a child's handback while the child runs; the actor of each step is kept. (source: "which **you** run for every pull request")

## Assumptions and ambiguities

- A repository with no version pull request ends without a release: The source does not say; there is nothing to gate or merge. (source: "version pull request")
- The held version pull request's comment goes on that pull request: The source names no place for it. (source: "Leave the version pull request that would release it open")
- A lane that fails is reported as waiting on human: The source has each issue end merged or waiting on human. (source: "Each one ends **merged and closed**")
- A failure before the lanes start ends the run waiting on human, with a report: The source does not say; no issue was worked on, and the human must check the access. (source: "### 2. Prepare the repositories")
- A checkpoint, note or label that cannot be posted does not stop the hand-off; the report says it is missing: The report to the human carries the same content. (source: "report the same to the human")

## Out of scope

- The skill's front matter (name, invocation): It is the source's own runtime. (source: "disable-model-invocation: true")
- Lanes have no Agent tool to launch a reviewer: It explains the source's runtime; here the engine launches the reviewer. (source: "because lanes have no Agent tool to launch a reviewer")
- Subagents return their findings as text in their final message; pollers hit the 10-minute limit: The engine carries each agent's returned values; the background until-loop is in the briefs. (source: "subagents return their findings as text in their final message")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/CheckIssues` | session | normal | medium | `issuesFound`, `noneLeft` |
| `Followup/OrderLanes` | session | normal | medium | `ordered` |
| `Followup/Prepare` | session | normal | medium | `prepared` |
| `Followup/BriefLanes` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed`, `noRootTicket` |
| `Followup/DraftNote` | session | normal | medium | `issuesHoldAll`, `noteDrafted` |
| `Followup/CommitNote` | session | small | low | `noteCommitted` |
| `Followup/MarkTicket` | session | small | low | `markSettled` |
| `Lane/Work` | lane | big | high | `handedBack`, `setAside`, `stuckOpen` |
| `Lane/MergeIssue` | lane | small | low | `merged` |
| `Lane/HoldIssue` | session | normal | medium | `issueWaits` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `mergeReady`, `fixThenMerge`, `reverify`, `humanNeeded` |
| `Gate/Fix` | lane | big | high | `fixed` |
| `Release/VersionPr` | lane | big | high | `versionHandedBack`, `newPackageHandedBack`, `noVersionPr`, `dependencyUnpublished` |
| `Release/MergeVersion` | session | small | low | `versionMerged` |
| `Release/WatchPublish` | session | small | low | `jobGreen`, `noTrustedPublisher`, `jobFailed` |
| `Release/ConfirmNpm` | session | small | low | `served`, `notServed` |
| `Release/HoldFirstPublish` | session | small | low | `firstPublishAsked` |
| `Release/HoldRelease` | session | normal | medium | `holdPosted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4966 lines of JSON; 4 process(es), 51 leaves (20 agent), 59 states with composites;
- library: 100 generated files, 24809 lines; 30 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  actor role_human as human
  participant Release as Release
  participant Release_agent as Release agent
  Note over Followup: Collect
  Followup->>Followup_agent: CheckIssues (request, workspace)
  Followup_agent-->>Followup: CheckIssues_rounds, candidates, foundTicket, rootTicket, setAside, skipped
  Followup->>Followup_agent: OrderLanes (candidates, workspace)
  Followup_agent-->>Followup: OrderLanes_rounds, lanes
  Followup->>Followup_agent: Prepare (lanes, workspace)
  Followup_agent-->>Followup: Prepare_rounds, repositories
  Note over Followup: Start
  Followup->>Followup_agent: BriefLanes (lane-brief.md, batchSize, candidates, lanes, repositories, workspace)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, plan
  loop each item of vars.plan
    Followup->>+Lane: RunLanes spawns Lane (id, repository, checkout, mechanics, deferredBugs, issues, brief, branch, workspace)
      Note over Lane: Issue
      Lane->>Lane_agent: Work (branch, brief, checkout, deferredBugs, filed, issues, newBranch, repository, results, workspace)
      Lane_agent-->>Lane: Work_rounds, filed, headSha, newIssues, note, pullRequest, results, stopReason, ticket
      loop each item of [vars.ticket]
        Lane->>+Gate: RunGate spawns Gate (repository, checkout, workspace, brief, ticket, note, pullRequest, headSha)
          Gate->>Gate_agent: Review (checkout, filed, fixedSha, headSha, note, pullRequest, record, repository, reviewedSha, ticket, workspace)
          Gate_agent-->>Gate: Review_rounds, filed, findings, newIssues, passFindings, reviewedSha
          Gate->>Gate_agent: Judge (findings, headSha, note, pullRequest, record, reverifyRounds, ticket, workspace)
          Gate_agent-->>Gate: Judge_rounds, decision, gateLine, judged, record, reverifyRounds
          Gate->>Shared: StopGate writes gate/*.md
          Gate->>Shared: StopGate writes gate-notes/*.md
          Gate->>Shared: PassGate writes gate/*.md
          Gate->>Shared: PassGate writes gate-notes/*.md
          Gate->>Gate_agent: Fix (brief, checkout, filed, fixedFindings, headSha, judged, pullRequest, repository, workspace)
          Gate_agent-->>Gate: Fix_rounds, filed, fixedFindings, fixedSha, newIssues
          Note over Gate: again: Review —failed→ StopGate
          Note over Gate: again: Judge —passesSpent→ StopGate
          Note over Gate: again: Judge —reverify→ Fix
          Note over Gate: again: Judge —humanNeeded→ StopGate
          Note over Gate: again: Judge —checkFailed→ StopGate
          Note over Gate: again: Judge —failed→ StopGate
          Note over Gate: again: Fix —checkFailed→ StopGate
          Note over Gate: again: Fix —failed→ StopGate
          Note over Gate: again: AfterFix —recheck→ Review
          Note over Gate: again: AfterFix —fixSettled→ PassGate
        Gate-->>-Lane: gatePassed | gateStopped (RunGate joins)
      end
      Lane->>Lane_agent: HoldIssue (gate.md, issues, repository, results, waiting)
      Lane_agent-->>Lane: HoldIssue_rounds, blocked, heldPullRequest, results, waiting, waitingLine
      Shared-->>Lane: TakeRecord reads gate/*.md
      Shared-->>Lane: TakeVerdict reads gate/*.md
      Lane->>Lane_agent: MergeIssue (gate.md, checkout, pullRequest, repository, results, ticket, workspace)
      Lane_agent-->>Lane: MergeIssue_rounds, mergeSha, results
      Note over Lane: again: Work —failed→ HoldIssue
      Note over Lane: again: RunGate —childFailed→ TakeVerdict
      Note over Lane: again: TakeStuck —stuckTaken→ HoldIssue
      Note over Lane: again: HoldIssue —failed→ HoldUnposted
      Note over Lane: again: TakeVerdict —verdictTaken→ HoldIssue
      Note over Lane: again: MergeIssue —checkFailed→ HoldIssue
      Note over Lane: again: MergeIssue —failed→ HoldIssue
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      loop each item of [params.id]
        Lane->>+Release: RunRelease spawns Release (id, repository, checkout, workspace, mechanics, brief)
          Release->>Release_agent: VersionPr (checkout, filed, mechanics, repository, workspace)
          Release_agent-->>Release: VersionPr_rounds, filed, firstPublishes, headSha, newIssues, newPackages, pullRequest, releaseProblem, ticket
          loop each item of [vars.ticket]
            Release->>+Gate: GateVersion spawns Gate (repository, checkout, workspace, brief, ticket, note, pullRequest, headSha)
              Gate->>Gate_agent: Review (checkout, filed, fixedSha, headSha, note, pullRequest, record, repository, reviewedSha, ticket, workspace)
              Gate_agent-->>Gate: Review_rounds, filed, findings, newIssues, passFindings, reviewedSha
              Gate->>Gate_agent: Judge (findings, headSha, note, pullRequest, record, reverifyRounds, ticket, workspace)
              Gate_agent-->>Gate: Judge_rounds, decision, gateLine, judged, record, reverifyRounds
              Gate->>Shared: StopGate writes gate/*.md
              Gate->>Shared: StopGate writes gate-notes/*.md
              Gate->>Shared: PassGate writes gate/*.md
              Gate->>Shared: PassGate writes gate-notes/*.md
              Gate->>Gate_agent: Fix (brief, checkout, filed, fixedFindings, headSha, judged, pullRequest, repository, workspace)
              Gate_agent-->>Gate: Fix_rounds, filed, fixedFindings, fixedSha, newIssues
              Note over Gate: again: Review —failed→ StopGate
              Note over Gate: again: Judge —passesSpent→ StopGate
              Note over Gate: again: Judge —reverify→ Fix
              Note over Gate: again: Judge —humanNeeded→ StopGate
              Note over Gate: again: Judge —checkFailed→ StopGate
              Note over Gate: again: Judge —failed→ StopGate
              Note over Gate: again: Fix —checkFailed→ StopGate
              Note over Gate: again: Fix —failed→ StopGate
              Note over Gate: again: AfterFix —recheck→ Review
              Note over Gate: again: AfterFix —fixSettled→ PassGate
            Gate-->>-Release: gatePassed | gateStopped (GateVersion joins)
          end
          Shared-->>Release: PublishNone reads gate-notes/*.md
          Release->>Shared: PublishNone writes release/*.md
          Release->>Release_agent: HoldRelease (gate.md, filed, mechanics, releaseProblem, repository)
          Release_agent-->>Release: HoldRelease_rounds, filed, newIssues, waitingLine
          Shared-->>Release: TakeRecord reads gate/*.md
          Shared-->>Release: TakeVerdict reads gate/*.md
          Shared-->>Release: PublishHeld reads gate-notes/*.md
          Release->>Shared: PublishHeld writes release/*.md
          Release->>Shared: PublishHeld writes release-waiting/*.md
          Note over Release: Ship
          Release->>Release_agent: MergeVersion (gate.md, pullRequest, repository)
          Release_agent-->>Release: MergeVersion_rounds, mergeSha
          Release->>Release_agent: WatchPublish (filed, mechanics, mergeSha, repository)
          Release_agent-->>Release: WatchPublish_rounds, filed, newIssues, releaseProblem
          Release->>Release_agent: ConfirmNpm (checkout, mergeSha, pullRequest, repository, workspace)
          Release_agent-->>Release: ConfirmNpm_rounds, releaseProblem, versions
          Release->>Release_agent: HoldFirstPublish (mechanics, newPackages, pullRequest, repository)
          Release_agent-->>Release: HoldFirstPublish_rounds, waitingLine
          Shared-->>Release: PublishRelease reads gate-notes/*.md
          Release->>Shared: PublishRelease writes release/*.md
          Note over Release: again: VersionPr —newPackageHandedBack→ GateVersion
          Note over Release: again: VersionPr —checkFailed→ HoldRelease
          Note over Release: again: VersionPr —failed→ HoldRelease
          Note over Release: again: GateVersion —childFailed→ TakeVerdict
          Note over Release: again: HoldRelease —checkFailed→ PublishHeld
          Note over Release: again: HoldRelease —failed→ PublishHeld
          Note over Release: again: TakeVerdict —verdictTaken→ HoldRelease
          Note over Release: again: Ship —checkFailed→ HoldRelease
          Note over Release: again: Ship —failed→ HoldRelease
          Note over Release: again: Ship —noTrustedPublisher→ HoldRelease
          Note over Release: again: Ship —jobFailed→ HoldRelease
          Note over Release: again: Ship —notServed→ HoldRelease
          Note over Release: again: HoldFirstPublish —firstPublishAsked→ PublishHeld
          Note over Release: again: HoldFirstPublish —checkFailed→ PublishHeld
          Note over Release: again: HoldFirstPublish —failed→ PublishHeld
        Release-->>-Lane: released | nothingToRelease | releaseHeld (RunRelease joins)
      end
      Shared-->>Lane: Publish reads gate-notes/*.md
      Shared-->>Lane: Publish reads release/*.md
      Lane->>Shared: Publish writes results/*.md
      Lane->>Shared: Publish writes waiting/*.md
      Shared-->>Lane: PublishWaiting reads gate-notes/*.md
      Shared-->>Lane: PublishWaiting reads release-waiting/*.md
      Shared-->>Lane: PublishWaiting reads release/*.md
      Lane->>Shared: PublishWaiting writes results/*.md
      Lane->>Shared: PublishWaiting writes waiting/*.md
      Note over Lane: again: KeepWaiting —keptWaiting→ NextIssue
      Note over Lane: again: Issue —setAside→ NextIssue
      Note over Lane: again: Issue —merged→ NextIssue
      Note over Lane: again: Issue —issueWaits→ NextIssue
      Note over Lane: again: Issue —lineKept→ NextIssue
      Note over Lane: again: AskBranch —branchGiven→ Issue
      Note over Lane: again: AskBranch —noBranch→ RunRelease
      Note over Lane: again: RunRelease —childFailed→ PublishWaiting
    Lane-->>-Followup: laneResolved | laneWaiting (RunLanes joins)
  end
  Shared-->>Followup: Gather reads results/*.md
  Shared-->>Followup: GatherWaiting reads results/*.md
  Shared-->>Followup: GatherWaiting reads waiting/*.md
  Followup->>Followup_agent: Checkpoint (results.md, waiting.md, rootTicket, workspace)
  Followup_agent-->>Followup: Checkpoint_rounds, progressComment
  Followup->>Followup_agent: DraftNote (handoff.md, results.md, waiting.md, workspace)
  Followup_agent-->>Followup: handoff.md, DraftNote_rounds
  Followup->>Followup_agent: CommitNote (handoff.md, rootTicket, workspace)
  Followup_agent-->>Followup: CommitNote_rounds, noteCommit, notePath
  Followup->>Followup_agent: MarkTicket (waiting.md, rootTicket)
  Followup_agent-->>Followup: MarkTicket_rounds, ticketMark
  Note over Followup: again: Collect —failed→ ReportStuck
  Note over Followup: again: Prepare —checkFailed→ ReportStuck
  Note over Followup: again: Prepare —failed→ ReportStuck
  Note over Followup: again: Start —childFailed→ GatherWaiting
  Note over Followup: again: Start —briefLanesFailed→ ReportStuck
  Note over Followup: again: Start —briefLanesCheckFailed→ ReportStuck
  Note over Followup: again: GatherWaiting —gatheredWaiting→ Checkpoint
  Note over Followup: again: Checkpoint —noRootTicket→ DraftNote
  Note over Followup: again: Checkpoint —checkFailed→ DraftNote
  Note over Followup: again: Checkpoint —failed→ DraftNote
  Note over Followup: again: DraftNote —checkFailed→ NeedsHuman
  Note over Followup: again: DraftNote —failed→ NeedsHuman
  Note over Followup: again: CommitNote —noteCommitted→ NeedsHuman
  Note over Followup: again: CommitNote —checkFailed→ NeedsHuman
  Note over Followup: again: CommitNote —failed→ NeedsHuman
  Note over Followup: again: MarkTicket —checkFailed→ ReportWaiting
  Note over Followup: again: MarkTicket —failed→ ReportWaiting
```

