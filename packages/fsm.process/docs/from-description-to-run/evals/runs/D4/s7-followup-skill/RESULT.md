# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (3112 lines) into 70 files (11598 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Followup 41 pairs, 18 covering routes; Lane 99 pairs, 52 covering routes; 21 ms)
cases: ok (37 table leaves, 46514 cases, 26 from cases.json; 1961 ms)
  paths-needed: 35 crossings, 7 covered, 28 no path checks; keep 3 of 14 paths: brief-lanes-revised, commit-note-revised, real-resolved
  NEEDED      Followup: var lanes (Collect → Prepare, BriefLanes): no path checks it where it is used
  NEEDED      Followup: var setAside (Collect → Collate): no path checks it where it is used
  NEEDED      Followup: var repositories (Prepare → BriefLanes): no path checks it where it is used
  NEEDED      Followup: parameter repo of Lane (RunLanes → Lane/AskBranch, Lane/ParkRest, Lane/HandBack): no path checks it where it is used
  NEEDED      Followup: parameter branch of Lane (RunLanes → Lane/AskBranch): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (RunLanes → Lane/TakeIssue, Lane/MoreIssues, Lane/RestOfLane, Lane/ParkRest): no path checks it where it is used
  NEEDED      Lane: var position (TakeIssue → MoreIssues, RestOfLane): no path checks it where it is used
  NEEDED      Lane: var ticket (TakeIssue, OpenVersion → Fix, NameRisk, Review, Judge, FixCritical, ApplyVerdict, MergeFix, ParkIssue, AskBranch): no path checks it where it is used
  NEEDED      Lane: var note (TakeIssue → Fix, NameRisk, MergeFix): no path checks it where it is used
  NEEDED      Lane: var pullRequest (TakeIssue, Fix, OpenVersion → NameRisk, Review, Judge, FixCritical, ApplyVerdict, MergeFix, ParkIssue, RestOfLane, AskBranch, ReviewVersion, JudgeVersion, FixVersion, ApplyVersionVerdict, MergeVersion, ConfirmPublish, PostReleaseWait): no path checks it where it is used
  NEEDED      Lane: var reviewPasses (TakeIssue, Judge → Judge): no path checks it where it is used
  NEEDED      Lane: var reproductionAsks (TakeIssue, Judge → Judge): no path checks it where it is used
  NEEDED      Lane: var record (TakeIssue, Judge, OpenVersion, JudgeVersion → Review, Judge, ApplyVerdict, ReviewVersion, JudgeVersion, ApplyVersionVerdict): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (TakeIssue, Review, OpenVersion, ReviewVersion → Review, ReviewVersion): no path checks it where it is used
  NEEDED      Lane: var reproduction (TakeIssue, Judge, OpenVersion, JudgeVersion → Review, ReviewVersion): no path checks it where it is used
  NEEDED      Lane: var humanSteps (TakeIssue, Fix, Judge, MergeFix, OpenVersion, JudgeVersion, RouteRelease, MergeVersion, ConfirmPublish → ParkIssue, AskBranch, PostReleaseWait): no path checks it where it is used
  NEEDED      Lane: var taken (TakeIssue → ParkRest): no path checks it where it is used
  NEEDED      Lane: var filedIssues (Fix, Judge, JudgeVersion → Fix, Judge, HandBack): no path checks it where it is used
  NEEDED      Lane: var headSha (Fix, FixCritical, ApplyVerdict, OpenVersion, FixVersion, ApplyVersionVerdict → Review, ApplyVerdict, MergeFix, ReviewVersion, ApplyVersionVerdict, MergeVersion): no path checks it where it is used
  NEEDED      Lane: var risk (NameRisk, OpenVersion → Review, Judge, ReviewVersion, JudgeVersion): no path checks it where it is used
  NEEDED      Lane: var verdict (Judge, JudgeVersion → FixCritical, ApplyVerdict, MergeFix, FixVersion, ApplyVersionVerdict): no path checks it where it is used
  NEEDED      Lane: var results (MergeFix, ParkIssue, ParkRest → MergeFix, ParkIssue, ParkRest, HandBack): no path checks it where it is used
  NEEDED      Lane: var mergeCommit (MergeFix, MergeVersion → ConfirmPublish): no path checks it where it is used
  NEEDED      Lane: var heldBack (ParkIssue → TakeIssue): no path checks it where it is used
  NEEDED      Lane: var waiting (ParkIssue, ParkRest, PostReleaseWait → ParkRest, PostReleaseWait, HandBack, LaneEnd): no path checks it where it is used
  NEEDED      Lane: var newPackages (OpenVersion → RouteRelease): no path checks it where it is used
  NEEDED      Lane: var releasedVersions (ConfirmPublish → HandBack): no path checks it where it is used
  NEEDED      Lane: file review.md (Review, ReviewVersion → Judge, JudgeVersion): no path checks it where it is used
