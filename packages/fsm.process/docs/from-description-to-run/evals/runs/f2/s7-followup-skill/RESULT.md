# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (3571 lines) into 106 files (23592 lines). 48 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: RunLanes.lanesDone "Every lane merged and closed all its issues." joins two facts ("and closed"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 45 pairs, 16 covering routes; Lane 79 pairs, 40 covering routes; 23 ms)
cases: ok (36 table leaves, 22388 cases, 27 from cases.json; 1709 ms)
  paths-needed: 35 crossings, 19 covered, 16 no path checks; keep 2 of 49 paths: real-as-given, share-note-check-failed
  NEEDED      Lane: var issue (NextIssue → Claim, Fix, BriefReviewer): no path checks it where it is used
  NEEDED      Lane: var issueRef (NextIssue → MergeIssue, MarkWaiting, NoteUnposted): no path checks it where it is used
  NEEDED      Lane: var prKind (NextIssue → BriefReviewer, Judge, MergePath, MarkWaiting): no path checks it where it is used
  NEEDED      Lane: var pr (NextIssue, Fix, OpenVersion → BriefReviewer, Review, Judge, FixCritical, ApplyVerdict, MergeIssue, MarkWaiting, NoteUnposted, MergeVersion, ConfirmVersions, HoldRelease): no path checks it where it is used
  NEEDED      Lane: var reverifications (NextIssue, Judge → BriefReviewer, Judge): no path checks it where it is used
  NEEDED      Lane: var branchBlocked (AskBranch, MarkWaiting → NextIssue): no path checks it where it is used
  NEEDED      Lane: var laneStopped (AskBranch, NoteUnposted → NextIssue): no path checks it where it is used
  NEEDED      Lane: var headSha (Fix, FixCritical, ApplyVerdict, OpenVersion → BriefReviewer, Review, FixCritical, ApplyVerdict, MergeIssue, MergeVersion): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (Review → BriefReviewer): no path checks it where it is used
  NEEDED      Lane: var recordUrl (ApplyVerdict → MergeIssue): no path checks it where it is used
  NEEDED      Lane: var releaseBlock (MergePath, MergeVersion, ConfirmVersions → HoldRelease): no path checks it where it is used
  NEEDED      Lane: var newPackages (OpenVersion → MergePath, HoldRelease): no path checks it where it is used
  NEEDED      Lane: var publishJob (MergeVersion → ConfirmVersions, HoldRelease): no path checks it where it is used
  NEEDED      Lane: file review-brief.md (BriefReviewer → Review): no path checks it where it is used
  NEEDED      Lane: file review.md (Review → Judge): no path checks it where it is used
  NEEDED      Lane: file verdict.md (Judge → BriefReviewer, FixCritical, ApplyVerdict, MarkWaiting): no path checks it where it is used
  branches: 16 decision branches, 16 taken by a path
