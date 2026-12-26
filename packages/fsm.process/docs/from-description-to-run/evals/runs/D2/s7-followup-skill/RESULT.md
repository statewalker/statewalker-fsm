# RESULT

Verified: 3 process(es) compiled by the D compiler from `model.json` (2646 lines) into 71 files (9591 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Followup 45 pairs, 20 covering routes; Gate 26 pairs, 13 covering routes; Lane 50 pairs, 22 covering routes; 23 ms)
cases: ok (39 table leaves, 17568 cases, 12 from cases.json; 873 ms)
  paths-needed: 45 crossings, 7 covered, 38 no path checks; keep 2 of 14 paths: commit-note-revised, real-resolved
  NEEDED      Followup: var repositories (Prepare → BriefLanes): no path checks it where it is used
  NEEDED      Followup: var lanePlans (BriefLanes → RunLanes): no path checks it where it is used
  NEEDED      Followup: file lane-brief.md (BriefLanes → RunLanes): no path checks it where it is used
  NEEDED      Followup: parameter repo of Lane (RunLanes → Lane/Open, Lane/GateIssue, Lane/TakeRecord, Lane/RecordMerge, Lane/AskBranch, Lane/GateVersion, Lane/TakeVersionRecord, Lane/HandBack): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Lane (RunLanes → Lane/GateIssue, Lane/GateVersion): no path checks it where it is used
  NEEDED      Followup: parameter sessionBranch of Lane (RunLanes → Lane/Open): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (RunLanes → Lane/Open, Lane/NextIssue, Lane/RestLeft, Lane/AskBranch): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (RunLanes → Lane/GateIssue, Lane/GateVersion): no path checks it where it is used
  NEEDED      Followup: parameter projectRoot of Lane (RunLanes → Lane/GateIssue, Lane/GateVersion): no path checks it where it is used
  NEEDED      Gate: var head (Review, FixForMerge, FixCritical → Review, Pass): no path checks it where it is used
  NEEDED      Gate: var humanSteps (Hold → RecordHeld): no path checks it where it is used
  NEEDED      Gate: file findings.md (Review → Judge): no path checks it where it is used
  NEEDED      Gate: file verdict.md (Judge → Review, FixForMerge, FixCritical, Hold, Pass, RecordHeld): no path checks it where it is used
  NEEDED      Lane: var position (Open, NextIssue → NextIssue, RestLeft): no path checks it where it is used
  NEEDED      Lane: var branch (Open, AskBranch → Work, AskBranch): no path checks it where it is used
  NEEDED      Lane: var rows (Open, GateIssue, RecordMerge, AskBranch → GateIssue, RecordMerge, AskBranch, HandBack): no path checks it where it is used
  NEEDED      Lane: var gateKeys (Open, GateIssue → GateIssue, HandBack): no path checks it where it is used
  NEEDED      Lane: var filedAll (Open, GateIssue → GateIssue, HandBack): no path checks it where it is used
  NEEDED      Lane: var issue (Open, NextIssue → Work, GateIssue, Merge, RecordMerge): no path checks it where it is used
  NEEDED      Lane: var pr (Work → GateIssue, TakeRecord, Merge, RecordMerge, AskBranch): no path checks it where it is used
  NEEDED      Lane: var headSha (Work → GateIssue): no path checks it where it is used
  NEEDED      Lane: var risk (Work → GateIssue): no path checks it where it is used
  NEEDED      Lane: var filed (Work → GateIssue): no path checks it where it is used
  NEEDED      Lane: var mergeCommit (Merge → RecordMerge): no path checks it where it is used
  NEEDED      Lane: var versionPr (FindVersion → GateVersion, AskFirstPublish, TakeVersionRecord, MergeVersion, AskTrust, HandBack): no path checks it where it is used
  NEEDED      Lane: var versionSha (FindVersion → GateVersion): no path checks it where it is used
  NEEDED      Lane: var newPackages (FindVersion → FirstPublish, AskFirstPublish): no path checks it where it is used
  NEEDED      Lane: var releaseWait (AskFirstPublish, AskTrust → HandBack): no path checks it where it is used
  NEEDED      Lane: var versionCommit (MergeVersion → ConfirmPublish): no path checks it where it is used
  NEEDED      Lane: var published (ConfirmPublish → HandBack): no path checks it where it is used
  NEEDED      Lane: var missingPackages (ConfirmPublish → AskTrust): no path checks it where it is used
  NEEDED      Lane: file gate-record.md (TakeRecord, TakeVersionRecord → Merge, MergeVersion): no path checks it where it is used
  NEEDED      Lane: parameter key of Gate (GateIssue → Gate/Pass, Gate/RecordHeld): no path checks it where it is used
  NEEDED      Lane: parameter repo of Gate (GateIssue → Gate/Pass, Gate/RecordHeld): no path checks it where it is used
  NEEDED      Lane: parameter pr of Gate (GateIssue → Gate/Pass, Gate/RecordHeld): no path checks it where it is used
  NEEDED      Lane: parameter key of Gate (GateVersion → Gate/Pass, Gate/RecordHeld): no path checks it where it is used
  NEEDED      Lane: parameter repo of Gate (GateVersion → Gate/Pass, Gate/RecordHeld): no path checks it where it is used
  NEEDED      Lane: parameter pr of Gate (GateVersion → Gate/Pass, Gate/RecordHeld): no path checks it where it is used
