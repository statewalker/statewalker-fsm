# RESULT

Verified: 3 process(es) compiled by the D compiler from `model.json` (2648 lines) into 78 files (10857 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Followup 41 pairs, 19 covering routes; Gate 32 pairs, 14 covering routes; Lane 56 pairs, 28 covering routes; 20 ms)
cases: ok (38 table leaves, 22104 cases, 24 from cases.json; 1113 ms)
  paths-needed: 50 crossings, 12 covered, 38 no path checks; keep 3 of 19 paths: lane-lane-done-2, link-note-note-linked, real-run-lanes-lanes-done
  NEEDED      Followup: parameter repo of Lane (RunLanes → Lane/AskBranch, Lane/GateIssue, Lane/GateVersion, Lane/ReportLane): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (RunLanes → Lane/Prepare): no path checks it where it is used
  NEEDED      Followup: parameter workspace of Lane (RunLanes → Lane/GateIssue, Lane/GateVersion): no path checks it where it is used
  NEEDED      Followup: parameter sessionBranch of Lane (RunLanes → Lane/AskBranch): no path checks it where it is used
  NEEDED      Gate: var reviewedSha (Review → BriefReviewer, Judge): no path checks it where it is used
  NEEDED      Gate: var afterFix (Judge → AfterFixes): no path checks it where it is used
  NEEDED      Gate: var gateFiled (Judge → ReportCleared, ReportWaiting): no path checks it where it is used
  NEEDED      Gate: var fixedSha (ApplyFixes → BriefReviewer, Review, PostRecord): no path checks it where it is used
  NEEDED      Gate: var recordUrl (PostRecord → ReportCleared): no path checks it where it is used
  NEEDED      Gate: var waitingUrl (CommentWaiting → ReportWaiting): no path checks it where it is used
  NEEDED      Gate: file reviewer-brief.md (BriefReviewer → Review): no path checks it where it is used
  NEEDED      Gate: file findings.md (Review → Judge): no path checks it where it is used
  NEEDED      Gate: file verdict.md (Judge → BriefReviewer, ApplyFixes, PostRecord, CommentWaiting, ReportCleared, ReportWaiting): no path checks it where it is used
  NEEDED      Lane: var branchBlocked (Prepare, AskBranch, GateIssue → NextIssue): no path checks it where it is used
  NEEDED      Lane: var laneWaiting (Prepare, GateIssue, GateVersion, ConfirmPublish, CommentFirstPublish → LaneState): no path checks it where it is used
  NEEDED      Lane: var gated (Prepare, GateIssue, GateVersion → GateIssue, GateVersion, ReportLane): no path checks it where it is used
  NEEDED      Lane: var filed (Prepare, Fix → Fix, ReportLane): no path checks it where it is used
  NEEDED      Lane: var openPull (Prepare, GateIssue → AskBranch): no path checks it where it is used
  NEEDED      Lane: var issue (Prepare, NextIssue → Claim, Fix, GateIssue, Merge): no path checks it where it is used
  NEEDED      Lane: var remaining (Prepare, NextIssue → NextIssue, AskBranch, ReportLane): no path checks it where it is used
  NEEDED      Lane: var checkout (Prepare → Fix, GateIssue, HandVersion, GateVersion): no path checks it where it is used
  NEEDED      Lane: var pullRequest (Fix → GateIssue, Merge): no path checks it where it is used
  NEEDED      Lane: var headSha (Fix → GateIssue): no path checks it where it is used
  NEEDED      Lane: var release (HandVersion, GateVersion, ConfirmPublish, CommentFirstPublish, CommentPublisher → CommentPublisher, ReportLane): no path checks it where it is used
  NEEDED      Lane: var versionPull (HandVersion → GateVersion, MergeVersion, CommentFirstPublish, CommentPublisher): no path checks it where it is used
  NEEDED      Lane: var versionSha (HandVersion → GateVersion): no path checks it where it is used
  NEEDED      Lane: var packages (HandVersion → ConfirmPublish): no path checks it where it is used
  NEEDED      Lane: var newPackages (HandVersion → FirstPublish, CommentFirstPublish): no path checks it where it is used
  NEEDED      Lane: var versionMergeSha (MergeVersion → ConfirmPublish): no path checks it where it is used
  NEEDED      Lane: file repository.md (Prepare → Fix, HandVersion, ConfirmPublish, CommentFirstPublish, CommentPublisher): no path checks it where it is used
  NEEDED      Lane: parameter repo of Gate (GateIssue → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter pullRequest of Gate (GateIssue → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (GateIssue → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter key of Gate (GateIssue → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter repo of Gate (GateVersion → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter pullRequest of Gate (GateVersion → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (GateVersion → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
  NEEDED      Lane: parameter key of Gate (GateVersion → Gate/ReportCleared, Gate/ReportWaiting): no path checks it where it is used
PASS       check-failed (checkFailed)
PASS       checkpoint-revised (resolved)
PASS       collect-revised (resolved)
PASS       failed (failed)
PASS       lane-lane-done-4 (resolved)
PASS       link-note-note-linked (resolved)
PASS       link-note-revised (resolved)
PASS       resolved (resolved)
PASS       run-lanes-child-failed (childFailed)
PASS       run-lanes-lanes-done (resolved)
PASS       summarize-revised (resolved)
PASS       write-lane-brief-revised (resolved)
PASS       write-note-revised (resolved)
  unproved  Followup: 15 of 41 pair(s) no path's trace takes, each on a covering route: WriteLaneBrief:failed, Summarize:failed, WriteLaneBrief:checkFailed, Checkpoint:failed, Summarize:checkFailed, WriteNote:failed, WaitingLeft:humanNeeded, LinkNote:failed, Checkpoint:checkFailed, MarkTicket:ticketMarked, MarkTicket:revise, MarkTicket:failed …
  unproved  Gate: 27 of 32 pair(s) no path's trace takes, each on a covering route: BriefReviewer:revise, BriefReviewer:failed, Review:revise, Review:failed, Judge:fixDecided, Judge:criticalOpen, Judge:reverifyDecided, Judge:waitDecided, Judge:revise, Judge:failed, BriefReviewer:checkFailed, PostRecord:revise …
  unproved  Lane: 37 of 56 pair(s) no path's trace takes, each on a covering route: Prepare:revise, Claim:revise, Claim:failed, Fix:revise, Fix:failed, Prepare:checkFailed, GateIssue:issueWaiting, GateIssue:childFailed, Claim:checkFailed, Merge:revise, Merge:failed, NextIssue:branchIsBlocked …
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
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `run-lanes-lanes-done` | `resolved` | `RunLanes` sends `lanesDone` back to `Gather` once |
| `link-note-note-linked` | `resolved` | `LinkNote` sends `noteLinked` back to `WaitingLeft` once |
| `collect-revised` | `resolved` | `Collect`'s check sends a malformed answer back once |
| `write-lane-brief-revised` | `resolved` | `WriteLaneBrief`'s check sends a malformed answer back once |
| `summarize-revised` | `resolved` | `Summarize`'s check sends a malformed answer back once |
| `checkpoint-revised` | `resolved` | `Checkpoint`'s check sends a malformed answer back once |
| `write-note-revised` | `resolved` | `WriteNote`'s check sends a malformed answer back once |
| `link-note-revised` | `resolved` | `LinkNote`'s check sends a malformed answer back once |
| `run-lanes-child-failed` | `childFailed` | `RunLanes` sends `childFailed` (speculative) |
| `lane-lane-done` | `resolved` | in each Lane, `NextIssue` sends `branchIsBlocked`, on the route of `run-lanes-lanes-done` (speculative) |
| `lane-lane-done-2` | `resolved` | in each Lane, `NextIssue` sends `issueLeft`, on the route of `run-lanes-lanes-done` (speculative) |
| `lane-lane-done-3` | `resolved` | in each Lane, `AskBranch` sends `branchNamed`, on the route of `run-lanes-lanes-done` (speculative) |
| `lane-lane-done-4` | `resolved` | in each Lane, `FirstPublish` sends `allPublished`, on the route of `run-lanes-lanes-done` (speculative) |
| `lane-lane-done-5` | `resolved` | in each Lane, `ConfirmPublish` sends `publisherMissing`, on the route of `run-lanes-lanes-done` (speculative) |
| `lane-lane-done-6` | `resolved` | in each Lane, `ConfirmPublish` sends `notServed`, on the route of `run-lanes-lanes-done` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
lane-lane-done: FAIL       lane-lane-done (route root.1/NextIssue:branchIsBlocked: not found after Merge;route root.1/AskBranch:branchRefused: not found after Merge;visits root.1/AskBranch: 0, expected 1)
lane-lane-done-2: FAIL       lane-lane-done-2 (route root.1/NextIssue:issueLeft: not found after Merge;route root.1/Claim:claimed: not found after Merge;route root.1/Fix:handedBack: not found after Merge)
lane-lane-done-3: FAIL       lane-lane-done-3 (route root.1/NextIssue:branchIsBlocked: not found after Merge;route root.1/AskBranch:branchNamed: not found after Merge;route root.1/NextIssue:branchIsBlocked: not found after Merge)
lane-lane-done-5: FAIL       lane-lane-done-5 (expected resolved, got waitingOnHuman)
lane-lane-done-6: FAIL       lane-lane-done-6 (expected resolved, got waitingOnHuman)
```

Notes:
- no writer of waiting before it is read
- run-lanes-lane-left-waiting: Lane's agents play their default rows
- path waiting-on-human dropped: not realizable by the generated data (Finish sends resolved, not waitingOnHuman)
- path run-lanes-lane-left-waiting dropped: not realizable by the generated data (Finish sends waitingOnHuman, not resolved)
- path mark-ticket-ticket-marked dropped: not realizable by the generated data (WaitingLeft sends nothingWaits, not humanNeeded)
- path mark-ticket-revised dropped: not realizable by the generated data (WaitingLeft sends nothingWaits, not humanNeeded)
- path mark-ticket-ticket-marked-2 dropped: not realizable by the generated data (WaitingLeft sends nothingWaits, not humanNeeded)
- path mark-ticket-revised-2 dropped: not realizable by the generated data (WaitingLeft sends nothingWaits, not humanNeeded)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `noRootTicket` | When the human names a list of issues and no root ticket, where do the checkpoint, the note's link and the label go? | Nowhere: only the report to the human. There is no root ticket to checkpoint, link or label, so do not pick or request one. Each blocked issue still gets its own `Waiting on human` comment ("left open with `Waiting on human` on its issue"), and the report carries the step 6 table and the numbered Waiting on human list, leading with what is blocked. The text is silent on the no-ticket case; this is the smallest choice that does not stall the run. | assume | Followup RootTicket: noRoot goes to Report; Gate CommentWaiting still comments on each blocked issue. |
| `notServed` | What happens when npm does not serve a new version for a reason other than a missing trusted publisher? | It waits on the human and goes in the hand-off's numbered list, with what was observed and the next step. First re-check `npm view` for a few minutes, since registry propagation can lag behind a green job (practice, not text). The text says "A green job is not proof that npm serves the versions", so the release is not done until npm serves them. If the cause turns out to be a defect in the repository's release setup, also file it as a new issue after a duplicate check; do not improvise a release fix in the lane. | assume | Lane ConfirmPublish: its brief re-checks npm view and files a release-setup defect; notServed sets laneWaiting, and the release text reaches the hand-off list. |
| `releaseWithOpenPull` | When an issue's pull request is left waiting on the human and the lane's other issues are finished, is the repository still released? | Yes, release what merged. Step 5 is "Release each repository" and its version pull request covers only merged changes, so an unmerged pull request is not shipped by it and merged, closed fixes should not be held back. The gate still runs on the version pull request, and the first-publish and trusted-publisher exceptions in step 5 still apply. | fact | Lane NextIssue: noneLeft goes to Release whether or not a pull request stayed open. |
| `noBranchName` | When the human gives no other branch name, what happens to the rest of the lane? | The rest is set aside and what merged is released. The unstarted issues are listed as Waiting on human ("give another branch name"), because the text says to ask "before starting the rest of that lane". This blocks starting more issues, not releasing merged work: the version pull request does not use the session branch, and the process aims to get merged fixes released. | assume | Lane AskBranch: branchRefused goes to Release; ReportLane lists the unstarted issues as Waiting on human, and LaneState ends laneWaits. |

## Outside systems and their fakes

- github: The repositories, issues, pull requests and CI runs on GitHub. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- npm: The npm registry serving the released packages. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- docs: The workspace: the process documents, the skill's brief templates and the checkouts. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `workspace`.

## Departures (what the model cannot express)

- Lanes run at the same time, so lower layers merging and releasing first is an order of the lanes, not enforced between them.: Parallel children cannot wait for each other. (source: "so lower layers merge and release first")
- A lane of more than about seven issues is not split into batches; each issue is a separate agent step.: The batches exist so that one agent's context does not hold every issue; here no agent step works more than one issue, and the lane's release comes after its last issue. (source: "Split a lane of more than about seven issues into sequential batches")
- Each repository is prepared at the start of its own lane, after the lane brief is written.: Preparation is work per repository; the lane still starts its issues only once it is prepared. (source: "For each repository:")

## Assumptions and ambiguities

- When every issue is set aside, no lane starts and the run goes straight to the hand-off.: The source asks for a stated reason for each, which the report gives. (source: "or is set aside with a stated reason")
- A repository without a version pull request ends its lane with nothing to release.: A repository may publish nothing, or none of its pull requests merged. (source: "A lane's last step hands back its repository's version pull request")

## Out of scope

- That lanes have no Agent tool to launch a reviewer.: It is a reason about the source's own runtime; the gate is a process of its own here. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `allSetAside` |
| `Followup/WriteLaneBrief` | session | normal | medium | `briefed` |
| `Followup/Summarize` | session | normal | medium | `summarized` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | normal | medium | `noteNotNeeded`, `noteCommitted` |
| `Followup/LinkNote` | session | small | low | `noteLinked` |
| `Followup/MarkTicket` | session | small | low | `ticketMarked` |
| `Lane/Prepare` | session | normal | medium | `prepared` |
| `Lane/Claim` | session | small | low | `claimed` |
| `Lane/Fix` | lane | big | high | `handedBack` |
| `Lane/Merge` | lane | small | low | `merged` |
| `Lane/HandVersion` | lane | normal | medium | `versionHandedBack`, `nothingToRelease` |
| `Lane/MergeVersion` | session | small | low | `versionMerged` |
| `Lane/ConfirmPublish` | session | normal | medium | `published`, `publisherMissing`, `notServed` |
| `Lane/CommentFirstPublish` | session | normal | low | `firstPublishAsked` |
| `Lane/CommentPublisher` | session | normal | low | `publisherAsked` |
| `Gate/BriefReviewer` | session | normal | medium | `reviewerBriefed` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `mergeDecided`, `fixDecided`, `reverifyDecided`, `waitDecided` |
| `Gate/ApplyFixes` | lane | big | high | `fixed` |
| `Gate/PostRecord` | lane | small | low | `recordPosted` |
| `Gate/CommentWaiting` | session | normal | low | `waitingPosted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2648 lines of JSON; 3 process(es), 38 leaves (22 agent), 42 states with composites;
- library: 78 generated files, 10857 lines; 18 generated paths.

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
  participant Gate as Gate
  participant Gate_agent as Gate agent
  actor Person
  Followup->>Followup_agent: Collect
  Followup_agent-->>Followup: Collect_rounds, lanes, rootTicket, setAside, waiting
  Followup->>Followup_agent: WriteLaneBrief (lane-brief.md, lanes)
  Followup_agent-->>Followup: lane-brief.md, WriteLaneBrief_rounds
  Shared-->>Followup: Gather reads lanes/*.md
  loop each item of vars.lanes
    Followup->>+Lane: RunLanes spawns Lane (repo, issues, notes, laneBrief, workspace, sessionBranch)
      Lane->>Lane_agent: Prepare (repository.md)
      Lane_agent-->>Lane: repository.md, Prepare_rounds, branchBlocked, checkout, filed, gated, issue, laneWaiting, openPull, remaining
      Lane->>Lane_agent: Claim (issue)
      Lane_agent-->>Lane: Claim_rounds, claimUrl
      Lane->>Lane_agent: Fix (repository.md, branch, checkout, filed, issue)
      Lane_agent-->>Lane: Fix_rounds, filed, filedIssues, headSha, pullRequest
      loop each item of [vars.pullRequest]
        Lane->>+Gate: GateIssue spawns Gate (repo, pullRequest, headSha, ticket, checkout, workspace, key)
          Gate->>Gate_agent: BriefReviewer (reviewer-brief.md, fixedSha, reviewedSha)
          Gate_agent-->>Gate: reviewer-brief.md, BriefReviewer_rounds
          Gate->>Gate_agent: Review (findings.md, reviewer-brief.md, fixedSha)
          Gate_agent-->>Gate: findings.md, Review_rounds, reviewedSha
          Gate->>Gate_agent: Judge (findings.md, verdict.md, gateFiled, reverifications, reviewedSha)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, afterFix, gateFiled, reverifications
          Gate->>Gate_agent: PostRecord (verdict.md, fixedSha)
          Gate_agent-->>Gate: PostRecord_rounds, recordUrl
          Gate->>Gate_agent: ApplyFixes (verdict.md)
          Gate_agent-->>Gate: ApplyFixes_rounds, fixedSha
          Gate->>Gate_agent: CommentWaiting
          Gate_agent-->>Gate: CommentWaiting_rounds, waitingUrl
          Gate->>Shared: ReportCleared writes gates/*.md
          Gate->>Shared: ReportWaiting writes gates/*.md
          Note over Gate: again: Judge —reverifyDecided→ ApplyFixes
          Note over Gate: again: Judge —waitDecided→ CommentWaiting
          Note over Gate: again: AfterFixes —needsReverify→ BriefReviewer
          Note over Gate: again: AfterFixes —readyToMerge→ PostRecord
        Gate-->>-Lane: checkFailed | failed | cleared | leftWaiting (GateIssue joins)
      end
      Lane->>Lane_agent: Merge (issue, pullRequest)
      Lane_agent-->>Lane: Merge_rounds, mergeSha
      Note over Lane: Release
      Lane->>Lane_agent: HandVersion (repository.md, checkout)
      Lane_agent-->>Lane: HandVersion_rounds, newPackages, packages, release, versionPull, versionSha
      loop each item of [vars.versionPull]
        Lane->>+Gate: GateVersion spawns Gate (repo, pullRequest, headSha, ticket, checkout, workspace, key)
          Gate->>Gate_agent: BriefReviewer (reviewer-brief.md, fixedSha, reviewedSha)
          Gate_agent-->>Gate: reviewer-brief.md, BriefReviewer_rounds
          Gate->>Gate_agent: Review (findings.md, reviewer-brief.md, fixedSha)
          Gate_agent-->>Gate: findings.md, Review_rounds, reviewedSha
          Gate->>Gate_agent: Judge (findings.md, verdict.md, gateFiled, reverifications, reviewedSha)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, afterFix, gateFiled, reverifications
          Gate->>Gate_agent: PostRecord (verdict.md, fixedSha)
          Gate_agent-->>Gate: PostRecord_rounds, recordUrl
          Gate->>Gate_agent: ApplyFixes (verdict.md)
          Gate_agent-->>Gate: ApplyFixes_rounds, fixedSha
          Gate->>Gate_agent: CommentWaiting
          Gate_agent-->>Gate: CommentWaiting_rounds, waitingUrl
          Gate->>Shared: ReportCleared writes gates/*.md
          Gate->>Shared: ReportWaiting writes gates/*.md
          Note over Gate: again: Judge —reverifyDecided→ ApplyFixes
          Note over Gate: again: Judge —waitDecided→ CommentWaiting
          Note over Gate: again: AfterFixes —needsReverify→ BriefReviewer
          Note over Gate: again: AfterFixes —readyToMerge→ PostRecord
        Gate-->>-Lane: checkFailed | failed | cleared | leftWaiting (GateVersion joins)
      end
      Lane->>Lane_agent: CommentFirstPublish (repository.md, waiting-comment.md, newPackages, versionPull)
      Lane_agent-->>Lane: waiting-comment.md, CommentFirstPublish_rounds, commentUrl, laneWaiting, release
      Lane->>Lane_agent: MergeVersion (versionPull)
      Lane_agent-->>Lane: MergeVersion_rounds, versionMergeSha
      Lane->>Lane_agent: ConfirmPublish (repository.md, packages, versionMergeSha)
      Lane_agent-->>Lane: ConfirmPublish_rounds, laneWaiting, release
      Lane->>Lane_agent: CommentPublisher (repository.md, waiting-comment.md, release, versionPull)
      Lane_agent-->>Lane: waiting-comment.md, CommentPublisher_rounds, commentUrl, release
      Lane->>Person: AskBranch: asks askBranch
      Person-->>Lane: answers askBranch
      Shared-->>Lane: ReportLane reads gates/*.md
      Lane->>Shared: ReportLane writes lanes/*.md
      Note over Lane: again: Merge —merged→ NextIssue
      Note over Lane: again: NextIssue —issueLeft→ Claim
      Note over Lane: again: Release —versionWaiting→ ReportLane
      Note over Lane: again: Release —published→ ReportLane
      Note over Lane: again: Release —notServed→ ReportLane
      Note over Lane: again: Release —firstPublishAsked→ ReportLane
      Note over Lane: again: Release —publisherAsked→ ReportLane
      Note over Lane: again: AskBranch —branchNamed→ NextIssue
      Note over Lane: again: AskBranch —branchRefused→ Release
    Lane-->>-Followup: checkFailed | failed | childFailed | laneWaits | laneDone (RunLanes joins)
  end
  Followup->>Followup_agent: Summarize (lane-reports.md)
  Followup_agent-->>Followup: Summarize_rounds, filedList, findingsFixed, issueTable, waitingList
  Followup->>Followup_agent: Checkpoint (issueTable, rootTicket, waitingList)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: WriteNote (handoff.md, checkpointUrl, filedList, findingsFixed, issueTable, waitingList)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds, noteLink
  Followup->>Followup_agent: LinkNote (noteLink, rootTicket)
  Followup_agent-->>Followup: LinkNote_rounds, noteCommentUrl
  Followup->>Followup_agent: MarkTicket (rootTicket, waitingList)
  Followup_agent-->>Followup: MarkTicket_rounds, ticketMark
  Note over Followup: again: RunLanes —lanesDone→ Gather
  Note over Followup: again: RunLanes —laneLeftWaiting→ Gather
  Note over Followup: again: WaitingLeft —nothingWaits→ Report
  Note over Followup: again: LinkNote —noteLinked→ WaitingLeft
  Note over Followup: again: MarkTicket —ticketMarked→ Report
```

