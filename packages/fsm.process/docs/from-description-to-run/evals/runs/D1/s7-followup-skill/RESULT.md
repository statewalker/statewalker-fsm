# RESULT

**Unverified**: 3 process(es) compiled by the D compiler from `model.json` (3453 lines) into 61 files (11821 lines). 0 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: ReleaseAll.releasesRun "Every repository was released or its wait recorded." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 52 pairs, 23 covering routes; Lane 54 pairs, 20 covering routes; Release 23 pairs, 9 covering routes; 16 ms)
RULE  GAP         Followup/ReleaseAll: 210 of 232 cases match no rule with every form answered and no re-ask, e.g. children done:checkFailed
cases: 1 finding(s) (44 table leaves, 11750 cases, 23 from cases.json; 560 ms)
  paths-needed: 52 crossings, 8 covered, 44 no path checks; keep 2 of 8 paths: real-resolved, write-note-note-written
  NEEDED      Followup: var queue (Collect → Claim, Prepare, Brief): no path checks it where it is used
  NEEDED      Followup: var repositories (Prepare → Brief): no path checks it where it is used
  NEEDED      Followup: var lanes (Brief → Lanes, Gather, ReleaseAll): no path checks it where it is used
  NEEDED      Followup: file lane-brief.md (Brief → Lanes): no path checks it where it is used
  NEEDED      Followup: parameter repo of Lane (Lanes → Lane/AskBranch, Lane/Publish): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (Lanes → Lane/StartLane, Lane/Publish): no path checks it where it is used
  NEEDED      Followup: parameter id of Release (ReleaseAll → Release/PublishReleases): no path checks it where it is used
  NEEDED      Followup: parameter lanes of Release (ReleaseAll → Release/StartRelease): no path checks it where it is used
  NEEDED      Followup: parameter results of Release (ReleaseAll → Release/StartRelease): no path checks it where it is used
  NEEDED      Lane: var todo (StartLane → NextIssue, RestOfLane, LogUnstarted): no path checks it where it is used
  NEEDED      Lane: var issue (NextIssue → Fix, Merge, PostWaiting, LogIssue): no path checks it where it is used
  NEEDED      Lane: var position (NextIssue → RestOfLane): no path checks it where it is used
  NEEDED      Lane: var handbackKind (Fix, VersionPr → Judge, AfterGate, PostWaiting, LogIssue, RestOfLane): no path checks it where it is used
  NEEDED      Lane: var passes (Fix, VersionPr, Judge → Judge): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (Fix, VersionPr, Review → Review): no path checks it where it is used
  NEEDED      Lane: var result (Fix, Merge, PostWaiting → LogIssue, RestOfLane): no path checks it where it is used
  NEEDED      Lane: var pullRequest (Fix, VersionPr → Review, Judge, ApplyFix, Merge, PostWaiting, LogIssue, AskBranch, Publish): no path checks it where it is used
  NEEDED      Lane: var headSha (Fix, VersionPr, ApplyFix → Review, Judge, Merge, Publish): no path checks it where it is used
  NEEDED      Lane: var risk (Fix, VersionPr → Review): no path checks it where it is used
  NEEDED      Lane: var filed (Fix, VersionPr, Merge, PostWaiting → Merge, PostWaiting, LogIssue): no path checks it where it is used
  NEEDED      Lane: var awaited (Fix → LogIssue): no path checks it where it is used
  NEEDED      Lane: var laneState (VersionPr, AfterGate, RestOfLane → Publish, LaneEnd): no path checks it where it is used
  NEEDED      Lane: var newPackages (VersionPr → AfterGate, Publish): no path checks it where it is used
  NEEDED      Lane: var decision (Judge → AfterFix): no path checks it where it is used
  NEEDED      Lane: var fixes (Judge → ApplyFix, Merge, LogIssue): no path checks it where it is used
  NEEDED      Lane: var recordUrl (Merge → LogIssue): no path checks it where it is used
  NEEDED      Lane: var waitingLine (PostWaiting → LogIssue, AskBranch): no path checks it where it is used
  NEEDED      Lane: var waitingUrl (PostWaiting → LogIssue): no path checks it where it is used
  NEEDED      Lane: var newBranch (AskBranch → Fix): no path checks it where it is used
  NEEDED      Lane: file log.md (StartLane, LogIssue, LogUnstarted → LogIssue, LogUnstarted, Publish, LaneEnd): no path checks it where it is used
  NEEDED      Lane: file findings.md (Review → Judge): no path checks it where it is used
  NEEDED      Lane: file verdict.md (Judge → Review, ApplyFix, Merge, PostWaiting, Publish): no path checks it where it is used
  NEEDED      Release: var queue (StartRelease → NextRelease, DraftHold): no path checks it where it is used
  NEEDED      Release: var heldRepos (StartRelease, LogRelease → TakeRelease, LogRelease): no path checks it where it is used
  NEEDED      Release: var heldNow (StartRelease, TakeRelease, DraftHold → LogRelease): no path checks it where it is used
  NEEDED      Release: var releasing (NextRelease → TakeRelease, MergeVersion, DraftHold, PostHold, LogRelease): no path checks it where it is used
  NEEDED      Release: var releaseState (TakeRelease, MergeVersion → ReleaseReady, DraftHold, LogRelease): no path checks it where it is used
  NEEDED      Release: var versions (MergeVersion → LogRelease): no path checks it where it is used
  NEEDED      Release: var publishNotes (MergeVersion → DraftHold): no path checks it where it is used
  NEEDED      Release: var holdUrl (PostHold → LogRelease): no path checks it where it is used
  NEEDED      Release: file lanes.md (StartRelease → TakeRelease): no path checks it where it is used
  NEEDED      Release: file releases.md (StartRelease, LogRelease → LogRelease, PublishReleases): no path checks it where it is used
  NEEDED      Release: file release.md (TakeRelease → MergeVersion, DraftHold, PostHold): no path checks it where it is used
  NEEDED      Release: file hold.md (DraftHold → PostHold): no path checks it where it is used
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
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
| `nothing-to-resolve` | `nothingToResolve` | the shortest route to the end `nothingToResolve` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `root-ticket-ticket-named` | `resolved` | `RootTicket` sends `ticketNamed` |
| `write-note-note-written` | `resolved` | `WriteNote` sends `noteWritten` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `laneOrder` | Lanes all start at once, yet lower layers must merge and release first. Does a higher layer's lane wait for the lower layer's release? | No: all lanes start and run at once, and the releases go one by one in layer order. The text says "Start one background lane per repository, all at once", and the layer ordering is there "so lower layers merge and release first". As practice, not text: if a particular higher-layer issue needs a lower layer's unreleased change, only that issue waits for the release, not the whole lane. | fact | Followup/Lanes spawns all lanes at once; Release/NextRelease releases in layer order; Lane/Fix puts off only the issue that needs an unreleased change (releaseAwaited) |
| `passCount` | Do the "at most three passes" count the first review? | Yes: three passes in total, meaning the first review and at most two re-verifications. The text's "a critical finding is still open after three passes" reads most naturally as three review passes overall, and the tighter limit hands a stubborn critical finding to a human sooner. | assume | Lane loop passes, bound 2, then passesSpent to PostWaiting |
| `noBranch` | A pull request is left open and the human gives no other branch name: what happens to the rest of that lane? | The remaining issues of that lane are not started and are reported as waiting on the human (a branch name is needed). Work already merged in that repository is still released. The text says "The lane then stops for that repository" and asks for a branch name only "before starting the rest of that lane". As practice, the version pull request does not use the lane's session branch, and the open pull request is unmerged so it is not in the release. This is the second option, with the skipped issues listed under Waiting on human. | assume | Lane/AskBranch noBranch goes to LogUnstarted (the remaining issues wait on a branch name), then to VersionPr |
| `partialRelease` | When some of a repository's issues are left waiting on a human, are its merged ones still released? | Yes: the lane still hands back the version pull request, so merged fixes ship. Each issue ends on its own, "merged and closed, or waiting on human", and one blocked issue gives no reason to hold back the others. The exception the text gives still applies: with a brand-new package awaiting its first publish, leave that version pull request open. | assume | Lane/RestOfLane noIssueRemains and LogUnstarted go to VersionPr; Release/ReleaseReady firstPublish leaves that pull request open |
| `notServed` | The publish job ends, but npm does not serve the new versions and the cause is not a missing trusted publisher: what then? | First allow for npm registry propagation by retrying `npm view` for a few minutes (practice, not text). If the versions are still not served, comment Waiting on human with what was seen and go on to the next repository. Hold back only the releases that depend on the unserved versions, and list them as waiting too. The text treats publish problems per package: "The job holds back that package's dependents too". | assume | Release/MergeVersion retries npm view; notServed goes to DraftHold, which lists the dependents in heldNow; TakeRelease holds them |
| `noRootTicket` | The human gives a list of issues and no root ticket: where does the checkpoint go? | Only in the report to the human; do not put a session-wide checkpoint on an arbitrary first issue. Each blocked issue still gets its own "Waiting on human" comment, as the text requires, and a handoff note is still written under the text's rule if the issues cannot hold what is left. | assume | Followup/RootTicket noTicket skips the comment and goes to WriteNote; ReportWaiting and ReportDone carry the checkpoint |

