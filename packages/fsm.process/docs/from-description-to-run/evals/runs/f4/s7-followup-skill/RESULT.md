# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (3609 lines) into 108 files (23372 lines). 51 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Lane/process.fsm.json: Merge.issueMerged "The lane's pull request is merged and its issue closed." joins two facts ("and its issue closed"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 54 pairs, 20 covering routes; Lane 73 pairs, 34 covering routes; 27 ms)
cases: ok (38 table leaves, 27188 cases, 34 from cases.json; 2973 ms)
  paths-needed: 37 crossings, 23 covered, 14 no path checks; keep 3 of 52 paths: commit-note-check-failed, lane-fix-critical-failed-fix-critical-failed-twice-elsewhere, real-as-given
  NEEDED      Followup: parameter sessionBranch of Lane (Lanes → Lane/Next): no path checks it where it is used
  NEEDED      Lane: var issue (Next → Fix, Merge, Park): no path checks it where it is used
  NEEDED      Lane: var ticket (Next, VersionPr → Park): no path checks it where it is used
  NEEDED      Lane: var stage (Next → Target, Park, Rest): no path checks it where it is used
  NEEDED      Lane: var headSha (Next, Fix, Revise, FixCritical, VersionPr → Review, Judge, Revise, FixCritical, Merge, MergeVersion): no path checks it where it is used
  NEEDED      Lane: var records (Next, Judge → Review, Judge): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (Next, Judge → Review): no path checks it where it is used
  NEEDED      Lane: var waitingOn (Next, Fix, Judge, Merge, VersionPr, MergeVersion, WatchPublish → Park): no path checks it where it is used
  NEEDED      Lane: var passes (Next, Judge → Judge): no path checks it where it is used
  NEEDED      Lane: var firstPublish (Next, VersionPr → Target): no path checks it where it is used
  NEEDED      Lane: var relaunches (Next, Relaunch → Relaunch): no path checks it where it is used
  NEEDED      Lane: var mergeCommit (MergeVersion → WatchPublish): no path checks it where it is used
  NEEDED      Lane: file findings.md (Review → Judge): no path checks it where it is used
  NEEDED      Lane: file verdict.md (Judge → Revise, FixCritical, Merge, MergeVersion): no path checks it where it is used
  branches: 22 decision branches, 22 taken by a path