PASS       brief-lanes-revised (resolved)
PASS       check-failed (checkFailed)
PASS       collect-revised (resolved)
PASS       commit-note-revised (resolved)
PASS       draft-checkpoint-revised (resolved)
PASS       draft-note-revised (resolved)
PASS       failed (failed)
PASS       post-checkpoint-checkpointed (resolved)
PASS       post-checkpoint-revised (resolved)
PASS       prepare-revised (resolved)
PASS       resolved (resolved)
PASS       run-lanes-lanes-done (resolved)
PASS       waiting-on-human (waitingOnHuman)
  unproved  Followup: 19 of 45 pair(s) no path's trace takes, each on a covering route: Prepare:failed, BriefLanes:failed, DraftCheckpoint:failed, RunLanes:laneStopped, RunLanes:childFailed, Prepare:checkFailed, BriefLanes:checkFailed, DraftNote:failed, PostCheckpoint:failed, DraftCheckpoint:checkFailed, CommitNote:failed, AnyWaiting:ticketWaits …
  unproved  Gate: 23 of 26 pair(s) no path's trace takes, each on a covering route: Review:revise, Review:failed, Judge:fixThenMerge, Judge:passesSpent, Judge:criticalFix, Judge:needsHuman, Judge:revise, Judge:failed, FixForMerge:fixed, FixForMerge:revise, FixForMerge:failed, Hold:holdPosted …
  unproved  Lane: 36 of 50 pair(s) no path's trace takes, each on a covering route: Work:revise, Work:failed, GateIssue:gateHeld, GateIssue:childFailed, RestLeft:restWaits, RestLeft:noRest, Work:checkFailed, Merge:revise, Merge:failed, AskBranch:branchGiven, AskBranch:branchRefused, AskBranch:reask …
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
| `run-lanes-lanes-done` | `resolved` | `RunLanes` sends `lanesDone` back to `Gather` once |
| `post-checkpoint-checkpointed` | `resolved` | `PostCheckpoint` sends `checkpointed` back to `DraftNote` once |
| `collect-revised` | `resolved` | `Collect`'s check sends a malformed answer back once |
| `prepare-revised` | `resolved` | `Prepare`'s check sends a malformed answer back once |
| `brief-lanes-revised` | `resolved` | `BriefLanes`'s check sends a malformed answer back once |
| `draft-checkpoint-revised` | `resolved` | `DraftCheckpoint`'s check sends a malformed answer back once |
| `post-checkpoint-revised` | `resolved` | `PostCheckpoint`'s check sends a malformed answer back once |
| `draft-note-revised` | `resolved` | `DraftNote`'s check sends a malformed answer back once |
| `commit-note-revised` | `resolved` | `CommitNote`'s check sends a malformed answer back once |
| `mark-ticket-revised` | `resolved` | `MarkTicket`'s check sends a malformed answer back once |