PASS       brief-lanes-revised (resolved)
PASS       check-failed (checkFailed)
PASS       checkpoint-revised (resolved)
PASS       collect-revised (resolved)
PASS       commit-note-revised (failed)
PASS       failed (failed)
PASS       mark-ticket-revised (failed)
PASS       prepare-revised (resolved)
PASS       resolved (resolved)
PASS       run-lanes-child-failed (childFailed)
PASS       run-lanes-lanes-resolved (resolved)
PASS       waiting-on-human (waitingOnHuman)
PASS       write-note-revised (failed)
  unproved  Followup: 11 of 41 pair(s) no path's trace takes, each on a covering route: Prepare:failed, BriefLanes:failed, RunLanes:laneWaits, Prepare:checkFailed, Checkpoint:failed, BriefLanes:checkFailed, CommitNote:noteLinked, Checkpoint:checkFailed, WriteNote:checkFailed, CommitNote:checkFailed, MarkTicket:checkFailed
  unproved  Lane: 81 of 99 pair(s) no path's trace takes, each on a covering route: TakeIssue:issueHeldBack, ParkIssue:parked, ParkIssue:revise, ParkIssue:failed, Fix:stuck, Fix:revise, RestOfLane:noneLeft, RestOfLane:branchBlocked, RestOfLane:branchFree, NameRisk:revise, NameRisk:failed, OpenVersion:noVersion …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `run-lanes-lanes-resolved` | `resolved` | `RunLanes` sends `lanesResolved` back to `Collate` once |
| `collect-revised` | `resolved` | `Collect`'s check sends a malformed answer back once |
| `prepare-revised` | `resolved` | `Prepare`'s check sends a malformed answer back once |
| `brief-lanes-revised` | `resolved` | `BriefLanes`'s check sends a malformed answer back once |
| `checkpoint-revised` | `resolved` | `Checkpoint`'s check sends a malformed answer back once |
| `write-note-revised` | `failed` | `WriteNote`'s check sends a malformed answer back once |
| `commit-note-revised` | `failed` | `CommitNote`'s check sends a malformed answer back once |
| `mark-ticket-revised` | `failed` | `MarkTicket`'s check sends a malformed answer back once |
| `run-lanes-child-failed` | `childFailed` | `RunLanes` sends `childFailed` (speculative) |