PASS       as-given (resolved)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       checkpoint-set-aside-check-failed (nothingToDo)
PASS       checkpoint-set-aside-failed (nothingToDo)
PASS       checkpoint-set-aside-revised (nothingToDo)
PASS       collect-revised (resolved)
PASS       commit-note-check-failed (resolved)
PASS       commit-note-failed (resolved)
PASS       commit-note-revised (resolved)
PASS       lane-fix-critical-failed-fix-critical-failed-twice-elsewhere (waitingOnHuman)
PASS       lane-fix-critical-revise (resolved)
PASS       lane-fix-revise (resolved)
PASS       lane-judge-critical-found-twice (resolved)
PASS       lane-judge-critical-still-open-elsewhere (waitingOnHuman)
PASS       lane-judge-failed-judge-failed-twice-elsewhere (waitingOnHuman)
PASS       lane-judge-human-decides-twice-elsewhere (waitingOnHuman)
PASS       lane-judge-revise (resolved)
PASS       lane-merge-lower-layer-missing-twice-elsewhere (waitingOnHuman)
PASS       lane-merge-revise (resolved)
PASS       lane-merge-version-lower-layer-missing-elsewhere (waitingOnHuman)
PASS       lane-merge-version-revise (resolved)
PASS       lane-park-revise-elsewhere (waitingOnHuman)
PASS       lane-relaunch-relaunched-twice (resolved)
PASS       lane-relaunch-reviewer-lost-twice-elsewhere (waitingOnHuman)
PASS       lane-rest-branch-not-needed-twice-elsewhere (waitingOnHuman)
PASS       lane-review-revise (resolved)
PASS       lane-revise-failed-revise-failed-twice-elsewhere (waitingOnHuman)
PASS       lane-revise-revise (resolved)
PASS       lane-revise-revised-twice (resolved)
PASS       lane-target-new-package-elsewhere (waitingOnHuman)
PASS       lane-target-release-passed (resolved)
PASS       lane-version-pr-revise (resolved)
PASS       lane-watch-publish-publish-failed-elsewhere (waitingOnHuman)
PASS       lane-watch-publish-publisher-missing-elsewhere (waitingOnHuman)
PASS       lane-watch-publish-revise (resolved)
PASS       lane-watch-publish-versions-missing-elsewhere (waitingOnHuman)
PASS       link-note-check-failed (resolved)
PASS       link-note-failed (resolved)
PASS       link-note-note-linked (resolved)
PASS       mark-ticket-check-failed (waitingOnHuman)
PASS       mark-ticket-commented-instead (waitingOnHuman)
PASS       mark-ticket-failed (waitingOnHuman)
PASS       mark-ticket-labelled (waitingOnHuman)
PASS       mark-ticket-revised (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       resolved (resolved)
PASS       waiting-on-human (waitingOnHuman)
PASS       write-note-check-failed (resolved)
PASS       write-note-failed (resolved)
AMBIGUOUS  resolved: its checks also pass on lane-judge-critical-found-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Followup: 6 of 54 pair(s) no path's trace takes, each on a covering route: Collect:failed, Prepare:failed, WriteBrief:failed, Lanes:childFailed, Prepare:checkFailed, WriteBrief:checkFailed
  unproved  Lane: 16 of 73 pair(s) no path's trace takes, each on a covering route: VersionPr:failed, Park:failed, Fix:checkFailed, VersionPr:checkFailed, Gate/Review:checkFailed, AskBranch:reask, Park:checkFailed, Merge:failed, MergeVersion:failed, Gate/Judge:checkFailed, WatchPublish:failed, Gate/Revise:checkFailed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Followup/CheckpointSetAside: reasonsPosted → the end nothingToDo: sent as nothingToDo
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `checkpoint-check-failed` | `resolved` | `Checkpoint` sends `checkFailed` back to `Report` once |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` back to `Report` once |
| `commit-note-check-failed` | `resolved` | `CommitNote` sends `checkFailed` back to `Blocked` once |
| `commit-note-failed` | `resolved` | `CommitNote` sends `failed` back to `Blocked` once |
| `link-note-note-linked` | `resolved` | `LinkNote` sends `noteLinked` back to `Blocked` once |
| `link-note-check-failed` | `resolved` | `LinkNote` sends `checkFailed` back to `Blocked` once |
| `link-note-failed` | `resolved` | `LinkNote` sends `failed` back to `Blocked` once |
| `mark-ticket-labelled` | `waitingOnHuman` | `MarkTicket` sends `labelled` back to `Report` once |
| `mark-ticket-commented-instead` | `waitingOnHuman` | `MarkTicket` sends `commentedInstead` back to `Report` once |
| `mark-ticket-check-failed` | `waitingOnHuman` | `MarkTicket` sends `checkFailed` back to `Report` once |
| `mark-ticket-failed` | `waitingOnHuman` | `MarkTicket` sends `failed` back to `Report` once |
| `collect-revised` | `resolved` | the check sends a malformed answer back once: `Collect`, `Prepare`, `WriteBrief` |
| `checkpoint-set-aside-revised` | `nothingToDo` | the check sends a malformed answer back once: `CheckpointSetAside` |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint`, `WriteNote` |
| `commit-note-revised` | `resolved` | the check sends a malformed answer back once: `CommitNote`, `LinkNote` |
| `mark-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `MarkTicket` |
| `checkpoint-set-aside-check-failed` | `nothingToDo` | `CheckpointSetAside` sends `checkFailed` |
| `checkpoint-set-aside-failed` | `nothingToDo` | `CheckpointSetAside` sends `failed` |
| `write-note-check-failed` | `resolved` | `WriteNote` sends `checkFailed` |
| `write-note-failed` | `resolved` | `WriteNote` sends `failed` |
| `lane-judge-critical-still-open-elsewhere` | `waitingOnHuman` | one Lane: loop `passes` spent, `Judge` sends `criticalStillOpen`, on the route of `mark-ticket-labelled` |
| `lane-judge-critical-found-twice` | `resolved` | one Lane: loop `passes` taken twice, on the route of `resolved` |
| `lane-relaunch-relaunched-twice` | `resolved` | one Lane: `Relaunch` sends `relaunched` back to `Review` twice, on the route of `resolved` |
| `lane-relaunch-reviewer-lost-twice-elsewhere` | `waitingOnHuman` | one Lane: `Relaunch` sends `reviewerLost` back to `Park` twice, on the route of `mark-ticket-labelled` |
| `lane-judge-human-decides-twice-elsewhere` | `waitingOnHuman` | one Lane: `Judge` sends `humanDecides` back to `Park` twice, on the route of `mark-ticket-labelled` |
| `lane-revise-revised-twice` | `resolved` | one Lane: `Revise` sends `revised` back to `Target` twice, on the route of `resolved` |
| `lane-merge-lower-layer-missing-twice-elsewhere` | `waitingOnHuman` | one Lane: `Merge` sends `lowerLayerMissing` back to `Park` twice, on the route of `mark-ticket-labelled` |
| `lane-rest-branch-not-needed-twice-elsewhere` | `waitingOnHuman` | one Lane: `Rest` sends `branchNotNeeded` back to `Next` twice, on the route of `mark-ticket-labelled` |
| `lane-judge-failed-judge-failed-twice-elsewhere` | `waitingOnHuman` | one Lane: `JudgeFailed` sends `judgeFailed` back to `Park` twice, on the route of `mark-ticket-labelled` |
| `lane-revise-failed-revise-failed-twice-elsewhere` | `waitingOnHuman` | one Lane: `ReviseFailed` sends `reviseFailed` back to `Park` twice, on the route of `mark-ticket-labelled` |
| `lane-fix-critical-failed-fix-critical-failed-twice-elsewhere` | `waitingOnHuman` | one Lane: `FixCriticalFailed` sends `fixCriticalFailed` back to `Park` twice, on the route of `mark-ticket-labelled` |
| `lane-target-new-package-elsewhere` | `waitingOnHuman` | one Lane: `Target` sends `newPackage`, on the route of `mark-ticket-labelled` |
| `lane-target-release-passed` | `resolved` | one Lane: `Target` sends `releasePassed`, on the route of `resolved` |
| `lane-merge-version-lower-layer-missing-elsewhere` | `waitingOnHuman` | one Lane: `MergeVersion` sends `lowerLayerMissing`, on the route of `mark-ticket-labelled` |
| `lane-watch-publish-publisher-missing-elsewhere` | `waitingOnHuman` | one Lane: `WatchPublish` sends `publisherMissing`, on the route of `mark-ticket-labelled` |
| `lane-watch-publish-publish-failed-elsewhere` | `waitingOnHuman` | one Lane: `WatchPublish` sends `publishFailed`, on the route of `mark-ticket-labelled` |
| `lane-watch-publish-versions-missing-elsewhere` | `waitingOnHuman` | one Lane: `WatchPublish` sends `versionsMissing`, on the route of `mark-ticket-labelled` |
| `lane-fix-revise` | `resolved` | one Lane: the check sends `Fix`'s malformed answer back once, on the route of `resolved` |
| `lane-review-revise` | `resolved` | one Lane: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `lane-judge-revise` | `resolved` | one Lane: the check sends `Judge`'s malformed answer back once, on the route of `resolved` |
| `lane-revise-revise` | `resolved` | one Lane: the check sends `Revise`'s malformed answer back once, on the route of `resolved` |
| `lane-fix-critical-revise` | `resolved` | one Lane: the check sends `FixCritical`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-revise` | `resolved` | one Lane: the check sends `Merge`'s malformed answer back once, on the route of `resolved` |
| `lane-park-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `Park`'s malformed answer back once, on the route of `mark-ticket-labelled` |
| `lane-version-pr-revise` | `resolved` | one Lane: the check sends `VersionPr`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-version-revise` | `resolved` | one Lane: the check sends `MergeVersion`'s malformed answer back once, on the route of `resolved` |
| `lane-watch-publish-revise` | `resolved` | one Lane: the check sends `WatchPublish`'s malformed answer back once, on the route of `resolved` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- no writer of allDone before it is read
- path write-brief-check-failed dropped: not realizable by the generated data (Settle sends waitingOnHuman, not resolved)
- path write-brief-failed dropped: not realizable by the generated data (Settle sends waitingOnHuman, not resolved)
- path collect-failed dropped: not realizable by the generated data (Settle sends waitingOnHuman, not resolved)
- path prepare-check-failed dropped: not realizable by the generated data (Settle sends waitingOnHuman, not resolved)
- path prepare-failed dropped: not realizable by the generated data (Settle sends waitingOnHuman, not resolved)
- path lane-target-new-package-twice dropped: not realizable by the generated data (Lanes: Lane never sends Target:newPackage)
- path lane-target-new-package-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Target:newPackage)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-no-branch-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranch)
- path lane-ask-branch-no-branch-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranch)
- path lane-merge-version-lower-layer-missing-twice dropped: not realizable by the generated data (Lanes: Lane never sends MergeVersion:lowerLayerMissing)
- path lane-merge-version-lower-layer-missing-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends MergeVersion:lowerLayerMissing)
- path lane-watch-publish-publisher-missing-twice dropped: not realizable by the generated data (Lanes: Lane never sends WatchPublish:publisherMissing)
- path lane-watch-publish-publisher-missing-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends WatchPublish:publisherMissing)
- path lane-watch-publish-publish-failed-twice dropped: not realizable by the generated data (Lanes: Lane never sends WatchPublish:publishFailed)
- path lane-watch-publish-publish-failed-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends WatchPublish:publishFailed)
- path lane-watch-publish-versions-missing-twice dropped: not realizable by the generated data (Lanes: Lane never sends WatchPublish:versionsMissing)
- path lane-watch-publish-versions-missing-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends WatchPublish:versionsMissing)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passCount` | Do the three passes of the gate count the first review? | Yes: the first review and at most two re-verifications. The text says 'at most three passes' without saying whether the first counts; counting every reviewer pass is the plain and more conservative reading. If docs/process/merging.md says otherwise, it governs. | assume | Lane: the loop passes on Judge.criticalFound, bound 2; the brief of Judge. |
| `layerOrder` | Lower layers merge and release first, yet every lane starts at once. Must a higher layer's lane wait for the lower ones' release? | No: lanes run side by side. Text: 'Start one background lane per repository, all at once.' The layer order ('so lower layers merge and release first') ranks what is ready: gate and release lower layers first. Practice, not text: where a higher layer's change actually depends on a lower layer's unreleased version, that merge or release waits for it, but the lane still starts. | fact | Followup.Lanes starts every lane at once; Lane.Merge and Lane.MergeVersion wait for a lower layer's version the change depends on, else lowerLayerMissing goes to Park. |
| `noRootTicket` | When the human names only a list of issues, where do the checkpoint and the handoff go? | Only into the report to the human; do not file a new root ticket. Each issue still carries its own state and any 'Waiting on human' steps, and a handoff note is written only when the issues can't hold what is left. | assume | Followup.RootTicket: listOnly goes to Report. |
| `noBranchName` | What happens to the rest of a lane when the human gives no other branch name? | The lane skips the remaining issues but still releases what merged. The remaining issues wait on the human. This is a choice: the open pull request blocks only the lane's branch and 'the rest of that lane', while the version pull request holds only merged work, so releasing it serves 'merged and closed'. The other release rules, such as first publish, still apply. | fact | Lane.AskBranch: noBranch puts the remaining issues in waitingList and goes by Next to VersionPr when an issue merged, else to LaneResult. |
| `publishTrouble` | What happens when the publish job fails for another reason than a 404, or is green but npm does not show the versions? | It waits on the human, with what failed and the exact steps. Practice, not text: first re-run the failed job once if the failure looks transient (per 'CI flakes'), and give npm a few minutes to propagate before calling a version missing. A real defect found this way is filed as a new issue, not fixed within this run. | fact | Lane.WatchPublish: publishFailed and versionsMissing go to Park; its brief re-runs once, waits for npm and files a real defect. |
| `laneStuck` | What happens when a lane or a reviewer cannot finish its work on an issue? | The issue waits on the human, with the exact steps, and the lane goes on. Text: each issue ends 'merged and closed, or waiting on human'. Exception from the text: if it leaves a pull request open, the branch is blocked, so the lane stops for that repository until the human gives another branch name; other lanes continue. Practice: a failed reviewer may be relaunched once, and a pull request is never merged without a completed gate. | fact | Lane: failed steps go to Park, then Rest goes on, or to AskBranch when openPr stays open; Relaunch launches a failed reviewer once more. |
| `allSetAside` | How does the run end when every issue is set aside? | With a checkpoint on the root ticket, listing each issue and why it was set aside, plus a report to the human. This is a choice: step 6 says 'Checkpoint the root ticket first', and the reasons should be recorded where the next session will look. No lanes or handoff note are needed. With no root ticket, report to the human only. | fact | Followup.Collect: allSetAside goes to the phase SetAside, which writes report.md, checkpoints the root ticket when there is one, and ends nothingToDo. |

## Outside systems and their fakes

- tracker: GitHub: the repositories, their issues, pull requests and CI runs, reached with gh and git; the workspace holds the process documents and the checkouts. Fake: a git repository in `fixtures/workspace/core`, `fixtures/workspace/app`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- registry: The npm registry serving the packages, read with npm view. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- A lane is not split into batches of about seven issues; each issue is an agent call of its own, and the release comes once, after the last issue.: The split keeps one agent's context small; a call per issue does so for any number of issues. (source: "Split a lane of more than about seven issues into sequential batches")
- The reviewer and the pollers are not started in the background by the session: the review is a step of its own, and the lane waits for it.: The engine runs the steps; each lane has its own gate, so lanes do not wait for one another's reviews. (source: "Launch")

## Assumptions and ambiguities

- The four process documents, docs/projects.md, LANE-BRIEF.md and REVIEWER-BRIEF.md are read from the workspace folder.: The source links them without giving their text. (source: "Read those four before step 1")
- Out-of-scope problems a reviewer finds are filed by the session when it judges the findings.: Reviewers return their findings as text. (source: "found by a lane or a reviewer")
- A lane whose last issue is parked still releases what it merged.: The version pull request has its own branch, which the open pull request does not block. (source: "A lane's last step hands back")

## Out of scope

- The skill's name, description and disable-model-invocation header.: It configures the source's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `allSetAside` |
| `Followup/CheckpointSetAside` | session | small | low | `reasonsPosted` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/WriteBrief` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | normal | medium | `noteNotNeeded`, `noteWritten` |
| `Followup/CommitNote` | session | normal | medium | `noteCommitted` |
| `Followup/LinkNote` | session | small | low | `noteLinked` |
| `Followup/MarkTicket` | session | small | low | `labelled`, `commentedInstead` |
| `Lane/Fix` | lane | big | high | `handedBack`, `needsHuman` |
| `Lane/Review` | reviewer | big | high | `reviewed` |
| `Lane/Judge` | session | big | high | `mergeable`, `fixesNeeded`, `criticalFound`, `humanDecides` |
| `Lane/Revise` | lane | big | high | `revised` |
| `Lane/FixCritical` | lane | big | high | `criticalFixed` |
| `Lane/Merge` | lane | normal | medium | `issueMerged`, `lowerLayerMissing` |
| `Lane/Park` | session | normal | medium | `parked` |
| `Lane/VersionPr` | lane | normal | medium | `versionHandedBack`, `firstPublishFound`, `noRelease` |
| `Lane/MergeVersion` | session | normal | medium | `versionMerged`, `lowerLayerMissing` |
| `Lane/WatchPublish` | session | normal | medium | `versionsServed`, `publisherMissing`, `publishFailed`, `versionsMissing` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3609 lines of JSON; 2 process(es), 38 leaves (19 agent), 43 states with composites;
- library: 108 generated files, 23372 lines; 51 generated paths.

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
  actor role_human as human
  Followup->>Followup_agent: Collect (request, workspace)
  Followup_agent-->>Followup: Collect_rounds, issues, lanes, rootTicket, setAside
  Followup->>Followup_agent: Prepare (lanes, workspace)
  Followup_agent-->>Followup: Prepare_rounds, checkouts
  Note over Followup: SetAside
  Followup->>Followup_agent: CheckpointSetAside (progress.md, rootTicket)
  Followup_agent-->>Followup: CheckpointSetAside_rounds, progressComment
  Note over Followup: again: CheckpointSetAside —failed→ EndNothingToDo
  Shared-->>Followup: Report reads lanes/*/waiting.md
  Followup->>Followup_agent: WriteBrief (lane-brief.md, checkouts, lanes, sentWriteBrief, workspace)
  Followup_agent-->>Followup: lane-brief.md, WriteBrief_rounds, laneNotes, sentWriteBrief
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (repo, issues, checkout, releaseMechanics, deferredBugs, notes, laneBrief, workspace, sessionBranch)
      Lane->>Lane_agent: Fix (branch, checkout, deferredBugs, filed, issue, laneBrief, notes, repo, workspace)
      Lane_agent-->>Lane: Fix_rounds, filed, headSha, newIssues, pr, waitingOn
      Lane->>Shared: LaneResult writes lanes/*/rows.md
      Lane->>Shared: LaneResult writes lanes/*/fixed.md
      Lane->>Shared: LaneResult writes lanes/*/filed.md
      Lane->>Shared: LaneResult writes lanes/*/waiting.md
      Lane->>Lane_agent: VersionPr (checkout, merged, notes, releaseMechanics, repo)
      Lane_agent-->>Lane: VersionPr_rounds, firstPublish, headSha, pr, releaseState, ticket, versions, waitingOn
      Note over Lane: Gate
      Lane->>Lane_agent: Review (findings.md, headSha, notes, pr, records, repo, reviewedSha, sentReview, workspace)
      Lane_agent-->>Lane: findings.md, Review_rounds, sentReview
      Lane->>Lane_agent: Judge (findings.md, verdict.md, filed, headSha, passes, pr, records, repo, sentJudge, workspace)
      Lane_agent-->>Lane: verdict.md, Judge_rounds, criticals, filed, newIssues, passes, records, reviewedSha, sentJudge, waitingOn
      Lane->>Lane_agent: Revise (verdict.md, checkout, fixed, headSha, pr, repo, workspace)
      Lane_agent-->>Lane: Revise_rounds, fixed, fixedFindings, headSha
      Lane->>Lane_agent: FixCritical (verdict.md, checkout, fixed, headSha, pr, repo, workspace)
      Lane_agent-->>Lane: FixCritical_rounds, fixed, fixedFindings, headSha
      Note over Lane: again: Relaunch —relaunched→ Review
      Note over Lane: again: FixCritical —criticalFixed→ Review
      Lane->>Lane_agent: Park (handled, issue, pr, repo, rows, stage, ticket, waitingList, waitingOn)
      Lane_agent-->>Lane: Park_rounds, handled, openPr, pr, rows, waitingComment, waitingList, waitingSteps
      Lane->>Lane_agent: Merge (verdict.md, handled, headSha, issue, merged, pr, repo, rows)
      Lane_agent-->>Lane: Merge_rounds, handled, issueState, mergeState, merged, rows, waitingOn
      Lane->>Lane_agent: MergeVersion (verdict.md, headSha, pr, repo)
      Lane_agent-->>Lane: MergeVersion_rounds, mergeCommit, mergeState, waitingOn
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Lane->>Lane_agent: WatchPublish (filed, mergeCommit, releaseMechanics, repo, versions)
      Lane_agent-->>Lane: WatchPublish_rounds, filed, newIssues, publishConclusion, releaseState, served, waitingOn
      Note over Lane: again: Fix —checkFailed→ Park
      Note over Lane: again: Fix —failed→ Park
      Note over Lane: again: VersionPr —versionHandedBack→ Gate
      Note over Lane: again: VersionPr —firstPublishFound→ Gate
      Note over Lane: again: VersionPr —noRelease→ LaneResult
      Note over Lane: again: VersionPr —checkFailed→ Park
      Note over Lane: again: VersionPr —failed→ Park
      Note over Lane: again: Gate —checkFailed→ Park
      Note over Lane: again: Gate —reviewerLost→ Park
      Note over Lane: again: Gate —criticalStillOpen→ Park
      Note over Lane: again: Gate —humanDecides→ Park
      Note over Lane: again: Gate —revised→ Target
      Note over Lane: again: Gate —judgeFailed→ Park
      Note over Lane: again: Gate —reviseFailed→ Park
      Note over Lane: again: Gate —fixCriticalFailed→ Park
      Note over Lane: again: Park —checkFailed→ LaneResult
      Note over Lane: again: Park —failed→ LaneResult
      Note over Lane: again: Target —newPackage→ Park
      Note over Lane: again: Rest —releaseWaits→ LaneResult
      Note over Lane: again: Rest —branchNotNeeded→ Next
      Note over Lane: again: Merge —issueMerged→ Next
      Note over Lane: again: Merge —lowerLayerMissing→ Park
      Note over Lane: again: Merge —checkFailed→ Park
      Note over Lane: again: Merge —failed→ Park
      Note over Lane: again: MergeVersion —lowerLayerMissing→ Park
      Note over Lane: again: MergeVersion —checkFailed→ Park
      Note over Lane: again: MergeVersion —failed→ Park
      Note over Lane: again: AskBranch —branchGiven→ Next
      Note over Lane: again: AskBranch —noBranch→ Next
      Note over Lane: again: WatchPublish —versionsServed→ LaneResult
      Note over Lane: again: WatchPublish —publisherMissing→ Park
      Note over Lane: again: WatchPublish —publishFailed→ Park
      Note over Lane: again: WatchPublish —versionsMissing→ Park
      Note over Lane: again: WatchPublish —checkFailed→ Park
      Note over Lane: again: WatchPublish —failed→ Park
    Lane-->>-Followup: released | nothingToRelease | waiting (Lanes joins)
  end
  Shared-->>Followup: Compose reads lanes/*/filed.md
  Shared-->>Followup: Compose reads lanes/*/fixed.md
  Shared-->>Followup: Compose reads lanes/*/rows.md
  Shared-->>Followup: Compose reads lanes/*/waiting.md
  Followup->>Followup_agent: Checkpoint (progress.md, rootTicket)
  Followup_agent-->>Followup: Checkpoint_rounds, progressComment
  Note over Followup: Note
  Followup->>Followup_agent: WriteNote (handoff.md, progress.md, sentWriteNote, workspace)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds, sentWriteNote
  Followup->>Followup_agent: CommitNote (handoff.md, rootTicket, sessionBranch, workspace)
  Followup_agent-->>Followup: CommitNote_rounds, noteUrl
  Followup->>Followup_agent: LinkNote (noteUrl, rootTicket)
  Followup_agent-->>Followup: LinkNote_rounds, noteComment
  Followup->>Followup_agent: MarkTicket (progress.md, rootTicket)
  Followup_agent-->>Followup: MarkTicket_rounds, ticketMark
  Note over Followup: again: Collect —failed→ Report
  Note over Followup: again: Prepare —checkFailed→ Report
  Note over Followup: again: Prepare —failed→ Report
  Note over Followup: again: WriteBrief —checkFailed→ Report
  Note over Followup: again: WriteBrief —failed→ Report
  Note over Followup: again: Lanes —laneWaiting→ Compose
  Note over Followup: again: Lanes —childFailed→ Compose
  Note over Followup: again: RootTicket —listOnly→ Report
  Note over Followup: again: Checkpoint —checkFailed→ Report
  Note over Followup: again: Checkpoint —failed→ Report
  Note over Followup: again: Note —checkFailed→ Blocked
  Note over Followup: again: Note —failed→ Blocked
  Note over Followup: again: Note —noteLinked→ Blocked
  Note over Followup: again: Blocked —nothingWaits→ Report
  Note over Followup: again: MarkTicket —labelled→ Report
  Note over Followup: again: MarkTicket —commentedInstead→ Report
  Note over Followup: again: MarkTicket —checkFailed→ Report
  Note over Followup: again: MarkTicket —failed→ Report
```