Notes:
- path mark-ticket-revised dropped: not realizable by the generated data (RootNamed sends ticketNamed, not noTicket)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Does "at most three passes" count the first review? | Three reviews in all: the first and two re-verifications. The text says "re-verify after a critical fix (at most three passes)" and "a critical finding is still open after three passes" but does not say whether the first review counts. This reading is the tighter bound and hands a stubborn critical finding to the human sooner. If docs/process/merging.md defines the count, it takes precedence. | assume | Gate: loop verifyRounds on Judge.criticalFix, bound 2, then passesSpent to Hold. |
| `noRootTicket` | When the human names only a list of issues, where does the hand-off go? | Only in the report to the human, leading with what is blocked on them. Each blocked issue already carries its own "Waiting on human" comment with the exact steps, so there is no need to invent a root ticket or to overload the first issue with the summary. The handoff note is still written if the text's condition is met ("only when the issues can't hold what is left"). | assume | Followup: RootNamed.noTicket goes to DraftNote, posting no checkpoint; CommitNote comments and AnyWaiting marks only with a root ticket; Report leads with what is blocked. |
| `noOtherBranch` | When the human gives no other branch name for a blocked lane, is what it already merged still released? | Yes: skip that repository's remaining issues, mark them as waiting on the human for a branch name, and go on to release what has already merged. The process exists to "fix, gate, merge, release, hand off" and step 5 is "Release each repository". The version pull request is separate from the blocked session branch, and the open, unmerged pull request is not part of the release. | assume | Lane: AskBranch.branchRefused marks each remaining issue in rows as waiting on human and goes to FindVersion. |

## Outside systems and their fakes