Notes:
- run-lanes-lane-waits: Lane's agents play their default rows
- no writer of humanNeeded before it is read
- lane-review-passes: no item's parameters take Lane that way
- lane-reproduction-asks: no item's parameters take Lane that way
- lane-version-passes: no item's parameters take Lane that way
- lane-version-asks: no item's parameters take Lane that way
- lane-resolved: no item's parameters take Lane that way
- lane-resolved-2: no item's parameters take Lane that way
- lane-resolved-3: no item's parameters take Lane that way
- lane-resolved-4: no item's parameters take Lane that way
- lane-resolved-5: no item's parameters take Lane that way
- lane-resolved-6: no item's parameters take Lane that way
- lane-resolved-7: no item's parameters take Lane that way
- path run-lanes-lane-waits dropped: not realizable by the generated data (WaitingListed sends ticketToMark, not nothingToMark)
- path resolved-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path waiting-on-human-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path run-lanes-lanes-resolved-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path run-lanes-lane-waits-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path collect-revised-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path prepare-revised-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path brief-lanes-revised-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path write-note-revised-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path commit-note-revised-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)
- path mark-ticket-revised-2 dropped: not realizable by the generated data (RootKnown sends ticketKnown, not ticketNone)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `stuckIssue` | What does a lane do with an issue it cannot bring to a pull request with green CI? | Mark the issue Waiting on human, with what was tried, what fails and the exact next steps, and do not fail the run. Whether the lane goes on depends on the branch. If no pull request is left open on the session branch, go on to the next issue (skipping any that build on the stuck one). If a pull request is left open, the lane stops for that repository, hands back, and you ask the human for another branch name before the rest starts. Text: "Each one ends merged and closed, or waiting on human"; "A pull request left open blocks the branch... never restart the branch over an open pull request." A CI flake is not stuck: re-run the failed jobs and file the flake. | fact | Lane: Fix `stuck` → ParkIssue → RestOfLane (branchFree, branchBlocked); TakeIssue `issueHeldBack` skips what builds on it |
| `passCount` | Do the three passes include the first review? | Yes: the first review and at most two re-verifications. The text says "at most three passes" and "a critical finding is still open after three passes" without saying outright that the first review counts. Reading each gate review as a pass is the natural one and keeps the loop bounded. | assume | Lane: loops reviewPasses and versionPasses, bound 2 (the default) |
| `layerOrder` | All lanes start at once, yet lower layers merge and release first. Must a higher layer's lane wait for the lower layer's release? | No wait to start: "Start one background lane per repository, all at once." The layer order still applies at merge and release time ("so lower layers merge and release first"): when handbacks or version pull requests are ready together, or one depends on another, handle the lower layer first. A higher-layer issue that actually needs the lower release waits for it before merging. Unrelated higher-layer work is not held up. | fact | Followup: RunLanes starts all at once; Lane: MergeFix and MergeVersion wait for a needed lower release; departure for the order of independent handbacks |
| `noRootTicket` | Where do the checkpoint and the handoff go when the human named a list of issues and no root ticket? | Do not create or ask for a root ticket. Put the table and the numbered Waiting on human list in the report to the human, and put each issue's Waiting on human steps on that issue itself. A handoff note is still written only when the issues cannot hold what is left. The first part is a practitioner's choice, since the text only describes the root-ticket case. | assume | Followup: RootKnown `ticketNone` → WriteNote; CommitNote and WaitingListed leave the ticket out; Report |
| `notServed` | What happens when the publish fails for another reason than a missing trusted publisher, or npm does not serve the versions after a green job? | Mark the release Waiting on human with what was seen (job log or npm view output) and the next step; do not fail the run, and carry on with the other repositories. This is practice, not text. Allow a few minutes of retries on npm view first, because registry propagation can lag, and do not report the version as released until npm serves it. | fact | Lane: ConfirmPublish `notServed` → PostReleaseWait, with retries in its brief |
| `noBranchName` | What happens to the rest of a lane when the human gives no other branch name? | The lane stops and hands back, and its remaining issues are listed as waiting on human with the reason (a branch name is needed). Work that already merged in that repository is still released in the usual way. | fact | Lane: AskBranch `branchRefused` → ParkRest → OpenVersion |
| `releaseAfterBlock` | When a lane's last issue is left waiting on human, is the repository still released with what merged before it? | Yes: release what merged. The process aims at fixes being merged and released, and an unmerged pull request is not part of the version pull request, so it need not hold the others back. The stop applies to further issue work on the blocked branch. The exception is the text's own: a release needing a brand-new package's first publish is left open. This is practice, not explicit text. | fact | Lane: RestOfLane `noneLeft` → OpenVersion; RouteRelease `firstPublish` leaves it open |