## Outside systems and their fakes

- tracker: The repositories, their issues, pull requests and CI. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`); agents reach it through the start parameter `workspace`.
- npm: The package registry that serves the released versions. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- The lane's batches are recorded on each issue, not run as separate agents: Each issue is already a fresh agent call in the model, so no context holds a whole lane; the version pull request still comes after the last batch. (source: "Split a lane of more than about seven issues into sequential batches")
- A repository is released once every lane has ended, not as soon as its own lane is done: Parallel children cannot be ordered among themselves; releasing in the parent keeps the layer order. (source: "so lower layers merge and release first")
- Waiting for CI and the publish job is part of the agent steps: The model has no wait on an outside system with no one to answer. (source: "Use a background bash until-loop on the check runs")
- An issue that needs a lower layer's unreleased change is reported as waiting, to be run again after the release: The releases follow all the lanes, so a lane cannot wait for one; only that issue is put off, the rest of its lane goes on. (source: "so lower layers merge and release first")
- The releases run in a child process of their own, started once for all repositories: They go one by one in layer order, so they are a loop in one child, not one child per repository, which would run at the same time. (source: "so lower layers merge and release first")

## Assumptions and ambiguities

- When every named issue is set aside, the run reports why and ends: There is nothing left to start a lane on. (source: "set aside with a stated reason")
- A lane with no version pull request ends without a release: Nothing merged there calls for a new version. (source: "hands back its repository's version pull request")

## Out of scope

- The skill's own front matter: It configures the source's runtime, not the work. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | normal | medium | `collected`, `noneLeft` |
| `Followup/Claim` | session | small | low | `claimed` |
| `Followup/Prepare` | session | normal | medium | `prepared` |
| `Followup/Brief` | session | normal | medium | `briefed` |
| `Followup/DraftCheckpoint` | session | normal | medium | `checkpointDrafted` |
| `Followup/PostCheckpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | normal | medium | `noteWritten`, `noteNotNeeded` |
| `Followup/CommitNote` | session | small | low | `noteCommitted` |
| `Followup/MarkTicket` | session | small | low | `ticketMarked` |
| `Lane/Fix` | lane | big | high | `fixHandedBack`, `releaseAwaited` |
| `Lane/VersionPr` | lane | small | medium | `versionHandedBack`, `noVersionPr` |
| `Lane/Review` | reviewer | big | high | `reviewed` |
| `Lane/Judge` | session | normal | high | `cleared`, `fixAsked`, `criticalFix`, `needsHuman` |
| `Lane/ApplyFix` | lane | big | high | `fixed` |
| `Lane/Merge` | lane | small | low | `merged` |
| `Lane/PostWaiting` | session | small | medium | `waitPosted` |
| `Release/MergeVersion` | session | normal | medium | `published`, `publisherMissing`, `notServed` |
| `Release/DraftHold` | session | small | low | `holdDrafted` |
| `Release/PostHold` | session | small | low | `holdPosted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3453 lines of JSON; 3 process(es), 44 leaves (19 agent), 47 states with composites;
- library: 61 generated files, 11821 lines; 7 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Shared as Run's shared data
  actor Person
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect
  Followup_agent-->>Followup: Collect_rounds, queue, rootTicket, setAside
  Followup->>Followup_agent: Claim (queue)
  Followup_agent-->>Followup: Claim_rounds, claims
  Followup->>Followup_agent: Prepare (queue)
  Followup_agent-->>Followup: Prepare_rounds, repositories
  Followup->>Followup_agent: Brief (lane-brief.md, queue, repositories)
  Followup_agent-->>Followup: lane-brief.md, Brief_rounds, lanes
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (repo, checkout, branch, issues, mechanics, brief, workspace)
      Lane->>Lane_agent: Fix (issue, newBranch)
      Lane_agent-->>Lane: Fix_rounds, awaited, filed, handbackKind, headSha, passes, pullRequest, result, reviewedSha, risk
      Lane->>Lane_agent: VersionPr
      Lane_agent-->>Lane: VersionPr_rounds, filed, handbackKind, headSha, laneState, newPackages, passes, pullRequest, reviewedSha, risk
      Lane->>Lane_agent: Review (findings.md, headSha, pullRequest, reviewedSha, risk)
      Lane_agent-->>Lane: findings.md, Review_rounds, reviewedSha
      Lane->>Shared: Publish writes lanes/*.md
      Lane->>Lane_agent: Judge (findings.md, verdict.md, fixes, handbackKind, headSha, passes, pullRequest)
      Lane_agent-->>Lane: verdict.md, Judge_rounds, decision, fixes, passes
      Lane->>Lane_agent: ApplyFix (verdict.md, fixes, pullRequest)
      Lane_agent-->>Lane: ApplyFix_rounds, headSha
      Lane->>Lane_agent: PostWaiting (filed, handbackKind, issue, pullRequest)
      Lane_agent-->>Lane: PostWaiting_rounds, filed, result, waitingLine, waitingUrl
      Lane->>Person: AskBranch: asks askBranch
      Person-->>Lane: answers askBranch
      Lane->>Lane_agent: Merge (verdict.md, filed, fixes, headSha, issue, pullRequest)
      Lane_agent-->>Lane: Merge_rounds, filed, mergeCommit, recordUrl, result
      Note over Lane: again: VersionPr —versionHandedBack→ Review
      Note over Lane: again: Judge —criticalFix→ ApplyFix
      Note over Lane: again: Judge —needsHuman→ PostWaiting
      Note over Lane: again: RestOfLane —laneGoesOn→ NextIssue
      Note over Lane: again: RestOfLane —versionWaits→ Publish
      Note over Lane: again: RestOfLane —noIssueRemains→ VersionPr
      Note over Lane: again: AfterGate —firstPublishNeeded→ Publish
      Note over Lane: again: AfterGate —versionCleared→ Publish
      Note over Lane: again: PostWaiting —waitPosted→ LogIssue
      Note over Lane: again: AskBranch —branchGiven→ NextIssue
      Note over Lane: again: Merge —merged→ LogIssue
      Note over Lane: again: AfterFix —reverify→ Review
      Note over Lane: again: AfterFix —fixedAndCleared→ AfterGate
      Note over Lane: again: LogUnstarted —restLogged→ VersionPr
    Lane-->>-Followup: checkFailed | failed | waitingOnHuman | handedBack (Lanes joins)
  end
  Shared-->>Followup: Gather reads lanes/*.md
  loop each item of ["all"]
    Followup->>+Release: ReleaseAll spawns Release (id, lanes, results, workspace)
      Shared-->>Release: TakeRelease reads lanes/*.md
      Release->>Shared: PublishReleases writes releases/*.md
      Release->>Release_agent: DraftHold (hold.md, release.md, publishNotes, queue, releaseState, releasing)
      Release_agent-->>Release: hold.md, DraftHold_rounds, heldNow
      Release->>Release_agent: MergeVersion (release.md, releasing)
      Release_agent-->>Release: MergeVersion_rounds, publishNotes, releaseState, versions
      Release->>Release_agent: PostHold (hold.md, release.md, releasing)
      Release_agent-->>Release: PostHold_rounds, holdUrl
      Note over Release: again: MergeVersion —published→ LogRelease
      Note over Release: again: MergeVersion —publisherMissing→ DraftHold
      Note over Release: again: MergeVersion —notServed→ DraftHold
      Note over Release: again: LogRelease —releaseLogged→ NextRelease
      Note over Release: again: PostHold —holdPosted→ LogRelease
    Release-->>-Followup: checkFailed | failed | releasesDone (ReleaseAll joins)
  end
  Shared-->>Followup: GatherReleases reads releases/all.md
  Followup->>Followup_agent: DraftCheckpoint (lanes.md, progress.md, releases.md, setAside)
  Followup_agent-->>Followup: progress.md, DraftCheckpoint_rounds, waitingList
  Followup->>Followup_agent: PostCheckpoint (progress.md, rootTicket)
  Followup_agent-->>Followup: PostCheckpoint_rounds, progressUrl
  Followup->>Followup_agent: WriteNote (handoff.md, lanes.md, progress.md, releases.md, waitingList)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds, noteUrl
  Followup->>Followup_agent: CommitNote (handoff.md, rootTicket)
  Followup_agent-->>Followup: CommitNote_rounds, noteComment, noteUrl
  Followup->>Followup_agent: MarkTicket (rootTicket, waitingList)
  Followup_agent-->>Followup: MarkTicket_rounds, ticketMark
  Note over Followup: again: Lanes —laneStopped→ Gather
  Note over Followup: again: PostCheckpoint —checkpointed→ WriteNote
  Note over Followup: again: CommitNote —noteCommitted→ WaitsLeft
```