PASS       as-given (resolved)
PASS       brief-lanes-check-failed (waitingOnHuman)
PASS       brief-lanes-failed (waitingOnHuman)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       collect-failed (waitingOnHuman)
PASS       collect-revised (resolved)
PASS       lane-apply-verdict-revise (resolved)
PASS       lane-brief-reviewer-revise (resolved)
PASS       lane-claim-revise (resolved)
PASS       lane-confirm-versions-revise (resolved)
PASS       lane-confirm-versions-versions-missing-elsewhere (waitingOnHuman)
PASS       lane-fix-critical-revise (resolved)
PASS       lane-fix-revise (resolved)
PASS       lane-hold-release-revise-elsewhere (waitingOnHuman)
PASS       lane-judge-critical-found-twice (resolved)
PASS       lane-judge-critical-still-open-elsewhere (waitingOnHuman)
PASS       lane-judge-human-needed-twice-elsewhere (waitingOnHuman)
PASS       lane-judge-revise (resolved)
PASS       lane-mark-rest-revise-elsewhere (waitingOnHuman)
PASS       lane-mark-waiting-marked-clean-twice-elsewhere (waitingOnHuman)
PASS       lane-mark-waiting-revise-elsewhere (waitingOnHuman)
PASS       lane-merge-issue-revise (resolved)
PASS       lane-merge-path-known-packages (resolved)
PASS       lane-merge-path-new-package-elsewhere (waitingOnHuman)
PASS       lane-merge-version-job-failed-elsewhere (waitingOnHuman)
PASS       lane-merge-version-job-not-found-elsewhere (waitingOnHuman)
PASS       lane-merge-version-revise (resolved)
PASS       lane-next-issue-release-held-elsewhere (waitingOnHuman)
PASS       lane-open-version-revise (resolved)
PASS       lane-review-revise (resolved)
PASS       mark-ticket-check-failed-mark-ticket-check-failed (waitingOnHuman)
PASS       mark-ticket-commented (waitingOnHuman)
PASS       mark-ticket-failed-mark-ticket-failed (waitingOnHuman)
PASS       mark-ticket-revised (waitingOnHuman)
PASS       nothing-to-resolve (nothingToResolve)
PASS       prepare-check-failed (waitingOnHuman)
PASS       prepare-failed (waitingOnHuman)
PASS       resolved (resolved)
PASS       settled-waiting-on-human-arm-1 (waitingOnHuman)
PASS       share-note-check-failed (resolved)
PASS       share-note-failed (resolved)
PASS       share-note-note-shared (resolved)
PASS       share-note-revised (resolved)
PASS       waiting-on-human (waitingOnHuman)
PASS       write-note-check-failed (resolved)
PASS       write-note-failed (resolved)
  unproved  Followup: 1 of 45 pair(s) no path's trace takes, each on a covering route: RunLanes:childFailed
  unproved  Lane: 29 of 79 pair(s) no path's trace takes, each on a covering route: AskBranch:reask, OpenVersion:failed, MarkRest:failed, Fix:failed, MarkWaiting:failed, Gate/BriefReviewer:failed, Claim:checkFailed, NoteUnposted:unpostedNoted, Gate/Review:failed, OpenVersion:checkFailed, MarkRest:checkFailed, Fix:checkFailed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Followup/Collect: nothingLeft → the end nothingToResolve: sent as nothingToResolve