- github: The repositories, their issues, pull requests and CI, reached with gh. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`); agents reach it through the start parameter `reposDir`.
- npm: The npm registry the packages are published to. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- project: The project's process documents and the skill's briefs. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `projectRoot`.

## Departures (what the model cannot express)

- Lanes carry the layer order in the lanes list, but no rule holds a higher layer's merge until a lower layer's release: The source starts every lane at once; parallel children cannot be ordered between them. (source: "so lower layers merge and release first")
- A lane is not split into batches of seven issues: Each issue is a fresh agent call in the lane's sequence, so no context holds them all; the lane's end owns the release. (source: "Split a lane of more than about seven issues into sequential batches")
- add_repo, and registering a repository, are named in the brief of Prepare only: They are tools of the source's own runtime; the model offers the agent a shell. (source: "attach it with `add_repo`")
- The bound of three review passes is fixed in the model; a count docs/process/merging.md defines does not change it: A loop's bound is a number of the model, and that document is not at hand: set the bound of verifyRounds to its count if it gives one. (source: "at most three passes")

## Assumptions and ambiguities

- A lane that stops without results is reported as waiting on human, and the hand-off goes on: The source does not say what happens to a lane that fails; the other lanes' results still count. (source: "Done when every lane is running")
- A repository with no version pull request open has nothing to release: The source describes the release only for a version pull request. (source: "its repository's version pull request")
- A lane whose last issue is held still releases what it merged: The open pull request blocks only the lane's branch, and no issue needs that branch any more. (source: "A pull request left open blocks the branch")
- Waiting on human for a version pull request is commented on the pull request itself: It has no issue of its own. (source: "`Waiting on human` on its issue")

## Out of scope

- Launching lanes and reviewers as background subagents: The engine runs the children and the agents. (source: "lanes have no Agent tool to launch a reviewer")
- Subagents return their findings as text in their final message: The reviewer hands its findings over in findings.md, which the engine passes on. (source: "subagents return their findings as text in their final message")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `noneReady` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/BriefLanes` | session | big | high | `briefed` |
| `Followup/DraftCheckpoint` | session | big | high | `checkpointDrafted` |
| `Followup/PostCheckpoint` | session | small | low | `checkpointed` |
| `Followup/DraftNote` | session | big | high | `noteDrafted`, `noteNotNeeded` |
| `Followup/CommitNote` | session | small | low | `noteLinked` |
| `Followup/MarkTicket` | session | small | low | `marked` |
| `Lane/Work` | lane | big | high | `workHandedBack` |
| `Lane/Merge` | lane | small | low | `merged` |
| `Lane/FindVersion` | lane | small | low | `versionHandedBack`, `nothingToRelease` |
| `Lane/AskFirstPublish` | session | small | low | `firstPublishAsked` |
| `Lane/MergeVersion` | session | small | low | `versionMerged` |
| `Lane/ConfirmPublish` | session | small | low | `versionsServed`, `publisherMissing` |
| `Lane/AskTrust` | session | small | low | `trustAsked` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `mergeNow`, `fixThenMerge`, `criticalFix`, `needsHuman` |
| `Gate/FixForMerge` | lane | big | high | `fixed` |
| `Gate/FixCritical` | lane | big | high | `criticalFixed` |
| `Gate/Hold` | session | small | low | `holdPosted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2646 lines of JSON; 3 process(es), 39 leaves (20 agent), 42 states with composites;
- library: 71 generated files, 9591 lines; 13 generated paths.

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
  Followup->>Followup_agent: Collect (set-aside.md)
  Followup_agent-->>Followup: set-aside.md, Collect_rounds, lanes, rootTicket
  Followup->>Followup_agent: Prepare (lanes)
  Followup_agent-->>Followup: Prepare_rounds, repositories
  Shared-->>Followup: Gather reads lanes/*.md
  Followup->>Followup_agent: BriefLanes (lane-brief.md, lanes, repositories)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, lanePlans
  Followup->>Followup_agent: DraftCheckpoint (checkpoint.md, results.md)
  Followup_agent-->>Followup: checkpoint.md, DraftCheckpoint_rounds, waiting
  loop each item of vars.lanePlans.filter(q, vars.lanes.exists(l, l.repo == q.repo))
    Followup->>+Lane: RunLanes spawns Lane (repo, checkout, sessionBranch, issues, notes, release, laneBrief, projectRoot)
      Lane->>Lane_agent: Work (branch, issue)
      Lane_agent-->>Lane: Work_rounds, filed, headSha, pr, risk
      loop each item of [vars.pr]
        Lane->>+Gate: GateIssue spawns Gate (key, repo, pr, headSha, ticket, risk, checkout, projectRoot, laneBrief)
          Gate->>Gate_agent: Review (findings.md, head, reviewedSha)
          Gate_agent-->>Gate: findings.md, Review_rounds, head, reviewedSha
          Gate->>Gate_agent: Judge (findings.md, verdict.md, verifyRounds)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, verifyRounds
          Gate->>Shared: Pass writes gate/*.md
          Gate->>Gate_agent: FixForMerge (verdict.md)
          Gate_agent-->>Gate: FixForMerge_rounds, head
          Gate->>Gate_agent: Hold
          Gate_agent-->>Gate: Hold_rounds, humanSteps
          Gate->>Gate_agent: FixCritical (verdict.md)
          Gate_agent-->>Gate: FixCritical_rounds, head
          Gate->>Shared: RecordHeld writes gate/*.md
          Note over Gate: again: Judge —needsHuman→ Hold
          Note over Gate: again: FixForMerge —fixed→ Pass
          Note over Gate: again: FixCritical —criticalFixed→ Review
        Gate-->>-Lane: checkFailed | failed | passed | held (GateIssue joins)
      end
      Shared-->>Lane: TakeRecord reads gate/*-*.md
      Lane->>Lane_agent: Merge (gate-record.md, issue, pr)
      Lane_agent-->>Lane: Merge_rounds, issueState, mergeCommit
      Lane->>Person: AskBranch: asks askBranch
      Person-->>Lane: answers askBranch
      Lane->>Lane_agent: FindVersion
      Lane_agent-->>Lane: FindVersion_rounds, newPackages, versionPr, versionSha
      loop each item of [vars.versionPr]
        Lane->>+Gate: GateVersion spawns Gate (key, repo, pr, headSha, ticket, risk, checkout, projectRoot, laneBrief)
          Gate->>Gate_agent: Review (findings.md, head, reviewedSha)
          Gate_agent-->>Gate: findings.md, Review_rounds, head, reviewedSha
          Gate->>Gate_agent: Judge (findings.md, verdict.md, verifyRounds)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, verifyRounds
          Gate->>Shared: Pass writes gate/*.md
          Gate->>Gate_agent: FixForMerge (verdict.md)
          Gate_agent-->>Gate: FixForMerge_rounds, head
          Gate->>Gate_agent: Hold
          Gate_agent-->>Gate: Hold_rounds, humanSteps
          Gate->>Gate_agent: FixCritical (verdict.md)
          Gate_agent-->>Gate: FixCritical_rounds, head
          Gate->>Shared: RecordHeld writes gate/*.md
          Note over Gate: again: Judge —needsHuman→ Hold
          Note over Gate: again: FixForMerge —fixed→ Pass
          Note over Gate: again: FixCritical —criticalFixed→ Review
        Gate-->>-Lane: checkFailed | failed | passed | held (GateVersion joins)
      end
      Shared-->>Lane: HandBack reads gate/*-*.md
      Shared-->>Lane: HandBack reads gate/*.md
      Lane->>Shared: HandBack writes lanes/*.md
      Lane->>Lane_agent: AskFirstPublish (newPackages, versionPr)
      Lane_agent-->>Lane: AskFirstPublish_rounds, releaseWait
      Shared-->>Lane: TakeVersionRecord reads gate/*-*.md
      Lane->>Lane_agent: MergeVersion (gate-record.md, versionPr)
      Lane_agent-->>Lane: MergeVersion_rounds, versionCommit
      Lane->>Lane_agent: ConfirmPublish (versionCommit)
      Lane_agent-->>Lane: ConfirmPublish_rounds, missingPackages, published
      Lane->>Lane_agent: AskTrust (missingPackages, versionPr)
      Lane_agent-->>Lane: AskTrust_rounds, releaseWait
      Note over Lane: again: AskBranch —branchRefused→ FindVersion
      Note over Lane: again: RecordMerge —mergeRecorded→ NextIssue
      Note over Lane: again: NextIssue —issueLeft→ Work
      Note over Lane: again: NextIssue —issuesDone→ FindVersion
      Note over Lane: again: GateVersion —gateHeld→ HandBack
      Note over Lane: again: AskFirstPublish —firstPublishAsked→ HandBack
      Note over Lane: again: ConfirmPublish —versionsServed→ HandBack
      Note over Lane: again: AskTrust —trustAsked→ HandBack
    Lane-->>-Followup: checkFailed | failed | childFailed | handedBack (RunLanes joins)
  end
  Followup->>Followup_agent: DraftNote (checkpoint.md, handoff-note.md, results.md)
  Followup_agent-->>Followup: handoff-note.md, DraftNote_rounds
  Followup->>Followup_agent: PostCheckpoint (checkpoint.md, rootTicket)
  Followup_agent-->>Followup: PostCheckpoint_rounds, checkpointUrl
  Followup->>Followup_agent: CommitNote (handoff-note.md, rootTicket)
  Followup_agent-->>Followup: CommitNote_rounds, noteCommentUrl, noteCommit
  Followup->>Followup_agent: MarkTicket (rootTicket, waiting)
  Followup_agent-->>Followup: MarkTicket_rounds, humanMark
  Note over Followup: again: RunLanes —lanesDone→ Gather
  Note over Followup: again: RunLanes —laneStopped→ Gather
  Note over Followup: again: PostCheckpoint —checkpointed→ DraftNote
  Note over Followup: again: CommitNote —noteLinked→ AnyWaiting
  Note over Followup: again: MarkTicket —marked→ Report
```

