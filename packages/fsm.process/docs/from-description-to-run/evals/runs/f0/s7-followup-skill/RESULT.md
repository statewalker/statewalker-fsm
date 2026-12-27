# RESULT

**Unverified**: 3 process(es) compiled by the Formalize3 compiler from `model.json` (4548 lines) into 96 files (19071 lines). 24 generated path(s) pass; 19 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 Followup Followup/StopRun: "StopRun" shares 3 cells inside and 8 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: RunLanes.lanesDone "Every lane merged its issues and released its repository." joins two facts ("and released"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 57 pairs, 19 covering routes; Gate 50 pairs, 17 covering routes; Lane 84 pairs, 28 covering routes; 22 ms)
RULE  SET FAILS   Gate/ReviewPass/ReviewAgain: reviewed: its when holds but its set or reason fails in 1 cases, e.g. event="reviewed"; headSha=absent; review.md: No such key: headSha

>    1 | vars.headSha
              ^
RULE  CASE FAILS  Lane/RestLeft: case "the model's example of gateStopped": expected gateStopped, got restLeft (remaining=["acme/store#15"]; waiting=absent; repository=absent; gate-waiting.md absent)
RULE  NO CASE     Lane/RestLeft: gateStopped: no case makes its rule hold (when (("gate-waiting.md" in files) ? files["gate-waiting.md"] : "").contains("Gate: did not complete")); nor with the data its witness route leaves (Lane/RestLeft: the simulated data takes nothingLeft, not gateStopped (the route's earlier inputs decide it))
RULE  CASE FAILS  Lane/AnythingMerged: case "the model's example of releaseDue": expected releaseDue, got nothingToRelease (merged=["acme/store#12"]; repository=absent)
RULE  SET FAILS   Lane/AnythingMerged: releaseDue: its when holds but its set or reason fails in 1 cases, e.g. merged=["acme/store#12"]; repository=absent: No such key: repository

>    1 | "Release " + params.repository + ": find its version pull request on GitHub, check whe
RULE  CASE FAILS  Lane/FirstPublish: case "the model's example of brandNew": expected brandNew, got allKnown (newPackages=["@acme/cache"]; versionPullRequest=absent)
RULE  SET FAILS   Lane/FirstPublish: brandNew: its when holds but its set or reason fails in 1 cases, e.g. newPackages=["@acme/cache"]; versionPullRequest=absent: No such key: versionPullRequest

>    1 | "Publish the first version of " + join(vars.newPackages, ", ") + " by hand and
RULE  SET FAILS   Lane/AskFirstPublish: firstPublishAsked: its when holds but its set or reason fails in 1 cases, e.g. event="firstPublishAsked"; releaseWaiting="Waiting on human: first publish of @acme/cache. Publish 0.1.0 by hand, then add the trusted publisher."; waiting=absent: No such key: waiting

>    1 | vars.waiting + [outputs.releaseWaiting]
              ^
RULE  SET FAILS   Lane/MergeVersion: publisherMissing: its when holds but its set or reason fails in 1 cases, e.g. event="publisherMissing"; publishRecord=absent; versionPullRequest=absent; heldPackages="Held packages 1": No such key: versionPullRequest

>    1 | "npm has no trusted publisher for " + outputs.heldPackages + ": run npm trust 
RULE  SET FAILS   Lane/MergeVersion: publishGreen: its when holds but its set or reason fails in 1 cases, e.g. event="publishGreen"; publishRecord="Publish record 1"; versionPullRequest=absent; heldPackages=absent: No such key: versionPullRequest

>    1 | "Version pull request " + vars.versionPullRequest + " is merged and its publis
RULE  SET FAILS   Lane/AskTrust: trustAsked: its when holds but its set or reason fails in 1 cases, e.g. event="trustAsked"; releaseWaiting="npm trust github @acme/store --repo acme/store; then re-run the failed publish job."; waiting=absent: No such key: waiting

>    1 | vars.waiting + [outputs.releaseWaiting]
              ^
cases: 11 finding(s) (64 table leaves, 15777 cases, 36 from cases.json; 13008 ms)
  unreached Lane/RestLeft: rule 1 (gateStopped) never holds in 186 cases
  paths-needed: 64 crossings, 27 covered, 37 no path checks; keep 2 of 25 paths: lane-ask-branch-branch-named-elsewhere, real-gather-results-gathered
  NEEDED      Followup: var repositories (Prepare → PlanLanes): no path checks it where it is used
  NEEDED      Followup: file lane-brief.md (PlanLanes → RunLanes): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Lane (RunLanes → Lane/WritePrompt, Lane/GateIssue, Lane/GateVersion): no path checks it where it is used
  NEEDED      Followup: parameter sessionBranch of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (RunLanes → Lane/WritePrompt, Lane/RecordStop): no path checks it where it is used
  NEEDED      Followup: parameter notes of Lane (RunLanes → Lane/WritePrompt, Lane/GateIssue): no path checks it where it is used
  NEEDED      Followup: parameter releaseMechanics of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter workspace of Lane (RunLanes → Lane/WritePrompt, Lane/GateIssue, Lane/GateVersion): no path checks it where it is used
  NEEDED      Gate: var headSha (BriefReviewer, FixCritical, ApplyFixes → BriefReviewer, Review, ReviewAgain, Judge, Reproduce, ReproduceAgain, FixCritical, ApplyFixes, RecordGateFailure, HandVerdict, HandWaiting, HandIncomplete): no path checks it where it is used
  NEEDED      Gate: var gateStage (BriefReviewer, Review, ReviewAgain, Judge, Reproduce, ReproduceAgain, FixCritical → RecordGateFailure): no path checks it where it is used
  NEEDED      Gate: var reviewedSha (Review, ReviewAgain → BriefReviewer): no path checks it where it is used
  NEEDED      Gate: var evidenceAsked (Judge → Reproduce, ReproduceAgain): no path checks it where it is used
  NEEDED      Gate: var gateFailure (RecordGateFailure → LeaveIncomplete, HandIncomplete): no path checks it where it is used
  NEEDED      Gate: var waitingSteps (LeaveOpen, LeaveIncomplete → HandWaiting, HandIncomplete): no path checks it where it is used
  NEEDED      Gate: file reviewer-brief.md (BriefReviewer → Review, ReviewAgain): no path checks it where it is used
  NEEDED      Gate: file review.md (Review, ReviewAgain, Reproduce, ReproduceAgain → Review, ReviewAgain, Judge, Reproduce, ReproduceAgain): no path checks it where it is used
  NEEDED      Gate: file verdict.md (Judge → BriefReviewer, FixCritical, ApplyFixes, LeaveOpen, HandVerdict, HandWaiting, HandIncomplete): no path checks it where it is used
  NEEDED      Lane: var merged (WritePrompt, Merge → Fix, Merge, AnythingMerged, OpenVersion, RecordStop): no path checks it where it is used
  NEEDED      Lane: var issue (NextIssue → Claim, Fix, GateIssue, TakeVerdict, AwaitLayer, Merge, RecordWaiting, RecordLayerWaiting): no path checks it where it is used
  NEEDED      Lane: var nextStep (NextIssue, Claim, Fix, TakeVerdict, AnythingMerged, OpenVersion, TakeVersionVerdict, FirstPublish, MergeVersion → RecordStop): no path checks it where it is used
  NEEDED      Lane: var neededRelease (Fix, OpenVersion → LayerNeeded, AwaitLayer, RecordLayerWaiting, RecordVersionLayerWaiting, VersionLayerNeeded, AwaitVersionLayer): no path checks it where it is used
  NEEDED      Lane: var layerWaiting (Fix, AwaitLayer, OpenVersion, AwaitVersionLayer → RecordLayerWaiting, RecordVersionLayerWaiting): no path checks it where it is used
  NEEDED      Lane: var headSha (Fix → GateIssue): no path checks it where it is used
  NEEDED      Lane: var newPackages (OpenVersion → FirstPublish, AskFirstPublish): no path checks it where it is used
  NEEDED      Lane: var versionSha (OpenVersion → GateVersion): no path checks it where it is used
  NEEDED      Lane: var publishRecord (MergeVersion → ConfirmVersions): no path checks it where it is used
  NEEDED      Lane: var heldPackages (MergeVersion → AskTrust): no path checks it where it is used
  NEEDED      Lane: file lane-prompt.md (WritePrompt → Fix, OpenVersion): no path checks it where it is used
  NEEDED      Lane: file verdict.md (TakeVerdict, TakeVersionVerdict → Merge, MergeVersion): no path checks it where it is used
  NEEDED      Lane: file gate-waiting.md (RecordWaiting, RecordVersionWaiting → RestLeft): no path checks it where it is used
  NEEDED      Lane: parameter pullRequest of Gate (GateIssue → Gate/HandVerdict, Gate/HandWaiting, Gate/HandIncomplete): no path checks it where it is used
  NEEDED      Lane: parameter handedSha of Gate (GateIssue → Gate/BriefReviewer, Gate/RecordGateFailure, Gate/HandIncomplete): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (GateIssue → Gate/HandWaiting, Gate/HandIncomplete): no path checks it where it is used
  NEEDED      Lane: parameter pullRequest of Gate (GateVersion → Gate/HandVerdict, Gate/HandWaiting, Gate/HandIncomplete): no path checks it where it is used
  NEEDED      Lane: parameter handedSha of Gate (GateVersion → Gate/BriefReviewer, Gate/RecordGateFailure, Gate/HandIncomplete): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (GateVersion → Gate/HandWaiting, Gate/HandIncomplete): no path checks it where it is used
  branches: 23 decision branches, 22 taken by a path
  BRANCH      Lane/RestLeft:gateStopped: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       check-failed (checkFailed)
PASS       checkpoint-revised (resolved)
PASS       collect-revised (resolved)
PASS       comment-failure-revised (runStopped)
PASS       draft-failure-revised (runStopped)
PASS       failed (failed)
PASS       gather-results-gathered (resolved)
PASS       lane-ask-branch-branch-named-elsewhere (resolved)
PASS       lane-await-layer-layer-blocked-elsewhere (resolved)
PASS       lane-await-layer-layer-released-twice (resolved)
PASS       lane-await-version-layer-version-layer-blocked-elsewhere (resolved)
PASS       lane-confirm-versions-versions-missing-twice (resolved)
PASS       lane-confirm-versions-versions-not-served-elsewhere (resolved)
PASS       lane-merge-version-publisher-missing-elsewhere (resolved)
PASS       lane-open-version-version-held (resolved)
PASS       lane-open-version-version-holds-new-elsewhere (resolved)
PASS       lane-rest-left-nothing-left-elsewhere (resolved)
PASS       prepare-revised (resolved)
PASS       resolved (resolved)
PASS       run-lanes-lanes-waiting (resolved)
PASS       run-stopped (runStopped)
PASS       update-ticket-revised (waitingOnHuman)
PASS       waiting-on-human (waitingOnHuman)
PASS       write-note-revised (resolved)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Lane/RestLeft: no generated path sends gateStopped: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
DATA    Lane/TakeVerdict: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
DATA    Lane/RecordWaiting: reads gate-waiting.md, which some route into it has not written (write it earlier, or mark the read optional: "gate-waiting.md?")
DATA    Lane/TakeVersionVerdict: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
DATA    Lane/RecordVersionWaiting: reads gate-waiting.md, which some route into it has not written (write it earlier, or mark the read optional: "gate-waiting.md?")
DATA    Gate/LeaveOpen: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
DATA    Gate/HandWaiting: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
EVENT   Followup/ReportFailure: failureReported → the end runStopped: sent as runStopped
EVENT   Followup/AnythingWaiting: humanAwaited → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/AnythingWaiting: nothingWaiting → the end resolved: sent as resolved
PHASE   Lane/Resolve: dissolved into its parent: it shares 1 cell(s) inside while 18 cross it (a composite groups states that share cells)
PHASE   Lane/Release: dissolved into its parent: it shares 5 cell(s) inside while 14 cross it (a composite groups states that share cells)
EVENT   Lane/LaneWaiting: laneAwaitsHuman → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Lane/LaneWaiting: laneClear → the end laneDone: sent as laneDone
EVENT   Gate/HandVerdict: verdictHanded → the end cleared: sent as cleared
EVENT   Gate/HandWaiting: waitingHanded → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Gate/HandIncomplete: incompleteHanded → the end gateIncomplete: sent as gateIncomplete
```

## Findings

- writer `D5:Followup/StopRun`: "StopRun" shares 3 cells inside and 8 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
- writer `cover:Lane/RestLeft`: no generated path sends gateStopped: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `data:Lane/TakeVerdict`: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
- writer `data:Lane/RecordWaiting`: reads gate-waiting.md, which some route into it has not written (write it earlier, or mark the read optional: "gate-waiting.md?")
- writer `data:Lane/TakeVersionVerdict`: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
- writer `data:Lane/RecordVersionWaiting`: reads gate-waiting.md, which some route into it has not written (write it earlier, or mark the read optional: "gate-waiting.md?")
- writer `data:Gate/LeaveOpen`: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
- writer `data:Gate/HandWaiting`: reads verdict.md, which some route into it has not written (write it earlier, or mark the read optional: "verdict.md?")
- writer `rule-set-fails:Gate/ReviewPass/ReviewAgain`: reviewed: its when holds but its set or reason fails in 1 cases, e.g. event="reviewed"; headSha=absent; review.md: No such key: headSha
- writer `rule-case-fails:Lane/RestLeft`: case "the model's example of gateStopped": expected gateStopped, got restLeft (remaining=["acme/store#15"]; waiting=absent; repository=absent; gate-waiting.md absent)
- writer `rule-no-case:Lane/RestLeft`: gateStopped: no case makes its rule hold (when (("gate-waiting.md" in files) ? files["gate-waiting.md"] : "").contains("Gate: did not complete")); nor with the data its witness route leaves (Lane/RestLeft: the simulated data takes nothingLeft, not gateStopped (the route's earlier inputs decide it))
- writer `rule-case-fails:Lane/AnythingMerged`: case "the model's example of releaseDue": expected releaseDue, got nothingToRelease (merged=["acme/store#12"]; repository=absent)
- writer `rule-set-fails:Lane/AnythingMerged`: releaseDue: its when holds but its set or reason fails in 1 cases, e.g. merged=["acme/store#12"]; repository=absent: No such key: repository
- writer `rule-case-fails:Lane/FirstPublish`: case "the model's example of brandNew": expected brandNew, got allKnown (newPackages=["@acme/cache"]; versionPullRequest=absent)
- writer `rule-set-fails:Lane/FirstPublish`: brandNew: its when holds but its set or reason fails in 1 cases, e.g. newPackages=["@acme/cache"]; versionPullRequest=absent: No such key: versionPullRequest
- writer `rule-set-fails:Lane/AskFirstPublish`: firstPublishAsked: its when holds but its set or reason fails in 1 cases, e.g. event="firstPublishAsked"; releaseWaiting="Waiting on human: first publish of @acme/cache. Publish 0.1.0 by hand, then add the trusted publisher."; waiting=absent: No such key: waiting
- writer `rule-set-fails:Lane/MergeVersion`: publisherMissing: its when holds but its set or reason fails in 1 cases, e.g. event="publisherMissing"; publishRecord=absent; versionPullRequest=absent; heldPackages="Held packages 1": No such key: versionPullRequest
- writer `rule-set-fails:Lane/MergeVersion`: publishGreen: its when holds but its set or reason fails in 1 cases, e.g. event="publishGreen"; publishRecord="Publish record 1"; versionPullRequest=absent; heldPackages=absent: No such key: versionPullRequest
- writer `rule-set-fails:Lane/AskTrust`: trustAsked: its when holds but its set or reason fails in 1 cases, e.g. event="trustAsked"; releaseWaiting="npm trust github @acme/store --repo acme/store; then re-run the failed publish job."; waiting=absent: No such key: waiting
- owner `loop-exhausted:Lane.loops.registryChecks.exhausted`: after 3 rounds of ConfirmVersions:versionsMissing, the model sends versionsNotServed to HandBack; the source does not say: is that right?
- owner `loop-exhausted:Gate.loops.reproductions.exhausted`: after 1 rounds of Judge:evidenceNeeded, the model sends evidenceLacking to LeaveOpen; the source does not say: is that right?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `run-stopped` | `runStopped` | the shortest route to the end `runStopped` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `gather-results-gathered` | `resolved` | `GatherResults` sends `gathered` back to `DraftHandoff` once |
| `collect-revised` | `resolved` | the check sends a malformed answer back once: `Collect`, `DraftHandoff` |
| `prepare-revised` | `resolved` | the check sends a malformed answer back once: `Prepare`, `PlanLanes` |
| `draft-failure-revised` | `runStopped` | the check sends a malformed answer back once: `DraftFailure` |
| `comment-failure-revised` | `runStopped` | the check sends a malformed answer back once: `CommentFailure` |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint` |
| `write-note-revised` | `resolved` | the check sends a malformed answer back once: `WriteNote` |
| `update-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `UpdateTicket` |
| `run-lanes-lanes-waiting` | `resolved` | `RunLanes` sends `lanesWaiting` |
| `lane-confirm-versions-versions-not-served-elsewhere` | `resolved` | one Lane: loop `registryChecks` spent, `ConfirmVersions` sends `versionsNotServed`, on the route of `run-lanes-lanes-waiting` |
| `lane-confirm-versions-versions-missing-twice` | `resolved` | one Lane: loop `registryChecks` taken twice, then left, on the route of `gather-results-gathered` |
| `lane-await-layer-layer-released-twice` | `resolved` | one Lane: `AwaitLayer` sends `layerReleased` back to `Merge` twice, on the route of `gather-results-gathered` |
| `lane-await-layer-layer-blocked-elsewhere` | `resolved` | one Lane: `AwaitLayer` sends `layerBlocked`, on the route of `run-lanes-lanes-waiting` |
| `lane-rest-left-nothing-left-elsewhere` | `resolved` | one Lane: `RestLeft` sends `nothingLeft`, on the route of `run-lanes-lanes-waiting` |
| `lane-ask-branch-branch-named-elsewhere` | `resolved` | one Lane: `AskBranch` sends `branchNamed`, on the route of `run-lanes-lanes-waiting` |
| `lane-open-version-version-holds-new-elsewhere` | `resolved` | one Lane: `OpenVersion` sends `versionHoldsNew`, on the route of `run-lanes-lanes-waiting` |
| `lane-open-version-version-held` | `resolved` | one Lane: `OpenVersion` sends `versionHeld`, on the route of `gather-results-gathered` |
| `lane-await-version-layer-version-layer-blocked-elsewhere` | `resolved` | one Lane: `AwaitVersionLayer` sends `versionLayerBlocked`, on the route of `run-lanes-lanes-waiting` |
| `lane-merge-version-publisher-missing-elsewhere` | `resolved` | one Lane: `MergeVersion` sends `publisherMissing`, on the route of `run-lanes-lanes-waiting` |

Notes:
- path run-lanes-child-failed dropped: not realizable by the generated data (RunLanes: Lane has no agent on its way to fail)
- path lane-ask-branch-branch-named-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-branch-named-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-rest-left-gate-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends RestLeft:gateStopped)
- path lane-rest-left-gate-stopped-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends RestLeft:gateStopped)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `layerOrder` | All lanes start at once, yet lower layers should merge and release first. Does an upper-layer lane wait for the lower layer's release? | No: all lanes run at once, and each lane's notes name the lower layers it builds on. The layer order applies to merging and releasing: a lane whose change needs a lower layer's new release holds that merge or release until the version is on npm, or hands it back as waiting on the human if that release will not happen. Text: 'Start one background lane per repository, all at once.' | fact | Lane: Fix (handedBackHeld) and OpenVersion (versionHeld) name the release needed; LayerNeeded, AwaitLayer and VersionLayerNeeded, AwaitVersionLayer hold the merge or release until npm serves it; RecordLayerWaiting and RecordVersionLayerWaiting hand it back. Lanes still start together (Followup.RunLanes). |
| `agent-failure:Lane.steps[Claim,Fix,Merge,OpenVersion,AskFirstPublish,MergeVersion,ConfirmVersions,AskTrust].next.failed` | when an agent step of Lane fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Claim (after acting on github); Fix (after acting on github); Merge (after acting on github); OpenVersion (after acting on github, npm); AskFirstPublish (after acting on github); MergeVersion (after acting on github); … | No, the whole run should not fail, for any of these steps. The failure ends only that lane (extending 'The lane then stops for that repository and hands back'). The other lanes go on, and the run still reaches the hand-off. What was already done is reported (claims, open or merged pull requests, release state), and the unfinished work is listed as Waiting on human with the exact next step. Before redoing an outward action (merge, publish, comment), check its actual state on GitHub or npm. | assume | Lane: failed and checkFailed of every agent step go to RecordStop, which hands back nextStep and what was done; the briefs check the actual state before redoing an action. |
| `releaseWithOpen` | When some issues of a repository are left waiting on the human, is what did merge still released? | Yes: the version pull request goes through the gate as usual, so what merged is released. The exception in the text is a brand-new package, whose version pull request stays open until a human has done the first publish. | assume | Lane.AnythingMerged releases whatever merged; Lane.FirstPublish keeps a brand-new package's version pull request open. |
| `agent-failure:Gate.steps[BriefReviewer,Review,Reproduce,FixCritical,ApplyFixes,LeaveOpen].next.failed` | when an agent step of Gate fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? BriefReviewer (after acting on github); Review (after acting on github); Reproduce (after acting on github); FixCritical (after acting on github); ApplyFixes (after acting on github); LeaveOpen (after acting on github) | No, the whole run should not fail. Never merge a pull request whose gate did not complete. A failed reviewer may be replaced once by a fresh one. Otherwise leave the pull request open, mark its issue Waiting on human with what failed and the head SHA, stop that lane, and let the other lanes and the hand-off go on. If LeaveOpen itself fails, name the pull request and the missing comment in the final report. | assume | Gate: ReviewAgain and ReproduceAgain replace a failed reviewer once; RecordGateFailure then LeaveIncomplete mark the issue; HandIncomplete and HandWaiting name a missing comment, and the gate ends gateIncomplete; Lane.RestLeft gateStopped stops the lane. |
| `noOtherBranch` | What happens to the rest of a lane when the human gives no other branch name? | The rest is listed as waiting on the human, and what merged is released, because the purpose is that every issue ends merged and closed or waiting on human. | assume | Lane.AskBranch: noBranch adds the rest to waiting and goes on to AnythingMerged. |
| `agent-failure:Followup.steps[Collect,Prepare,Checkpoint,WriteNote,UpdateTicket].next.failed` | when an agent step of Followup fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Collect (after acting on github); Prepare (after acting on github); Checkpoint (after acting on github); WriteNote (after acting on github); UpdateTicket (after acting on github) | Not for all of them. Collect: failing the run is fine, since there is nothing to work on. Prepare: set aside only the repository that failed, with the reason, and go on with the others; fail only if none can be prepared. Checkpoint, WriteNote and UpdateTicket: keep what was done, still report to the human (table, gate findings, filed issues, Waiting on human list), and say which of these writes did not happen. | assume | Followup: Prepare sets a failed repository aside in notPrepared and goes on with the others; Checkpoint, WriteNote and UpdateTicket go on to Report, which says which writes did not happen. For Collect, and a Prepare that prepares none, the later answer holds: the run ends runStopped, with a report. |
| `noRootTicket` | When the human names a list of issues and no root ticket, where does the checkpoint go? | Only in the report to the human, and in the handoff note when one is needed. Skip the root-ticket comment and label. Open no new root ticket: the text asks for none, and each waiting issue carries its own comment. | assume | Followup.RootNamed and TicketDue skip the ticket; Report carries everything. |
| `evidenceBound` | How often may the session ask the reviewer to reproduce a fix before the pull request goes to the human? | Once per pull request, not counted as one of the three passes, because it asks for evidence and is not a re-verification after a critical fix. If the fix still cannot be reproduced through the shipped dependencies, the pull request goes to the human as Waiting on human. | assume | Gate loop reproductions, bound 1, apart from passes; evidenceLacking goes to LeaveOpen. |
| `notServed` | What happens when the publish job is green but `npm view` does not show the new versions? | Wait and check again for a while first (for example, up to about 10 to 15 minutes). If npm view still does not show the versions, list it as waiting on the human with the package, version and publish job link. This is practice, not text: the npm registry can lag behind a green publish job. | fact | Lane loop registryChecks: WaitRegistry waits 5 minutes, up to three times, then versionsNotServed adds the versions and the publish job link to waiting. |
| `systemRefuses` | What happens when a step cannot work because GitHub or npm refuses or is down? | Its lane stops and is listed as waiting on the human, and the other lanes go on. Retry a transient error a few times first. If the outage hits every lane, they all stop this way and the run still reports what was done. The refused push and the publish 404 keep the specific handling the text gives them. | assume | The failure of the roles github and npm; the retry sentence in every brief reaching them; Lane.RecordStop. |
| `agent-failure:Followup.steps[Collect,Prepare].next.failed` | when an agent step of Followup fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Collect (after acting on github); Prepare (after acting on github) | Neither should end as a bare failure once it has acted on GitHub. For both Collect and Prepare, the run should still end with a short report to the human, and a comment on the root ticket if there is one. It says which step failed and why, what was already done (claims, comments, repositories attached), which issues are untouched, and what the human must do, as 'Waiting on human' lines. No lanes are started and nothing is undone automatically; the run may still be marked failed. Reason: the process leaves every issue either merged and closed or waiting on human with exact steps, and a silent failure could leave claims that block the next session. The text does not itself say what to do when a step fails. | assume | Followup: failed and checkFailed of Collect and Prepare, and nonePrepared, go through RecordCollectFailure or RecordPrepareFailure to the phase StopRun (DraftFailure, CommentFailure, ReportFailure) and the end runStopped. |

## Outside systems and their fakes

- github: The repositories, their issues, pull requests and CI, through gh and git. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`); agents reach it through the start parameter `workspace`.
- npm: The npm registry serving the published packages. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- A lane of more than about seven issues is not split into batches: every issue is worked by its own agent call, with lane-prompt.md as its context, and the release follows the last issue.: The split exists so that one agent's context does not have to hold all the issues; one call per issue already gives that. (source: "Split a lane of more than about seven issues into sequential batches")
- A reviewer writes its findings in review.md, and a lane returns its handback as values, not as text in a final message.: Steps hand work to each other through cells the checks can read. (source: "subagents return their findings as text in their final message")

## Assumptions and ambiguities

- When every named issue is set aside, the run goes straight to the hand-off with their reasons.: There is nothing to prepare or resolve, and the human still gets the report. (source: "is set aside with a stated reason")
- A repository in which nothing merged has no release.: Its version pull request would hold nothing of this run. (source: "A lane's last step hands back its repository's version pull request")
- What waits on the human for a version pull request is commented on that pull request.: A version pull request has no issue of its own. (source: "Comment `Waiting on human: first publish of <package>`")
- The documents, the two briefs and the checkouts sit in one folder, the parameter workspace.: The source names them by relative paths without saying where the session runs. (source: "Read those four before step 1")
- A lane holds a pull request for a lower layer's release for at most four hours, then lists it as waiting on the human.: The owner gives no limit, and a lower lane may stop without the release ever failing visibly. (source: "so lower layers merge and release first")

## Out of scope

- The skill's front matter: its name and that it is not invoked by the model.: It configures the source's own runtime. (source: "disable-model-invocation: true")
- Lanes have no Agent tool to launch a reviewer.: It is the reason the session runs the gate; here the Gate process launches the reviewer. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | normal | medium | `collected`, `allSetAside` |
| `Followup/Prepare` | session | normal | medium | `prepared`, `nonePrepared` |
| `Followup/DraftFailure` | session | normal | medium | `failureDraftedForTicket`, `failureDrafted` |
| `Followup/CommentFailure` | session | small | low | `failureCommented` |
| `Followup/PlanLanes` | session | normal | medium | `planned` |
| `Followup/DraftHandoff` | session | normal | medium | `drafted`, `draftedWaiting` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | normal | medium | `noteCommitted` |
| `Followup/UpdateTicket` | session | small | low | `ticketUpdated` |
| `Lane/Claim` | session | small | low | `claimed` |
| `Lane/Fix` | lane | big | high | `handedBack`, `handedBackHeld` |
| `Lane/AwaitLayer` | lane | small | low | `layerReleased`, `layerBlocked` |
| `Lane/Merge` | lane | small | low | `merged` |
| `Lane/OpenVersion` | lane | small | low | `versionHandedBack`, `versionHoldsNew`, `versionHeld` |
| `Lane/AskFirstPublish` | session | small | low | `firstPublishAsked` |
| `Lane/AwaitVersionLayer` | lane | small | low | `versionLayerReleased`, `versionLayerBlocked` |
| `Lane/MergeVersion` | session | small | low | `publishGreen`, `publisherMissing` |
| `Lane/ConfirmVersions` | session | small | low | `versionsServed`, `versionsMissing` |
| `Lane/AskTrust` | session | small | low | `trustAsked` |
| `Gate/BriefReviewer` | session | normal | medium | `briefed` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/ReviewAgain` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `nothingToFix`, `fixesAsked`, `criticalFound`, `evidenceNeeded`, `humanNeeded` |
| `Gate/Reproduce` | reviewer | normal | medium | `reproduced` |
| `Gate/ReproduceAgain` | reviewer | normal | medium | `reproduced` |
| `Gate/FixCritical` | lane | big | high | `criticalFixed` |
| `Gate/ApplyFixes` | lane | big | high | `fixesApplied` |
| `Gate/LeaveOpen` | lane | small | low | `leftOpen` |
| `Gate/LeaveIncomplete` | lane | small | low | `incompleteLeftOpen` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4548 lines of JSON; 3 process(es), 64 leaves (29 agent), 70 states with composites;
- library: 96 generated files, 19071 lines; 24 generated paths.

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
  participant Gate as Gate
  participant Gate_agent as Gate agent
  actor role_human as human
  Followup->>Followup_agent: Collect (request, workspace)
  Followup_agent-->>Followup: Collect_rounds, groups, rootTicket, setAside
  Followup->>Followup_agent: Prepare (groups, inCloud, workspace)
  Followup_agent-->>Followup: Prepare_rounds, notPrepared, repositories
  Followup->>Followup_agent: PlanLanes (lane-brief.md, groups, repositories, workspace)
  Followup_agent-->>Followup: lane-brief.md, PlanLanes_rounds, lanes
  Note over Followup: HandOff
  Followup->>Followup_agent: DraftHandoff (lane-results.md, summary.md, groups, notPrepared, request, setAside, workspace)
  Followup_agent-->>Followup: summary.md, DraftHandoff_rounds, note, waitingItems, waitingList
  Followup->>Followup_agent: Checkpoint (summary.md, rootTicket, waitingList, workspace)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointLink
  Followup->>Followup_agent: WriteNote (summary.md, waitingList, workspace)
  Followup_agent-->>Followup: WriteNote_rounds, noteLink
  Followup->>Followup_agent: UpdateTicket (noteLink, rootTicket, waitingList)
  Followup_agent-->>Followup: UpdateTicket_rounds, ticketUpdate
  Note over Followup: again: DraftHandoff —draftedWaiting→ RootNamed
  Note over Followup: again: Checkpoint —checkpointed→ NoteNeeded
  Note over Followup: again: Checkpoint —checkFailed→ NoteNeeded
  Note over Followup: again: Checkpoint —failed→ NoteNeeded
  Note over Followup: again: WriteNote —noteCommitted→ TicketDue
  Note over Followup: again: WriteNote —checkFailed→ TicketDue
  Note over Followup: again: WriteNote —failed→ TicketDue
  Note over Followup: again: UpdateTicket —ticketUpdated→ Report
  Note over Followup: again: UpdateTicket —checkFailed→ Report
  Note over Followup: again: UpdateTicket —failed→ Report
  Note over Followup: StopRun
  Followup->>Followup_agent: DraftFailure (failure-report.md, failure.md, groups, notPrepared, request, rootTicket, setAside, workspace)
  Followup_agent-->>Followup: failure-report.md, DraftFailure_rounds, failureTicket
  Followup->>Followup_agent: CommentFailure (failure-report.md, failureTicket)
  Followup_agent-->>Followup: CommentFailure_rounds, failureComment
  Note over Followup: again: DraftFailure —checkFailed→ ReportFailure
  Note over Followup: again: DraftFailure —failed→ ReportFailure
  Note over Followup: again: CommentFailure —failureCommented→ ReportFailure
  Note over Followup: again: CommentFailure —checkFailed→ ReportFailure
  Note over Followup: again: CommentFailure —failed→ ReportFailure
  loop each item of vars.lanes
    Followup->>+Lane: RunLanes spawns Lane (id, repository, checkout, sessionBranch, issues, notes, releaseMechanics, laneBrief, workspace)
      Lane->>Lane_agent: Claim (issue, workspace)
      Lane_agent-->>Lane: Claim_rounds, claim, nextStep
      Lane->>Lane_agent: Fix (lane-prompt.md, branch, checkout, filed, issue, merged)
      Lane_agent-->>Lane: Fix_rounds, awaitedRelease, filed, headSha, layerWaiting, neededRelease, newFiled, nextStep, pullRequest
      Lane->>Lane_agent: OpenVersion (lane-prompt.md, checkout, merged)
      Lane_agent-->>Lane: OpenVersion_rounds, awaitedRelease, layerWaiting, neededRelease, newPackages, nextStep, unpublished, versionPullRequest, versionSha
      Lane->>Shared: HandBack writes lanes/*.md
      loop each item of [vars.pullRequest]
        Lane->>+Gate: GateIssue spawns Gate (pullRequest, handedSha, ticket, repository, checkout, notes, workspace)
          Note over Gate: ReviewPass
          Gate->>Gate_agent: BriefReviewer (reviewer-brief.md, handedSha, headSha, notes, pullRequest, reviewedSha, ticket, workspace)
          Gate_agent-->>Gate: reviewer-brief.md, BriefReviewer_rounds, gateStage, headSha
          Gate->>Gate_agent: Review (review.md, reviewer-brief.md, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, Review_rounds, gateStage, reviewedSha
          Gate->>Gate_agent: Judge (review.md, verdict.md, headSha, passes, pullRequest, reproductions, workspace)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, evidenceAsked, gateStage, passes, reproductions
          Gate->>Gate_agent: ReviewAgain (review.md, reviewer-brief.md, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, ReviewAgain_rounds, gateStage, reviewedSha
          Gate->>Gate_agent: FixCritical (verdict.md, checkout, headSha, pullRequest)
          Gate_agent-->>Gate: FixCritical_rounds, gateStage, headSha
          Gate->>Gate_agent: Reproduce (review.md, evidenceAsked, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, Reproduce_rounds, gateStage
          Gate->>Gate_agent: ReproduceAgain (review.md, evidenceAsked, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, ReproduceAgain_rounds, gateStage
          Note over Gate: again: Review —failed→ ReviewAgain
          Note over Gate: again: ReviewAgain —reviewed→ Judge
          Note over Gate: again: FixCritical —criticalFixed→ BriefReviewer
          Note over Gate: again: Reproduce —reproduced→ Judge
          Note over Gate: again: Reproduce —failed→ ReproduceAgain
          Note over Gate: again: ReproduceAgain —reproduced→ Judge
          Gate->>Shared: HandVerdict writes gates/*.md
          Gate->>Gate_agent: ApplyFixes (verdict.md, checkout, headSha, pullRequest)
          Gate_agent-->>Gate: ApplyFixes_rounds, headSha
          Gate->>Gate_agent: LeaveOpen (pullRequest, ticket)
          Gate_agent-->>Gate: LeaveOpen_rounds, waitingSteps
          Gate->>Gate_agent: LeaveIncomplete (gateFailure, pullRequest, ticket)
          Gate_agent-->>Gate: LeaveIncomplete_rounds, waitingSteps
          Gate->>Shared: HandWaiting writes gates/*.md
          Gate->>Shared: HandIncomplete writes gates/*.md
          Note over Gate: again: ReviewPass —failed→ RecordGateFailure
          Note over Gate: again: ReviewPass —evidenceLacking→ LeaveOpen
          Note over Gate: again: ReviewPass —humanNeeded→ LeaveOpen
          Note over Gate: again: ApplyFixes —fixesApplied→ HandVerdict
          Note over Gate: again: ApplyFixes —checkFailed→ RecordGateFailure
          Note over Gate: again: ApplyFixes —failed→ RecordGateFailure
          Note over Gate: again: LeaveOpen —checkFailed→ HandWaiting
          Note over Gate: again: LeaveOpen —failed→ HandWaiting
          Note over Gate: again: LeaveIncomplete —checkFailed→ HandIncomplete
          Note over Gate: again: LeaveIncomplete —failed→ HandIncomplete
        Gate-->>-Lane: cleared | waitingOnHuman | gateIncomplete (GateIssue joins)
      end
      loop each item of [vars.versionPullRequest]
        Lane->>+Gate: GateVersion spawns Gate (pullRequest, handedSha, ticket, repository, checkout, notes, workspace)
          Note over Gate: ReviewPass
          Gate->>Gate_agent: BriefReviewer (reviewer-brief.md, handedSha, headSha, notes, pullRequest, reviewedSha, ticket, workspace)
          Gate_agent-->>Gate: reviewer-brief.md, BriefReviewer_rounds, gateStage, headSha
          Gate->>Gate_agent: Review (review.md, reviewer-brief.md, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, Review_rounds, gateStage, reviewedSha
          Gate->>Gate_agent: Judge (review.md, verdict.md, headSha, passes, pullRequest, reproductions, workspace)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, evidenceAsked, gateStage, passes, reproductions
          Gate->>Gate_agent: ReviewAgain (review.md, reviewer-brief.md, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, ReviewAgain_rounds, gateStage, reviewedSha
          Gate->>Gate_agent: FixCritical (verdict.md, checkout, headSha, pullRequest)
          Gate_agent-->>Gate: FixCritical_rounds, gateStage, headSha
          Gate->>Gate_agent: Reproduce (review.md, evidenceAsked, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, Reproduce_rounds, gateStage
          Gate->>Gate_agent: ReproduceAgain (review.md, evidenceAsked, headSha, pullRequest)
          Gate_agent-->>Gate: review.md, ReproduceAgain_rounds, gateStage
          Note over Gate: again: Review —failed→ ReviewAgain
          Note over Gate: again: ReviewAgain —reviewed→ Judge
          Note over Gate: again: FixCritical —criticalFixed→ BriefReviewer
          Note over Gate: again: Reproduce —reproduced→ Judge
          Note over Gate: again: Reproduce —failed→ ReproduceAgain
          Note over Gate: again: ReproduceAgain —reproduced→ Judge
          Gate->>Shared: HandVerdict writes gates/*.md
          Gate->>Gate_agent: ApplyFixes (verdict.md, checkout, headSha, pullRequest)
          Gate_agent-->>Gate: ApplyFixes_rounds, headSha
          Gate->>Gate_agent: LeaveOpen (pullRequest, ticket)
          Gate_agent-->>Gate: LeaveOpen_rounds, waitingSteps
          Gate->>Gate_agent: LeaveIncomplete (gateFailure, pullRequest, ticket)
          Gate_agent-->>Gate: LeaveIncomplete_rounds, waitingSteps
          Gate->>Shared: HandWaiting writes gates/*.md
          Gate->>Shared: HandIncomplete writes gates/*.md
          Note over Gate: again: ReviewPass —failed→ RecordGateFailure
          Note over Gate: again: ReviewPass —evidenceLacking→ LeaveOpen
          Note over Gate: again: ReviewPass —humanNeeded→ LeaveOpen
          Note over Gate: again: ApplyFixes —fixesApplied→ HandVerdict
          Note over Gate: again: ApplyFixes —checkFailed→ RecordGateFailure
          Note over Gate: again: ApplyFixes —failed→ RecordGateFailure
          Note over Gate: again: LeaveOpen —checkFailed→ HandWaiting
          Note over Gate: again: LeaveOpen —failed→ HandWaiting
          Note over Gate: again: LeaveIncomplete —checkFailed→ HandIncomplete
          Note over Gate: again: LeaveIncomplete —failed→ HandIncomplete
        Gate-->>-Lane: cleared | waitingOnHuman | gateIncomplete (GateVersion joins)
      end
      Shared-->>Lane: TakeVerdict reads gates/*.md
      Shared-->>Lane: RecordWaiting reads gates/*.md
      Shared-->>Lane: TakeVersionVerdict reads gates/*.md
      Shared-->>Lane: RecordVersionWaiting reads gates/*.md
      Lane->>Lane_agent: AwaitLayer (issue, neededRelease, pullRequest)
      Lane_agent-->>Lane: AwaitLayer_rounds, layerEvidence, layerWaiting
      Lane->>Lane_agent: Merge (verdict.md, checkout, issue, merged, pullRequest, rows)
      Lane_agent-->>Lane: Merge_rounds, mergeRecord, merged, rows
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Lane->>Lane_agent: AskFirstPublish (checkout, newPackages, releaseMechanics, versionPullRequest, waiting)
      Lane_agent-->>Lane: AskFirstPublish_rounds, releaseWaiting, waiting
      Lane->>Lane_agent: AwaitVersionLayer (neededRelease, versionPullRequest)
      Lane_agent-->>Lane: AwaitVersionLayer_rounds, layerEvidence, layerWaiting
      Lane->>Lane_agent: MergeVersion (verdict.md, checkout, versionPullRequest)
      Lane_agent-->>Lane: MergeVersion_rounds, heldPackages, nextStep, publishRecord
      Lane->>Lane_agent: ConfirmVersions (checkout, missingVersions, publishRecord, registryChecks, waiting)
      Lane_agent-->>Lane: ConfirmVersions_rounds, missingVersions, registryChecks, versions, waiting
      Lane->>Lane_agent: AskTrust (heldPackages, repository, versionPullRequest, waiting)
      Lane_agent-->>Lane: AskTrust_rounds, releaseWaiting, waiting
      Note over Lane: again: Claim —failed→ RecordStop
      Note over Lane: again: Fix —handedBackHeld→ GateIssue
      Note over Lane: again: Fix —checkFailed→ RecordStop
      Note over Lane: again: Fix —failed→ RecordStop
      Note over Lane: again: RecordStop —stopRecorded→ HandBack
      Note over Lane: again: OpenVersion —versionHoldsNew→ GateVersion
      Note over Lane: again: OpenVersion —versionHeld→ GateVersion
      Note over Lane: again: OpenVersion —checkFailed→ RecordStop
      Note over Lane: again: OpenVersion —failed→ RecordStop
      Note over Lane: again: GateIssue —childFailed→ RecordStop
      Note over Lane: again: GateVersion —childFailed→ RecordStop
      Note over Lane: again: RecordVersionWaiting —versionWaitingRecorded→ HandBack
      Note over Lane: again: RestLeft —gateStopped→ HandBack
      Note over Lane: again: RestLeft —nothingLeft→ AnythingMerged
      Note over Lane: again: AwaitLayer —layerReleased→ Merge
      Note over Lane: again: AwaitLayer —checkFailed→ RecordStop
      Note over Lane: again: AwaitLayer —failed→ RecordStop
      Note over Lane: again: AwaitLayer —timedOut→ RecordLayerWaiting
      Note over Lane: again: Merge —merged→ NextIssue
      Note over Lane: again: Merge —checkFailed→ RecordStop
      Note over Lane: again: Merge —failed→ RecordStop
      Note over Lane: again: AskBranch —branchNamed→ NextIssue
      Note over Lane: again: AskBranch —noBranch→ AnythingMerged
      Note over Lane: again: AskFirstPublish —firstPublishAsked→ HandBack
      Note over Lane: again: AskFirstPublish —checkFailed→ RecordStop
      Note over Lane: again: AskFirstPublish —failed→ RecordStop
      Note over Lane: again: RecordLayerWaiting —layerWaitingRecorded→ RestLeft
      Note over Lane: again: AwaitVersionLayer —versionLayerReleased→ MergeVersion
      Note over Lane: again: AwaitVersionLayer —checkFailed→ RecordStop
      Note over Lane: again: AwaitVersionLayer —failed→ RecordStop
      Note over Lane: again: AwaitVersionLayer —timedOut→ RecordVersionLayerWaiting
      Note over Lane: again: MergeVersion —checkFailed→ RecordStop
      Note over Lane: again: MergeVersion —failed→ RecordStop
      Note over Lane: again: RecordVersionLayerWaiting —versionLayerWaitingRecorded→ HandBack
      Note over Lane: again: ConfirmVersions —versionsServed→ HandBack
      Note over Lane: again: ConfirmVersions —versionsNotServed→ HandBack
      Note over Lane: again: ConfirmVersions —checkFailed→ RecordStop
      Note over Lane: again: ConfirmVersions —failed→ RecordStop
      Note over Lane: again: AskTrust —trustAsked→ HandBack
      Note over Lane: again: AskTrust —checkFailed→ RecordStop
      Note over Lane: again: AskTrust —failed→ RecordStop
      Note over Lane: again: WaitRegistry —registryWaited→ ConfirmVersions
    Lane-->>-Followup: waitingOnHuman | laneDone (RunLanes joins)
  end
  Shared-->>Followup: GatherResults reads lanes/*.md
  Note over Followup: again: Collect —failed→ RecordCollectFailure
  Note over Followup: again: Prepare —checkFailed→ RecordPrepareFailure
  Note over Followup: again: Prepare —failed→ RecordPrepareFailure
  Note over Followup: again: RecordPrepareFailure —prepareFailureRecorded→ StopRun
  Note over Followup: again: RunLanes —lanesWaiting→ GatherResults
  Note over Followup: again: RunLanes —childFailed→ GatherResults
  Note over Followup: again: GatherResults —gathered→ HandOff
```