EVENT   Followup/ReportStopped: stopReported → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/Settled: handedOver → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/Settled: allClosed → the end resolved: sent as resolved
EVENT   Lane/LaneEnd: laneWaits → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Lane/LaneEnd: laneClear → the end resolved: sent as resolved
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
| `brief-lanes-check-failed` | `waitingOnHuman` | `BriefLanes` sends `checkFailed` back to `ReportStopped` once |
| `brief-lanes-failed` | `waitingOnHuman` | `BriefLanes` sends `failed` back to `ReportStopped` once |
| `share-note-note-shared` | `resolved` | `ShareNote` sends `noteShared` back to `NeedsHuman` once |
| `share-note-check-failed` | `resolved` | `ShareNote` sends `checkFailed` back to `NeedsHuman` once |
| `share-note-failed` | `resolved` | `ShareNote` sends `failed` back to `NeedsHuman` once |
| `mark-ticket-failed-mark-ticket-failed` | `waitingOnHuman` | `MarkTicketFailed` sends `markTicketFailed` back to `Report` once |
| `mark-ticket-check-failed-mark-ticket-check-failed` | `waitingOnHuman` | `MarkTicketCheckFailed` sends `markTicketCheckFailed` back to `Report` once |
| `collect-revised` | `resolved` | the check sends a malformed answer back once: `Collect`, `Prepare`, `BriefLanes`, `WriteNote` |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint` |
| `share-note-revised` | `resolved` | the check sends a malformed answer back once: `ShareNote` |
| `mark-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `MarkTicket` |
| `collect-failed` | `waitingOnHuman` | `Collect` sends `failed` |
| `prepare-check-failed` | `waitingOnHuman` | `Prepare` sends `checkFailed` |
| `prepare-failed` | `waitingOnHuman` | `Prepare` sends `failed` |
| `checkpoint-check-failed` | `resolved` | `Checkpoint` sends `checkFailed` |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` |
| `write-note-check-failed` | `resolved` | `WriteNote` sends `checkFailed` |
| `write-note-failed` | `resolved` | `WriteNote` sends `failed` |
| `mark-ticket-commented` | `waitingOnHuman` | `MarkTicket` sends `commented` |
| `settled-waiting-on-human-arm-1` | `waitingOnHuman` | `Settled` sends `waitingOnHuman` by the arm 1 of its condition: `!has(vars.needsHuman)` |
| `lane-judge-critical-still-open-elsewhere` | `waitingOnHuman` | one Lane: loop `reverifications` spent, `Judge` sends `criticalStillOpen`, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-judge-critical-found-twice` | `resolved` | one Lane: loop `reverifications` taken twice, on the route of `resolved` |
| `lane-judge-human-needed-twice-elsewhere` | `waitingOnHuman` | one Lane: `Judge` sends `humanNeeded` back to `MarkWaiting` twice, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-mark-waiting-marked-clean-twice-elsewhere` | `waitingOnHuman` | one Lane: `MarkWaiting` sends `markedClean` back to `NextIssue` twice, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-next-issue-release-held-elsewhere` | `waitingOnHuman` | one Lane: `NextIssue` sends `releaseHeld`, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-merge-path-new-package-elsewhere` | `waitingOnHuman` | one Lane: `MergePath` sends `newPackage`, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-merge-path-known-packages` | `resolved` | one Lane: `MergePath` sends `knownPackages`, on the route of `resolved` |
| `lane-merge-version-job-not-found-elsewhere` | `waitingOnHuman` | one Lane: `MergeVersion` sends `jobNotFound`, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-merge-version-job-failed-elsewhere` | `waitingOnHuman` | one Lane: `MergeVersion` sends `jobFailed`, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-confirm-versions-versions-missing-elsewhere` | `waitingOnHuman` | one Lane: `ConfirmVersions` sends `versionsMissing`, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-mark-rest-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `MarkRest`'s malformed answer back once, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-claim-revise` | `resolved` | one Lane: the check sends `Claim`'s malformed answer back once, on the route of `resolved` |
| `lane-fix-revise` | `resolved` | one Lane: the check sends `Fix`'s malformed answer back once, on the route of `resolved` |
| `lane-brief-reviewer-revise` | `resolved` | one Lane: the check sends `BriefReviewer`'s malformed answer back once, on the route of `resolved` |
| `lane-review-revise` | `resolved` | one Lane: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `lane-judge-revise` | `resolved` | one Lane: the check sends `Judge`'s malformed answer back once, on the route of `resolved` |
| `lane-fix-critical-revise` | `resolved` | one Lane: the check sends `FixCritical`'s malformed answer back once, on the route of `resolved` |
| `lane-apply-verdict-revise` | `resolved` | one Lane: the check sends `ApplyVerdict`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-issue-revise` | `resolved` | one Lane: the check sends `MergeIssue`'s malformed answer back once, on the route of `resolved` |
| `lane-mark-waiting-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `MarkWaiting`'s malformed answer back once, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `lane-open-version-revise` | `resolved` | one Lane: the check sends `OpenVersion`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-version-revise` | `resolved` | one Lane: the check sends `MergeVersion`'s malformed answer back once, on the route of `resolved` |
| `lane-confirm-versions-revise` | `resolved` | one Lane: the check sends `ConfirmVersions`'s malformed answer back once, on the route of `resolved` |
| `lane-hold-release-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `HoldRelease`'s malformed answer back once, on the route of `mark-ticket-failed-mark-ticket-failed` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- no writer of needsHuman before it is read
- path run-lanes-child-failed dropped: not realizable by the generated data (RunLanes: Lane has no agent on its way to fail)
- path lane-ask-branch-branch-named-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-branch-named-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-mark-rest-rest-marked-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:restMarked)
- path lane-mark-rest-rest-marked-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:restMarked)
- path lane-merge-version-job-not-found-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:jobNotFound)
- path lane-merge-version-job-not-found-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:jobNotFound)
- path lane-merge-version-job-failed-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:jobFailed)
- path lane-merge-version-job-failed-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:jobFailed)
- path lane-confirm-versions-versions-missing-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ConfirmVersions:versionsMissing)
- path lane-confirm-versions-versions-missing-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends ConfirmVersions:versionsMissing)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `noRootTicket` | When the human names only a list of issues, with no root ticket, where do the checkpoint and the mark for the human go? | On each issue. Each issue left waiting gets its own 'Waiting on human:' comment with the exact steps (and ready-for-human where that label applies). The summary table and numbered list go in the report to the human. Do not open a root ticket. I'd accept this because the text already wants each unfinished issue 'waiting on human with the exact steps', marked 'on its issue'. | assume | Lane/MarkWaiting and Lane/MarkRest comment on each waiting issue and, with rootTicket empty, label it; Followup/TicketNamed and NeedsHuman skip the root ticket; Followup/Report holds the table and the numbered list |
| `threePasses` | Does the first review count among the at most three passes? | Yes: the first review and two re-verifications. 'At most three passes' most naturally counts every review pass, and the tighter limit hands a stubborn critical finding to the human sooner. | assume | Lane loop reverifications: bound 2 after the first review, then criticalStillOpen → MarkWaiting |
| `noOtherBranch` | When the human gives no other branch name, does the lane still release what it merged? | Yes: release what is already merged, then hand back. Only the rest of that lane's issues wait on the human. The version pull request does not need the blocked session branch, and the process aims to get finished work merged and released. The open pull request is not part of that release. | assume | Lane/AskBranch noBranch → MarkRest → NextIssue, which with laneStopped starts no issue and sends someMerged → OpenVersion when something is merged |
| `releaseWithWaiting` | When a lane's last issue is left waiting on human, are the issues it merged still released? | Yes: the version pull request is gated and merged as usual. This is practice informed by the text: step 5 is 'Release each repository', and a waiting issue's unmerged pull request does not affect what is already on main. The text's stated exception still applies: a version pull request that would release a brand-new package stays open until a human does the first publish. | fact | Lane/NextIssue someMerged → OpenVersion whatever waits; Lane/MergePath newPackage → HoldRelease leaves a first publish open |
| `otherPublishFailure` | What happens when the publish job fails with something other than a 404, or npm does not serve a version after a green job? | It waits on the human, with the failed job and what npm shows. First rule out transient causes, which is common practice: re-run only the failed job if it looks like a flake ('Re-run only the failed jobs'), and allow a few minutes for npm propagation before concluding a version is missing. A real defect is filed as a new issue rather than fixed unplanned during the release. | assume | Lane/MergeVersion (re-run a flake, file a defect) and Lane/ConfirmVersions (wait for propagation) → HoldRelease with publishFailed or notServed |
| `stuckLane` | What happens to an issue whose lane cannot get a pull request green, or whose review cannot be done? | The issue waits on the human and, if its pull request is left open, the lane stops for that repository and hands back: 'A pull request left open blocks the branch. That happens on `Waiting on human`... The lane then stops for that repository and hands back. Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request.' Other repositories' lanes carry on. As practice, not text: if the issue got stuck before anything was pushed or any pull request opened, so the branch is clean, the lane may go on to its next issue. | fact | Lane/MarkWaiting: markedWaiting blocks the branch, so NextIssue sends branchTaken → AskBranch; markedClean goes on with the next issue; the other lanes run on |

## Outside systems and their fakes

- tracker: The repositories' host: issues, pull requests and CI, reached with gh. Fake: a git repository in `fixtures/workspace/core`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- npm: The npm registry, reached with npm view. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- The lanes run at the same time without holding a higher layer's merges and releases until the lower layers are released; the order stands in the order of lanes only.: The model cannot order work between parallel children, and the source itself starts all lanes at once. (source: "so lower layers merge and release first")
- Batches are numbered on the issues, but no separate agent is started per batch.: Each issue is a step of its own, so no agent's context holds a whole lane; the release follows the last batch. (source: "The last batch owns the release")
- The reviewer, the lanes and the session's work are steps the engine runs, not background subagents the session launches.: The engine starts each agent and hands its result on; the session keeps the reviewer's brief and the judgement. (source: "because lanes have no Agent tool to launch a reviewer")
- A reviewer is asked to reproduce a fix through the shipped dependencies in the next pass, not inside the same review.: The reviewer's turn is over when the session judges; the next brief carries the request. (source: "Ask the reviewer to reproduce the fix through the shipped dependencies")

## Assumptions and ambiguities

- The session claims each issue as its lane reaches it.: The source says who claims, not when; a claim made early would go stale. (source: "the session claims each issue")
- The comment on a held release goes on the version pull request.: The source does not say where; the pull request is what the human acts on. (source: "Comment `Waiting on human: first publish of <package>`")
- A repository without a version pull request ends its lane without a release.: Some repositories publish no package; there is nothing to gate. (source: "hands back its repository's version pull request")
- A lane of more than exactly seven issues is split.: The source says "about seven"; maxBatch changes it. (source: "more than about seven issues")
- A root comment, note or label that cannot be made does not stop the hand-off; the report says it is missing.: The human still needs the report. (source: "report the same to the human")

## Out of scope

- "disable-model-invocation" and the skill's name.: They set up the source's own runtime. (source: "disable-model-invocation: true")
- "This skill repeats none of them.": It speaks of the text, not of the work; the briefs point to the four documents. (source: "This skill repeats none of them")
- Subagents returning findings as text in their final message.: The engine takes each agent's result as declared files and values. (source: "subagents return their findings as text in their final message")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | normal | medium | `collected`, `nothingLeft` |
| `Followup/Prepare` | session | normal | medium | `prepared` |
| `Followup/BriefLanes` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | normal | medium | `noNoteNeeded`, `noteWritten` |
| `Followup/ShareNote` | session | small | low | `noteShared` |
| `Followup/MarkTicket` | session | small | low | `labelled`, `commented` |
| `Lane/MarkRest` | session | small | low | `restMarked` |
| `Lane/Claim` | session | small | low | `claimed` |
| `Lane/Fix` | lane | big | high | `handedBack` |
| `Lane/BriefReviewer` | session | normal | medium | `reviewerBriefed` |
| `Lane/Review` | reviewer | big | high | `reviewed` |
| `Lane/Judge` | session | big | high | `mergeDecided`, `criticalFound`, `humanNeeded` |
| `Lane/FixCritical` | lane | big | high | `criticalFixed` |
| `Lane/ApplyVerdict` | lane | normal | medium | `recordPosted` |
| `Lane/MergeIssue` | lane | small | low | `merged` |
| `Lane/MarkWaiting` | session | normal | medium | `markedWaiting`, `markedClean` |
| `Lane/OpenVersion` | lane | small | low | `versionHandedBack`, `noVersionPr` |
| `Lane/MergeVersion` | session | normal | medium | `jobGreen`, `jobNotFound`, `jobFailed` |
| `Lane/ConfirmVersions` | session | small | low | `versionsServed`, `versionsMissing` |
| `Lane/HoldRelease` | session | normal | medium | `releaseHeldBack` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3571 lines of JSON; 2 process(es), 36 leaves (21 agent), 41 states with composites;
- library: 106 generated files, 23592 lines; 48 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Shared as Run's shared data
  actor role_human as human
  participant Lane_agent as Lane agent
  Note over Followup: Plan
  Followup->>Followup_agent: Collect (request, rootTicket, workspace)
  Followup_agent-->>Followup: Collect_rounds, lanes, setAside
  Followup->>Followup_agent: Prepare (lanes, workspace)
  Followup_agent-->>Followup: Prepare_rounds, repositories
  Followup->>Followup_agent: BriefLanes (lane-brief.md, lanes, maxBatch, repositories, workspace)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, laneStarts
  loop each item of vars.laneStarts
    Followup->>+Lane: RunLanes spawns Lane (repo, issues, checkout, releaseMechanics, laneBrief, workspace, sessionBranch, rootTicket)
      Lane->>Shared: ReportLane writes lanes/*-table.md
      Lane->>Shared: ReportLane writes lanes/*-notes.md
      Lane->>Shared: ReportLane writes lanes/*-waiting.md
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Lane->>Lane_agent: Claim (issue, workspace)
      Lane_agent-->>Lane: Claim_rounds, claimUrl
      Lane->>Lane_agent: OpenVersion (checkout, releaseMechanics, repo, workspace)
      Lane_agent-->>Lane: OpenVersion_rounds, ciConclusion, headSha, newPackages, pr, versions
      Lane->>Lane_agent: MarkRest (done, issues, leftOpen, rootTicket, workspace)
      Lane_agent-->>Lane: MarkRest_rounds, restComments
      Lane->>Lane_agent: Fix (checkout, done, filed, issue, laneBranch, laneBrief, sessionBranch, workspace)
      Lane_agent-->>Lane: Fix_rounds, ciConclusion, filed, headSha, newIssues, pr
      Lane->>Lane_agent: MarkWaiting (verdict.md, done, issueRef, laneBranch, pr, prKind, rootTicket, sessionBranch, waiting, workspace)
      Lane_agent-->>Lane: MarkWaiting_rounds, branchBlocked, commentUrl, done, leftOpen, waiting, waitingText
      Note over Lane: Gate
      Lane->>Lane_agent: BriefReviewer (review-brief.md, verdict.md, headSha, issue, pr, prKind, reverifications, reviewedSha, workspace)
      Lane_agent-->>Lane: review-brief.md, BriefReviewer_rounds
      Lane->>Lane_agent: Review (review-brief.md, review.md, checkout, filed, headSha, pr, workspace)
      Lane_agent-->>Lane: review.md, Review_rounds, filed, newIssues, reviewedSha
      Lane->>Lane_agent: Judge (review.md, verdict.md, pr, prKind, reverifications, workspace)
      Lane_agent-->>Lane: verdict.md, Judge_rounds, reverifications
      Lane->>Lane_agent: FixCritical (verdict.md, checkout, filed, fixedLog, headSha, pr, workspace)
      Lane_agent-->>Lane: FixCritical_rounds, ciConclusion, filed, fixedFindings, fixedLog, headSha, newIssues
      Note over Lane: again: FixCritical —criticalFixed→ BriefReviewer
      Lane->>Lane_agent: ApplyVerdict (verdict.md, checkout, filed, fixedLog, headSha, pr, workspace)
      Lane_agent-->>Lane: ApplyVerdict_rounds, ciConclusion, filed, fixedFindings, fixedLog, headSha, newIssues, recordUrl
      Lane->>Lane_agent: MergeIssue (done, headSha, issueRef, pr, recordUrl)
      Lane_agent-->>Lane: MergeIssue_rounds, done, mergeSha
      Lane->>Lane_agent: HoldRelease (newPackages, pr, publishJob, releaseBlock, releaseMechanics, versions, waiting)
      Lane_agent-->>Lane: HoldRelease_rounds, commentUrl, versions, waiting, waitingText
      Lane->>Lane_agent: MergeVersion (filed, headSha, pr, releaseMechanics, workspace)
      Lane_agent-->>Lane: MergeVersion_rounds, filed, mergeSha, newIssues, publishJob, releaseBlock
      Lane->>Lane_agent: ConfirmVersions (checkout, filed, pr, publishJob, workspace)
      Lane_agent-->>Lane: ConfirmVersions_rounds, filed, newIssues, releaseBlock, versions
      Note over Lane: again: NextIssue —noneMerged→ ReportLane
      Note over Lane: again: AskBranch —branchNamed→ NextIssue
      Note over Lane: again: Claim —failed→ MarkWaiting
      Note over Lane: again: OpenVersion —noVersionPr→ ReportLane
      Note over Lane: again: OpenVersion —checkFailed→ MarkWaiting
      Note over Lane: again: OpenVersion —failed→ MarkWaiting
      Note over Lane: again: MarkRest —restMarked→ NextIssue
      Note over Lane: again: MarkRest —checkFailed→ NextIssue
      Note over Lane: again: MarkRest —failed→ NextIssue
      Note over Lane: again: Fix —handedBack→ Gate
      Note over Lane: again: Fix —checkFailed→ MarkWaiting
      Note over Lane: again: Fix —failed→ MarkWaiting
      Note over Lane: again: MarkWaiting —markedWaiting→ NextIssue
      Note over Lane: again: MarkWaiting —markedClean→ NextIssue
      Note over Lane: again: MarkWaiting —failed→ NoteUnposted
      Note over Lane: again: Gate —checkFailed→ MarkWaiting
      Note over Lane: again: Gate —failed→ MarkWaiting
      Note over Lane: again: Gate —criticalStillOpen→ MarkWaiting
      Note over Lane: again: Gate —humanNeeded→ MarkWaiting
      Note over Lane: again: NoteUnposted —unpostedNoted→ NextIssue
      Note over Lane: again: ApplyVerdict —checkFailed→ MarkWaiting
      Note over Lane: again: ApplyVerdict —failed→ MarkWaiting
      Note over Lane: again: MergeIssue —merged→ NextIssue
      Note over Lane: again: MergeIssue —checkFailed→ MarkWaiting
      Note over Lane: again: MergeIssue —failed→ MarkWaiting
      Note over Lane: again: HoldRelease —releaseHeldBack→ ReportLane
      Note over Lane: again: HoldRelease —checkFailed→ MarkWaiting
      Note over Lane: again: HoldRelease —failed→ MarkWaiting
      Note over Lane: again: MergeVersion —jobNotFound→ HoldRelease
      Note over Lane: again: MergeVersion —jobFailed→ HoldRelease
      Note over Lane: again: MergeVersion —checkFailed→ MarkWaiting
      Note over Lane: again: MergeVersion —failed→ MarkWaiting
      Note over Lane: again: ConfirmVersions —versionsServed→ ReportLane
      Note over Lane: again: ConfirmVersions —versionsMissing→ HoldRelease
      Note over Lane: again: ConfirmVersions —checkFailed→ MarkWaiting
      Note over Lane: again: ConfirmVersions —failed→ MarkWaiting
    Lane-->>-Followup: waitingOnHuman | resolved (RunLanes joins)
  end
  Note over Followup: HandOff
  Shared-->>Followup: Compile reads lanes/*-notes.md
  Shared-->>Followup: Compile reads lanes/*-table.md
  Shared-->>Followup: Compile reads lanes/*-waiting.md
  Followup->>Followup_agent: Checkpoint (progress.md, rootTicket, workspace)
  Followup_agent-->>Followup: Checkpoint_rounds, progressUrl
  Followup->>Followup_agent: WriteNote (handoff.md, progress.md, waiting.md, workspace)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds, noteReason
  Followup->>Followup_agent: ShareNote (handoff.md, rootTicket, sessionBranch, workspace)
  Followup_agent-->>Followup: ShareNote_rounds, noteUrl
  Followup->>Followup_agent: MarkTicket (waiting.md, rootTicket, workspace)
  Followup_agent-->>Followup: MarkTicket_rounds, ticketMark
  Note over Followup: again: Checkpoint —checkpointed→ WriteNote
  Note over Followup: again: Checkpoint —checkFailed→ WriteNote
  Note over Followup: again: Checkpoint —failed→ WriteNote
  Note over Followup: again: WriteNote —checkFailed→ NeedsHuman
  Note over Followup: again: WriteNote —failed→ NeedsHuman
  Note over Followup: again: ShareNote —noteShared→ NeedsHuman
  Note over Followup: again: ShareNote —checkFailed→ NeedsHuman
  Note over Followup: again: ShareNote —failed→ NeedsHuman
  Note over Followup: again: Plan —failed→ ReportStopped
  Note over Followup: again: RunLanes —laneWaiting→ HandOff
  Note over Followup: again: RunLanes —childFailed→ HandOff
  Note over Followup: again: HandOff —labelled→ Report
  Note over Followup: again: HandOff —commented→ Report
  Note over Followup: again: HandOff —markTicketFailed→ Report
  Note over Followup: again: HandOff —markTicketCheckFailed→ Report
```