## Outside systems and their fakes

- github: The repositories, their issues, pull requests and CI. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`); agents reach it through the start parameter `workspace`.
- npm: The npm registry. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- When handbacks of two lanes are ready together, the lower layer is not put first; a merge or release that needs a lower layer's release waits for it on npm: Parallel children cannot be ordered among themselves; a real dependency is waited for inside the merge steps, as the owner answered. (source: "so lower layers merge and release first")
- A batch is a number on each issue, not an agent of its own: Each issue is worked in its own agent call, so no context holds a whole lane; the release still comes after the last batch. (source: "Split a lane of more than about seven issues into sequential batches")
- Waiting for CI and the publish job is part of an agent's step: The model has no wait without someone to answer; the agent polls in the background as the source says. (source: "Use a background bash until-loop on the check runs")
- The gate's steps appear twice in Lane: for an issue's pull request and for the version pull request: They follow with different steps (the lane merges a fix, the session a release); the briefs and bounds are the same. (source: "Run the gate on it like any other pull request.")

## Assumptions and ambiguities

- A lane whose agent never passes its check does not stop the others; it is listed as waiting on human: The source does not say; the other lanes and the handoff do not depend on it. (source: "Each one ends")
- A reviewer is asked for a reproduction at most twice, then the pull request waits on the human: The source gives no bound and a loop without a person must end. (source: "Ask the reviewer to reproduce the fix through the shipped dependencies.")
- When every named issue is set aside, the run goes straight to the handoff: There is no lane to run, and the reasons still have to be reported. (source: "or is set aside with a stated reason")

## Out of scope

- Lanes have no Agent tool: It explains the source's own runtime; here the process starts the reviewer. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `nothingOpen` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/BriefLanes` | session | big | high | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | big | high | `noteWritten`, `noteNotNeeded` |
| `Followup/CommitNote` | session | small | low | `noteLinked` |
| `Followup/MarkTicket` | session | small | low | `ticketMarked` |
| `Lane/Fix` | lane | big | high | `handedBack`, `stuck` |
| `Lane/NameRisk` | session | big | high | `riskNamed` |
| `Lane/Review` | reviewer | big | high | `reviewed` |
| `Lane/Judge` | session | big | high | `mergeDecided`, `criticalFound`, `reproductionAsked`, `humanNeeded` |
| `Lane/FixCritical` | lane | big | high | `criticalFixed` |
| `Lane/ApplyVerdict` | lane | big | high | `recordPosted` |
| `Lane/MergeFix` | lane | small | low | `fixMerged`, `lowerReleaseMissing` |
| `Lane/ParkIssue` | lane | small | low | `parked` |
| `Lane/ParkRest` | lane | small | low | `restParked` |
| `Lane/OpenVersion` | lane | big | high | `versionHandedBack`, `noVersion` |
| `Lane/ReviewVersion` | reviewer | big | high | `reviewed` |
| `Lane/JudgeVersion` | session | big | high | `mergeDecided`, `criticalFound`, `reproductionAsked`, `humanNeeded` |
| `Lane/FixVersion` | lane | big | high | `criticalFixed` |
| `Lane/ApplyVersionVerdict` | lane | big | high | `recordPosted` |
| `Lane/MergeVersion` | session | small | low | `versionMerged`, `lowerVersionMissing` |
| `Lane/ConfirmPublish` | session | big | high | `versionsServed`, `publisherMissing`, `notServed` |
| `Lane/PostReleaseWait` | session | small | low | `releaseWaitPosted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3112 lines of JSON; 2 process(es), 37 leaves (24 agent), 39 states with composites;
- library: 70 generated files, 11598 lines; 13 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Lane as Lane
  participant Lane_agent as Lane agent
  actor Person
  Followup->>Followup_agent: Collect (request, workspace)
  Followup_agent-->>Followup: Collect_rounds, humanNeeded, laneRuns, lanes, rootTicket, setAside
  Followup->>Followup_agent: Prepare (lanes, workspace)
  Followup_agent-->>Followup: Prepare_rounds, repositories
  Shared-->>Followup: Collate reads lanes/*.md
  Shared-->>Followup: Collate reads waiting/*.md
  Followup->>Followup_agent: BriefLanes (lane-brief.md, batchSize, lanes, repositories, sessionBranch, workspace)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, laneRuns
  loop each item of vars.laneRuns
    Followup->>+Lane: RunLanes spawns Lane (repo, checkout, branch, release, issues, laneBrief, workspace)
      Lane->>Lane_agent: ParkIssue (heldBack, humanSteps, pullRequest, repo, results, ticket, waiting)
      Lane_agent-->>Lane: ParkIssue_rounds, heldBack, results, waiting, waitingComment
      Lane->>Lane_agent: Fix (branch, checkout, filedIssues, laneBrief, newBranch, note, repo, ticket, workspace)
      Lane_agent-->>Lane: Fix_rounds, ciChecks, claim, filedIssues, headSha, humanSteps, newIssues, pullRequest
      Lane->>Lane_agent: NameRisk (note, pullRequest, repo, ticket, workspace)
      Lane_agent-->>Lane: NameRisk_rounds, risk
      Lane->>Lane_agent: OpenVersion (checkout, laneBrief, release, repo, workspace)
      Lane_agent-->>Lane: OpenVersion_rounds, ciChecks, headSha, humanSteps, newPackages, pullRequest, record, reproduction, reviewedSha, risk, ticket
      Lane->>Person: AskBranch: asks askBranch
      Person-->>Lane: answers askBranch
      Lane->>Lane_agent: Review (review.md, headSha, pullRequest, record, repo, reproduction, reviewedSha, risk, ticket, workspace)
      Lane_agent-->>Lane: review.md, Review_rounds, reviewedSha
      Lane->>Lane_agent: ReviewVersion (review.md, headSha, pullRequest, record, repo, reproduction, reviewedSha, risk, workspace)
      Lane_agent-->>Lane: review.md, ReviewVersion_rounds, reviewedSha
      Lane->>Shared: HandBack writes lanes/*.md
      Lane->>Shared: HandBack writes waiting/*.md
      Lane->>Lane_agent: ParkRest (issues, repo, results, taken, waiting)
      Lane_agent-->>Lane: ParkRest_rounds, restComments, results, waiting
      Lane->>Lane_agent: Judge (review.md, filedIssues, pullRequest, record, repo, reproductionAsks, reviewPasses, risk, ticket, workspace)
      Lane_agent-->>Lane: Judge_rounds, filedIssues, gateLine, humanSteps, newIssues, record, reproduction, reproductionAsks, reviewPasses, verdict
      Lane->>Lane_agent: JudgeVersion (review.md, filedIssues, pullRequest, record, repo, risk, versionAsks, versionPasses, workspace)
      Lane_agent-->>Lane: JudgeVersion_rounds, filedIssues, gateLine, humanSteps, newIssues, record, reproduction, verdict, versionAsks, versionPasses
      Lane->>Lane_agent: ApplyVerdict (checkout, headSha, laneBrief, pullRequest, record, repo, ticket, verdict, workspace)
      Lane_agent-->>Lane: ApplyVerdict_rounds, ciChecks, headSha, recordUrl
      Lane->>Lane_agent: FixCritical (checkout, laneBrief, pullRequest, repo, ticket, verdict, workspace)
      Lane_agent-->>Lane: FixCritical_rounds, ciChecks, headSha
      Lane->>Lane_agent: ApplyVersionVerdict (checkout, headSha, laneBrief, pullRequest, record, repo, verdict, workspace)
      Lane_agent-->>Lane: ApplyVersionVerdict_rounds, ciChecks, headSha, recordUrl
      Lane->>Lane_agent: PostReleaseWait (humanSteps, pullRequest, release, repo, waiting)
      Lane_agent-->>Lane: PostReleaseWait_rounds, waiting, waitingComment
      Lane->>Lane_agent: FixVersion (checkout, laneBrief, pullRequest, repo, verdict, workspace)
      Lane_agent-->>Lane: FixVersion_rounds, ciChecks, headSha
      Lane->>Lane_agent: MergeFix (gateFindings, headSha, note, pullRequest, repo, results, ticket, verdict)
      Lane_agent-->>Lane: MergeFix_rounds, closedIssue, gateFindings, humanSteps, mergeCommit, results
      Lane->>Lane_agent: MergeVersion (headSha, pullRequest, release, repo)
      Lane_agent-->>Lane: MergeVersion_rounds, humanSteps, mergeCommit
      Lane->>Lane_agent: ConfirmPublish (mergeCommit, pullRequest, release, repo)
      Lane_agent-->>Lane: ConfirmPublish_rounds, humanSteps, publishJob, releasedVersions
      Note over Lane: again: Fix —stuck→ ParkIssue
      Note over Lane: again: RestOfLane —branchFree→ TakeIssue
      Note over Lane: again: AskBranch —branchGiven→ TakeIssue
      Note over Lane: again: ParkRest —restParked→ OpenVersion
      Note over Lane: again: Judge —passesSpent→ ParkIssue
      Note over Lane: again: Judge —evidenceMissing→ ParkIssue
      Note over Lane: again: Judge —reproductionAsked→ Review
      Note over Lane: again: Judge —humanNeeded→ ParkIssue
      Note over Lane: again: JudgeVersion —evidenceMissing→ PostReleaseWait
      Note over Lane: again: JudgeVersion —reproductionAsked→ ReviewVersion
      Note over Lane: again: JudgeVersion —humanNeeded→ PostReleaseWait
      Note over Lane: again: FixCritical —criticalFixed→ Review
      Note over Lane: again: PostReleaseWait —releaseWaitPosted→ HandBack
      Note over Lane: again: FixVersion —criticalFixed→ ReviewVersion
      Note over Lane: again: MergeFix —lowerReleaseMissing→ ParkIssue
      Note over Lane: again: RouteRelease —firstPublish→ PostReleaseWait
      Note over Lane: again: MoreIssues —issuesLeft→ TakeIssue
      Note over Lane: again: MoreIssues —issuesDone→ OpenVersion
      Note over Lane: again: MergeVersion —lowerVersionMissing→ PostReleaseWait
      Note over Lane: again: ConfirmPublish —versionsServed→ HandBack
      Note over Lane: again: ConfirmPublish —publisherMissing→ PostReleaseWait
      Note over Lane: again: ConfirmPublish —notServed→ PostReleaseWait
    Lane-->>-Followup: checkFailed | failed | waitingOnHuman | resolved (RunLanes joins)
  end
  Followup->>Followup_agent: Checkpoint (progress.md, waiting.md, rootTicket, workspace)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: WriteNote (handoff.md, progress.md, waiting.md, rootTicket, workspace)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds
  Followup->>Followup_agent: CommitNote (handoff.md, rootTicket, sessionBranch, workspace)
  Followup_agent-->>Followup: CommitNote_rounds, noteCommentUrl, noteUrl
  Followup->>Followup_agent: MarkTicket (waiting.md, rootTicket)
  Followup_agent-->>Followup: MarkTicket_rounds, labelRecord
  Note over Followup: again: RunLanes —lanesResolved→ Collate
  Note over Followup: again: RunLanes —laneWaits→ Collate
  Note over Followup: again: Checkpoint —checkpointed→ WriteNote
  Note over Followup: again: CommitNote —noteLinked→ WaitingListed
  Note over Followup: again: MarkTicket —ticketMarked→ Report
```

