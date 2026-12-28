# RESULT

Verified with stand-ins, no real agent tried: 5 process(es) compiled by the Formalize3 compiler from `model.json` (6666 lines) into 144 files (53865 lines). 68 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane, LayeredRelease, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: CommitNote.noteCommitted "The session's committed and linked note passed the check." joins two facts ("and linked"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 59 pairs, 18 covering routes; Gate 31 pairs, 12 covering routes; Lane 38 pairs, 14 covering routes; LayeredRelease 6 pairs, 2 covering routes; Release 52 pairs, 15 covering routes; 34 ms)
cases: ok (79 table leaves, 39997 cases, 61 from cases.json; 9888 ms)
  paths-needed: 79 crossings, 48 covered, 31 no path checks; keep 6 of 69 paths: gate-after-fix-pass-due-elsewhere, lane-merge-merge-held-elsewhere, real-as-given, release-await-publish-publisher-missing-no-ticket-to-mark, release-draft-first-publish-revise-no-ticket-to-mark, release-lower-settled-held-by-lower-no-ticket-to-mark
  NEEDED      Followup: parameter checkout of Lane (Lanes → Lane/OpenLane, Lane/GatePr): no path checks it where it is used
  NEEDED      Followup: parameter notes of Lane (Lanes → Lane/OpenLane, Lane/GatePr): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter branch of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter hub of Lane (Lanes → Lane/GatePr): no path checks it where it is used
  NEEDED      Followup: parameter lanes of LayeredRelease (ReleaseAll → LayeredRelease/OrderLayers, LayeredRelease/NextLayer): no path checks it where it is used
  NEEDED      Followup: parameter repos of LayeredRelease (ReleaseAll → LayeredRelease/ReleaseLayer): no path checks it where it is used
  NEEDED      Followup: parameter hub of LayeredRelease (ReleaseAll → LayeredRelease/ReleaseLayer): no path checks it where it is used
  NEEDED      Gate: var spentNote (NameRisk, Judge → BlockGate): no path checks it where it is used
  NEEDED      Gate: var fixedAll (NameRisk, FixFindings → FixFindings, PassGate, BlockGate): no path checks it where it is used
  NEEDED      Gate: var evidenceAsk (Judge → Review): no path checks it where it is used
  NEEDED      Gate: var waitingNow (Judge, FixFindings, ReviewStopped, JudgeStopped, FixFindingsStopped, NameRiskStopped → BlockGate): no path checks it where it is used
  NEEDED      Lane: var issueRef (NextIssue → Claim, Merge, RestLeft): no path checks it where it is used
  NEEDED      Lane: var acceptedPr (NextIssue, Fix → Fix, FixStopped): no path checks it where it is used
  NEEDED      Lane: var ticket (Fix → GatePr): no path checks it where it is used
  NEEDED      Lane: file gate-fixed.md (TakeVerdict, TakeBlock → TakeVerdict): no path checks it where it is used
  NEEDED      Lane: file gate-filed.md (TakeVerdict, TakeBlock → TakeVerdict): no path checks it where it is used
  NEEDED      Lane: parameter repo of Gate (GatePr → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
  NEEDED      Lane: parameter pr of Gate (GatePr → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
  NEEDED      LayeredRelease: var layers (OrderLayers → NextLayer): no path checks it where it is used
  NEEDED      LayeredRelease: var layerIndex (OrderLayers, NextLayer → NextLayer): no path checks it where it is used
  NEEDED      LayeredRelease: var layerLanes (NextLayer → ReleaseLayer): no path checks it where it is used
  NEEDED      LayeredRelease: parameter repo of Release (ReleaseLayer → Release/GateVersion, Release/TakeRecord, Release/TakeReason, Release/WriteReleased, Release/WriteWaiting, Release/WriteNothing): no path checks it where it is used
  NEEDED      LayeredRelease: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      LayeredRelease: parameter dependsOn of Release (ReleaseLayer → Release/CheckLower): no path checks it where it is used
  NEEDED      LayeredRelease: parameter hub of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      Release: var lowerWaits (CheckLower → LowerSettled): no path checks it where it is used
  NEEDED      Release: var fixedAll (VersionPr, TakeRecord, TakeReason → TakeRecord, TakeReason, WriteReleased, WriteWaiting): no path checks it where it is used
  NEEDED      Release: var releaseNote (VersionPr → WriteNothing): no path checks it where it is used
  NEEDED      Release: parameter repo of Gate (GateVersion → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
  NEEDED      Release: parameter pr of Gate (GateVersion → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
  branches: 20 decision branches, 13 taken by a path
  BRANCH      Followup/WaitingLeft:itemsWaiting: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:passDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:mergeDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/LowerSettled:heldByLower: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/LowerSettled:lowerDone: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/NewPackages:firstPublishNeeded: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/NewPackages:allKnown: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       as-given (resolved)
PASS       brief-lanes-failed (stoppedEarly)
PASS       brief-lanes-stopped (stoppedEarly)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       collect-failed (stoppedEarly)
PASS       collect-revised-fix-none-waiting (resolved)
PASS       commit-note-check-failed-none-waiting (resolved)
PASS       commit-note-failed-none-waiting (resolved)
PASS       commit-note-note-committed-none-waiting (resolved)
PASS       commit-note-note-held-none-waiting (resolved)
PASS       commit-note-revised-fix-none-waiting (resolved)
PASS       gate-after-fix-pass-due-elsewhere (waitingOnHuman)
PASS       gate-after-fix-pass-due-no-ticket-to-mark (waitingOnHuman)
PASS       gate-fix-findings-not-fixable-elsewhere (waitingOnHuman)
PASS       gate-fix-findings-not-fixable-no-ticket-to-mark (waitingOnHuman)
PASS       gate-fix-findings-revise (resolved)
PASS       gate-fix-findings-stopped-fix-findings-stopped-elsewhere (waitingOnHuman)
PASS       gate-fix-findings-stopped-fix-findings-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       gate-name-risk-revise (resolved)
PASS       gate-name-risk-stopped-name-risk-stopped-elsewhere (waitingOnHuman)
PASS       gate-name-risk-stopped-name-risk-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       gate-review-revise (resolved)
PASS       gate-review-stopped-review-stopped-elsewhere (waitingOnHuman)
PASS       gate-review-stopped-review-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       lane-claim-revise (resolved)
PASS       lane-claim-stopped-claim-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       lane-fix-needs-human-elsewhere (waitingOnHuman)
PASS       lane-fix-needs-human-no-ticket-to-mark (waitingOnHuman)
PASS       lane-fix-revise (resolved)
PASS       lane-fix-stopped-fix-stopped-twice-no-ticket-to-mark (waitingOnHuman)
PASS       lane-merge-merge-held-elsewhere (waitingOnHuman)
PASS       lane-merge-merge-held-twice-no-ticket-to-mark (waitingOnHuman)
PASS       lane-merge-merged-twice (resolved)
PASS       lane-merge-revise (resolved)
PASS       lane-merge-stopped-merge-stopped-elsewhere (waitingOnHuman)
PASS       lane-merge-stopped-merge-stopped-twice-no-ticket-to-mark (waitingOnHuman)
PASS       lane-post-waiting-revise-elsewhere (waitingOnHuman)
PASS       lane-post-waiting-revise-no-ticket-to-mark (waitingOnHuman)
PASS       lanes-lane-cut-short (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       prepare-check-failed (stoppedEarly)
PASS       prepare-failed (stoppedEarly)
PASS       release-await-publish-job-failed-no-ticket-to-mark (waitingOnHuman)
PASS       release-await-publish-publisher-missing-no-ticket-to-mark (waitingOnHuman)
PASS       release-await-publish-revise (resolved)
PASS       release-await-publish-stopped-await-publish-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       release-confirm-npm-not-served-no-ticket-to-mark (waitingOnHuman)
PASS       release-confirm-npm-revise (resolved)
PASS       release-confirm-npm-stopped-confirm-npm-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       release-draft-first-publish-revise-no-ticket-to-mark (waitingOnHuman)
PASS       release-draft-first-publish-stopped-draft-first-publish-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       release-draft-trust-revise-no-ticket-to-mark (waitingOnHuman)
PASS       release-draft-trust-stopped-draft-trust-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       release-lower-settled-held-by-lower-no-ticket-to-mark (waitingOnHuman)
PASS       release-merge-version-revise (resolved)
PASS       release-merge-version-stopped-merge-version-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       release-merge-version-version-held-no-ticket-to-mark (waitingOnHuman)
PASS       release-new-packages-first-publish-needed-no-ticket-to-mark (waitingOnHuman)
PASS       release-post-comment-revise-no-ticket-to-mark (waitingOnHuman)
PASS       release-version-pr-revise (resolved)
PASS       release-version-pr-stopped-version-pr-stopped-no-ticket-to-mark (waitingOnHuman)
PASS       release-version-pr-version-handed-back (resolved)
PASS       resolved (resolved)
PASS       stopped-early (stoppedEarly)
PASS       write-note-check-failed-none-waiting (resolved)
PASS       write-note-failed-none-waiting (resolved)
  unproved  Followup: 10 of 59 pair(s) no path's trace takes, each on a covering route: Lanes:childFailed, ReleaseAll:childFailed, HandOff/WaitingLeft:itemsWaiting, HandOff/LabelTicket:ticketLabelled, HandOff/LabelTicket:wayfinderCommented, HandOff/LabelTicket:revise, HandOff/LabelTicket:failed, HandOff/LabelTicketFailed:labelTicketFailed, HandOff/LabelTicket:checkFailed, HandOff/LabelTicketCheckFailed:labelTicketCheckFailed
  unproved  Gate: 8 of 31 pair(s) no path's trace takes, each on a covering route: Passes/Judge:mergeDecided, Passes/Judge:passesSpent, Passes/Judge:evidenceSpent, Passes/Judge:evidenceAsked, Passes/Judge:failed, NameRisk:checkFailed, Passes/Review:checkFailed, Passes/FixFindings:checkFailed
  unproved  Lane: 7 of 38 pair(s) no path's trace takes, each on a covering route: IssueWork/GatePr:childFailed, PostWaiting:failed, Claim:checkFailed, IssueWork/Fix:checkFailed, AskBranch:reask, PostWaiting:checkFailed, IssueWork/Merge:checkFailed
  unproved  LayeredRelease: 1 of 6 pair(s) no path's trace takes, each on a covering route: ReleaseLayer:childFailed
  unproved  Release: 9 of 52 pair(s) no path's trace takes, each on a covering route: GateVersion:childFailed, VersionPr:checkFailed, PostComment:failed, PostComment:checkFailed, DraftFirstPublish:checkFailed, Publish/MergeVersion:checkFailed, Publish/AwaitPublish:checkFailed, Publish/ConfirmNpm:checkFailed, DraftTrust:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Followup/WaitingLeft: no generated path sends itemsWaiting (a path made for it stops: WaitingLeft sends noneWaiting, not itemsWaiting): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: Followup/LabelTicket (no generated path sends ticketLabelled, wayfinderCommented); Followup/LabelTicketFailed (no generated path sends labelTicketFailed); Followup/LabelTicketCheckFailed (no generated path sends labelTicketCheckFailed)
COVER   Gate/Judge: no generated path sends mergeDecided, passesSpent, evidenceSpent, evidenceAsked (mergeDecided: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:mergeDecided (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased); passesSpent: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:passesSpent (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased); evidenceSpent: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:evidenceSpent (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased); evidenceAsked: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:evidenceAsked (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Followup/ReportNothing: nothingReported → the end nothingToDo: sent as nothingToDo
EVENT   Followup/Finish: leftToHuman → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/Finish: allResolved → the end resolved: sent as resolved
EVENT   Followup/ReportStop: stopReported → the end stoppedEarly: sent as stoppedEarly
EVENT   LayeredRelease/NextLayer: layersDone → the end layersReleased: sent as layersReleased
EVENT   Lane/CloseLane: laneClosed → the end laneDone: sent as laneDone
EVENT   Lane/StopLane: laneHalted → the end laneStopped: sent as laneStopped
EVENT   Gate/PassGate: passHanded → the end passed: sent as passed
EVENT   Gate/BlockGate: blockHanded → the end blocked: sent as blocked
EVENT   Release/WriteReleased: releaseWritten → the end released: sent as released
EVENT   Release/WriteWaiting: waitingWritten → the end releaseWaiting: sent as releaseWaiting
EVENT   Release/WriteNothing: nothingWritten → the end nothingToRelease: sent as nothingToRelease
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | Followup | 4 | 2 | 0 |
| 1 | Gate | 3 | 0 | 0 |
| 1 | Lane | 1 | 6 | 0 |
| 1 | Release | 2 | 2 | 0 |
| 1 | contracts | 11 | 1 | 0 |
| 2 | Followup | 0 | 1 | 0 |
| 2 | Gate | 2 | 0 | 0 |
| 2 | Lane | 0 | 3 | 0 |
| 2 | LayeredRelease | 0 | 1 | 0 |
| 2 | Release | 0 | 0 | 0 |
| 2 | contracts | 2 | 0 | 0 |

Sent to the writer:

- high `Followup/Prepare`: The prompt tells the agent to attach each repository in the cloud with add_repo and access "push", but the state's tools are only read_data, Read and Bash. In a cloud run the agent cannot do that step: it either gives up, and the run ends stoppedEarly, or returns a checkout that the lanes may not be able to push from, which the check (any non-empty checkout) accepts. Suggested: Give Prepare the add_repo tool (and the one that registers the repository), or describe a way to attach the repository that works with Bash.
- medium `Followup/Collect`: nothingToWork is accepted with an empty setAside and with named missing or empty, for example when the root ticket's comments link no follow-up, or when the agent leaves out named. ReportNothing then writes only 'No issue to work.' and an empty list, so the run ends nothingToDo with a report that gives no reason. (it says: "No issue was left to work; report.md says why.") Suggested: Require named with nothingToWork, and have ReportNothing state that the request led to no follow-up issue when setAside is empty.
- low `Followup/BriefLanes`: The briefed check also refuses a missing lane-brief.md or a missing Work, Handback or Shared container heading, but its message only says 'Return one entry in laneNotes for each lane.' The prompt tells a refused agent to fix only what the check names, so with a wrong heading it can repeat the same brief until the rounds run out, and the run ends stoppedEarly. Suggested: Name lane-brief.md and its three required headings in the message as well.
- low `Followup/Collect`: The order check lets a higher-numbered issue stand before a lower-numbered one of the same kind whenever the later one has any buildsOn entry, even one outside the lane or already placed earlier. A lane ordered #9, #3 where #3 builds only on an issue outside the lane passes as collected, and the lane works it in the wrong order. (it says: "Lanes are ordered by layer, and each lane has bugs before features, an issue before those building on it, then by number.") Suggested: Allow a higher number first only when the later issue builds on an issue of the same lane that is not placed before the higher-numbered one.
- high `Gate/Review`: The `reviewed` event only checks that reviewedSha is not empty; neither it nor Judge.mergeDecided compares it with headNow. When the reviewer reads another commit (the branch moved since the hand-back, or an old clone was read), Judge can still decide merge and PassGate writes headNow as the head that may be merged, although that commit was not the one reviewed. FixFindings' check `fixedSha != reviewedSha` also passes then with no fix pushed. (it says: "The caller can merge the pull request at the head reviewed, or tell the human what blocks it.") Suggested: Require `outputs.reviewedSha == vars.headNow` (the full SHA) in Review's `reviewed` event, and say so in its message.
- medium `Gate/BlockGate`: Judge appends a record row with its gate line to `records` on humanNeeded, passesSpent and every earlier pass, but BlockGate neither takes `records` as input nor writes gates/<repo>-<pr>.md. On a blocked end the record of the passes made is lost, so the caller has nothing to post. After passesSpent the human is even told to "read the review on the pull request", which no state posted or handed on. (it says: "The gate's record, to post on the pull request.") Suggested: Give BlockGate the optional input `records` and have it write gates/<repo>-<pr>.md when it is not empty, as PassGate does.
- medium `Gate/FixFindings`: The lane is told to file flakes and return them in filedNow, but also to leave filedNow and fixedNow out with any event other than `fixed`, and `notFixable` has no `set`. When the lane fixes and pushes some findings or files an issue, then meets one it cannot fix, BlockGate writes filed/ and fixed/ without them, and the caller never learns of them. (it says: "The issues filed during the gate.") Suggested: Allow filedNow and fixedNow with `notFixable`, and append them to filedAll and fixedAll in that event's `set`.
- medium `Lane/Claim`: On claimedElsewhere the issue gets a "set aside" row and the lane goes on to NextIssue and can end laneDone with success. That issue is neither merged and closed nor left with a pull request and Waiting on human, so a successful end does not meet the criterion, and the waiting file does not mention it. (it says: "Each issue is merged with its record posted and closed, or its pull request is left open with Waiting on human on the issue.") Suggested: Add to the criterion the case of an issue set aside because another session holds a live claim, named in the lane's result.
- high `Release/AwaitPublish`: The prompt tells the agent to return a filed flake in filedNow, but the state does not declare filedNow as an output, so it cannot be returned. The only writer is AwaitPublishStopped, which sets it to []. When a flake is filed during the publish wait, WriteReleased and WriteWaiting write a blank release-filed/<repo>.md and the filed issue is lost to the caller. (it says: "The flakes filed during the release.") Suggested: Declare filedNow (optional, array of strings) as an output of AwaitPublish and list it in its prompt, and have AwaitPublishStopped keep a value already there or say that filed flakes are unknown.
- medium `Release/DraftFirstPublishStopped`: This state is reached only before any merge, with a brand-new package in the pull request. Its comment still says "See whether it was merged and published, and finish it." It names no new package and does not say that the pull request must stay open until the first publish. A human who follows it may merge the pull request, whose publish then fails with a 404. (it says: "A version pull request with a brand-new package stays open.") Suggested: Build waitingText from newPackages: ask for the first publish of each one, and say that the pull request was not merged and stays open until then.
- high `Gate`: The end `passed` lets the pull request be merged at "the head handed back", and the parameter headSha calls the lane's original head "The head handed back". After a fix made in the gate, that is the unfixed head, while the goal speaks of "the head reviewed". A caller judging by the contract can merge without the fixes, and nothing promises that the fixes are in the head to merge. (it says: "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human.") Suggested: Say that `passed` means the pull request may be merged at the head named in gates/*-*-head.md, which contains every fix the verdict required and has green CI.
- high `Gate`: The criterion "no critical finding is open in a pass" is false whenever a pass finds a critical one, and always when the gate ends `blocked` over an open critical. The limits are promised nowhere: at most three passes, and at most two requests to reproduce a fix through the shipped dependencies. A gate could loop on, or pass with an unproven fix, and still keep its contract. (it says: "That happens on `Waiting on human`, or when a critical finding is still open after three passes.") Suggested: Say: on `passed`, no critical finding is open and every critical fix was re-verified; after three passes with a critical open, or two failed requests to reproduce the fix through the shipped dependencies, the gate ends `blocked` and says what is open or could not be reproduced.
- high `Gate`: The contract only says findings were judged "by the rubric", so the explicit judging rules are not carried. Missing are: newly granted authority is class d, a test that bypasses the production path is no evidence, and a fail-open note is upgraded to high. Also missing are that the reviewer is told the change's risk, that a re-verification reads only the fix diff with the earlier records, and that each finding gets a severity and reason. (it says: "A change that newly grants authority to requests that did not have it is class d.") Suggested: Add criteria stating these three judging rules, that the reviewer was given the named risk (and on a later pass only the fix diff with earlier records), and that the verdict gives each finding's judged severity and reason.
- high `Release`: "npm serves every new version" is demanded whenever the version pull request was merged. The source and the answers foresee a merged pull request whose publish fails or whose version npm does not serve, which must end `releaseWaiting`. A run that rightly waits on the human therefore fails its own contract. (it says: "A 404 for a package that already exists") Suggested: Limit the criterion to the end `released`: npm view shows every new version; otherwise the release ends `releaseWaiting` naming the versions not served.
- high `Release`: No criterion says what the human is told when a release waits. The comment for a first publish with the repository's own steps, the `npm trust github …` commands with the re-run for a 404, and the failure with next steps for other causes are all unpromised. Neither are the ordinary remedies before giving up: one re-run of only the failed jobs for a flake, and a few minutes for npm to serve the version. (it says: "Comment the `npm trust github …` commands and "re-run the failed publish job".") Suggested: Add: a waiting release carries a Waiting on human comment with the exact steps for its cause (first publish, missing trusted publisher, other failure), and another failure waits only after the flake re-run and the wait for npm.
- high `Lane`: The branch rules are in no criterion, though the lane is the one that keeps them. Nothing promises that the next issue starts only after the previous pull request merged, that the branch is never restarted over an open pull request, or that the human is asked for another branch name before the rest starts. A lane could overwrite a waiting pull request's branch unnoticed. (it says: "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request.") Suggested: Add: the session branch was restarted from origin/main only after its previous pull request merged, never over an open one; behind an open pull request, the rest started only on another branch name the human gave.
- high `Lane`: The criterion allows only a merged issue or one whose pull request is left open. When the human gives no branch name, the remaining issues were never started and have no pull request, so a correct `laneStopped` run breaks the contract. Nor does it promise that these issues are listed as waiting with the step needed. (it says: "The rest of the lane is not started. List those issues as waiting on human, with the step needed (give another branch name, or land or close the open pull request).") Suggested: Add a third outcome: on `laneStopped`, each issue not started is listed as waiting on human with the step needed: give another branch name, or land or close the open pull request.
- high `Lane`: Nothing promises how an issue's fix must reach its merge: tests written first, CI green on the head before the gate, the gate passed, and the merge made at the gate's head only. "Merged with its record posted" also holds for a merge at a later, unreviewed head or for a fix without tests. (it says: "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue.") Suggested: Add: each fix has tests written first, went to the gate with CI green on its head, and was merged only after the gate passed, at exactly the head the gate allowed.
- high `Lane, Gate and Release`: The contracts export lists of filed issues, but no criterion says what must be filed or kept out. Problems outside an issue's scope could ride along in the pull request, or be filed as duplicates. A CI flake could be retried with an empty commit or a retry inside a test, and never be filed. (it says: "They never ride along in an unrelated pull request.") Suggested: Add to each contract concerned: every out-of-scope problem found was filed in the project's tracker after a duplicate check and is not in the pull request; for a flake only the failed jobs were re-run and the flake was filed, with no retry in a test and no empty commit.
- medium `Followup`: Setting an issue aside needs only "a stated reason", and no criterion says which checks each issue must pass. An issue that is closed, claimed by someone else or a duplicate could sit in a lane and be worked without breaking the contract. (it says: "it has no live claim;") Suggested: Say: every issue in a lane was found open, without a live claim and not a duplicate, and any other was set aside with that reason.
- medium `Followup`: No criterion says that a repository whose lane left issues waiting or not started is still released with what was merged. A run that skips that release, leaving finished fixes unshipped, would keep the contract. (it says: "Yes: release what was merged, through the same gate, and list the unfinished issues as waiting.") Suggested: Add: every repository with merged changes had its release taken up, even when its lane left issues unfinished, unless it is held for a lower release that waits.
- medium `Gate/Judge`: Finding review:1.Gate.2 is only partly put right: BlockGate now writes the record, but the evidence route puts nothing in it. evidenceAsked and evidenceSpent do not append to `records`, and the prompt tells Judge to leave recordRow out with evidenceAsked. When the evidence is asked for a third time in the first pass, the gate ends blocked with a blank gates/<repo>-<pr>.md although the pass was reviewed and judged; in a later pass that pass's line is missing. The caller has no record of the pass or its other findings to post. (it says: "The record handed on carries a gate line for each pass.") Suggested: Have Judge return recordRow with its gate line for evidenceAsked too (prompt and check), and append it to `records` in evidenceSpent's `set`, leaving evidenceAsked without the append so that a pass gets one row.
- low `Gate/FixFindings`: The change for review:1.Gate.3 now tells the lane to return in fixedNow what it fixed 'whichever way it ends', but fixedNow's schema has minItems 1. A lane that ends notFixable with nothing fixed and returns the natural empty list has its answer refused by the schema, and must find out for itself to leave the variable out. Suggested: Drop minItems from fixedNow, since the `fixed` event already checks size(outputs.fixedNow) > 0, or say in the prompt to leave fixedNow out when nothing was fixed.
- medium `Release`: review:1.contracts.5 is only partly put right. For a version npm does not serve after a green publish job, the contract only promises that the shared data names the missing versions. It promises neither a Waiting on human comment nor the next steps, so a run can leave the human with a bare version number and still keep its contract. (it says: "The human: the release waits, with a "Waiting on human" comment giving the failure and the exact next steps.") Suggested: Say: when the publish job fails for another reason, or npm does not serve a version after a green job, a Waiting on human comment gives the failure and the exact next steps.
- medium `Followup`: Followup demands that every issue in a lane ended merged and closed or waiting on human. Lane also allows an issue to be set aside because another session holds a live claim. When another session claims an issue after it was collected, a correct Lane run makes Followup fail its own criterion. Suggested: Say: every issue in a lane ended merged and closed, waiting on human, or set aside with the reason that another session holds a live claim on it.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Followup/Gather`: A lane that ends laneStopped (issues left) or fails goes on to Releases just like a finished one, and nothing records which issues were not worked. Gather prints only the lines in lanes/<repo>.md, which name the issues the lane took, or one row 'the lane gave no result' and 'look at its issues' without numbers. The run can then end with success while some issues are neither merged nor waiting on human, and report.md does not name them. (it says: "One lane ran per repository, and every issue in it ended merged and closed or waiting on human.") Suggested: In Gather, compare each lane's issues with its lanes/<repo>.md and add a table row and a Waiting on human line, with the step to take, for every issue without a result; keep which lanes were cut short or lost.
- medium `Followup/Finish`: When Checkpoint fails or its check is exhausted, CheckpointFailed or CheckpointCheckFailed only adds a line to missed and the run goes on. Finish looks at waiting alone, so a run with a root ticket and no confirmed Progress comment still ends resolved, and report.md opens with 'Blocked on you: Nothing.' above the line saying the checkpoint was not posted. (it says: "The root ticket has a Progress comment with the table and the Waiting on human lines.") Suggested: When the checkpoint was not posted or confirmed, add posting progress.md on the root ticket to waiting, so the report leads with it and the run ends waitingOnHuman.
- high `Lane/FixStopped`: When Fix opened a pull request but gave no accepted answer (CI never green in three rounds, or the agent failed), FixStopped sets pr to acceptedPr, which NextIssue reset to 0. RestLeft then takes branchFree: the row says "none, waiting on human" although a pull request is open, and the next issue is worked on the same branch. Its commits land on the open pull request, or its Fix is stuck on "Never restart it over an open pull request". (it says: "One line per issue: the issue, its pull request and state.") Suggested: After Fix stops, look up on GitHub whether branchNow has an open pull request and put its number in pr before RestLeft decides, or treat the branch as blocked when that is unknown.
- medium `Lane/PostWaiting`: On checkFailed and failed, PostWaiting goes to RestLeft exactly as on waitingPosted. The row then says "waiting on human" and the lane can end laneDone (success) although no Waiting on human comment is on the issue, and neither the row nor the waiting line says so. The criterion's named proof, NextIssue, only compares index with the number of issues, so nothing catches it. (it says: "Each issue is merged with its record posted and closed, or its pull request is left open with Waiting on human on the issue.") Suggested: Route checkFailed and failed through a state that records in the row and the waiting line that the comment is not on the issue and must be posted, and do not count that issue as worked to its end.
- medium `Lane/MergeStopped`: Merge acts in steps (post, merge, close), so it can stop after the pull request was merged, for example when closing the issue fails or its answers are refused. MergeStopped does not look: pr stays above 0, so the row says "waiting on human", and with issues left AskBranch tells the human the pull request "stays open and blocks the branch", which is untrue. If they decline, the lane stops with issues left although the branch was free. (it says: "Each issue is merged with its record posted and closed, or its pull request is left open with Waiting on human on the issue.") Suggested: After Merge stops, read the pull request's and issue's state back, and record a merged one as merged with what is still missing, without asking for a branch.
- medium `Lane/AskBranch`: The state leaves only when the human answers with another name or declines; nothing goes on without them. If they do not reply, the lane never reaches laneStopped, the end meant for a missing branch name, and the results of the issues already worked are never written to the shared data, so the starter waits too. (it says: "The lane stopped with issues left, for want of a branch name.") Suggested: Give the question a time limit after which the lane takes noBranch to StopLane.
- low `Lane/FixStopped`: filedAll is only extended on handedBack and needsHuman. When Fix filed issues and then stopped, FixStopped neither adds them nor says they may exist, so lane-filed/<repo>.md omits issues the lane did file. (it says: "The issues the lane filed.") Suggested: On the stopped route, look up the issues filed during this fix and add them to filedAll, or state in waitingNow that filed issues may be missing from the list.
- low `Lane/AskBranch`: branchNamed only compares the name with branchNow. After a second issue is blocked in the same lane, the human can name the first blocked branch again and it is accepted, though its pull request is still open. The next issue is then worked on that open pull request's branch, against the state's goal of not touching an open pull request. Suggested: Keep the list of branches blocked in this lane and refuse any name in it.
- high `Release/VersionPr`: The state only accepts a pull request with green CI, or nothing to release. When CI on the version pull request is red, or a release is due but no version pull request exists, neither event is true. The agent is refused until its rounds run out, and VersionPrStopped then records only "its answers did not pass the check". The human is not told that CI is red, which pull request it is, or what is missing, and no comment is posted. The agent is also pushed towards a false noVersionPr, which ends in success. (it says: "or the human knows what holds them.") Suggested: Add an event for a version pull request that cannot be handed back (CI red or pending, or a release due without a pull request) with a note that goes into waitingText, routed to WriteWaiting, or to PostComment when there is a pull request number.
- medium `Release/TakeRecord`: Gate may fix the pull request and pass a different head, and TakeRecord takes that new headSha. packages and newPackages still describe the head VersionPr handed back. If a gate fix changes the versions or packages released, NewPackages decides on the old list and may let a brand-new package be merged, and ConfirmNpm and WriteReleased check and report the old versions. (it says: "npm serves every new version.") Suggested: When the head the gate passed differs from the one handed back, read packages and newPackages again at the new head before NewPackages.
- high `Followup`: The hand-off is only partly promised. No criterion carries the handoff note (when it is written, what it holds, its commit and the link on the root ticket), or the `ready-for-human` label with its Wayfinder exception. Nor does any say that report.md holds the issue, pull request and release table, the fixed gate findings, the issues filed and the numbered waiting list, which matters most when there is no root ticket. (it says: "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead;") Suggested: Add criteria for report.md's four contents; for a note written and committed only when the issues can't hold what is left, linked from the root ticket or else the affected issues; and for the label, or the comment on a Wayfinder ticket, when something waits.
- medium `Followup/Prepare`: The new canPush check accepts only canPush true, and neither the prompt nor the events say what to do when a repository really cannot be pushed to. An honest canPush false is refused three times, then PrepareStopped replaces the check's message with 'its answers did not pass the check'. The run ends stoppedEarly with a report.md that names neither the repository nor the missing push access the human must grant. (it says: "The run stopped before any lane started; report.md says why.") Suggested: Add an outcome to Prepare for a repository that cannot be pushed to, returning its name and the git error, and have stopped (and so report.md) carry that text.
- high `Lane/FixStopped`: acceptedPr is reset to 0 in NextIssue and set only when Fix's answer is accepted, so on every route into FixStopped it is still 0 and pr becomes 0. When Fix opened a pull request but then stopped (CI never got green in three answers, or the agent failed), RestLeft takes branchFree instead of branchBlocked. The next issue is then worked on the same branch behind the open pull request without asking the human, and the lane's row says 'none, waiting on human'. (it says: "Behind an open pull request, the rest of the lane started only on another branch name the human gave.") Suggested: After Fix stops, find out whether branchNow has an open pull request (a small lookup state, or treat the branch as blocked when this is unknown), and set pr from that before RestLeft decides.
- medium `Lane/PostWaiting`: checkFailed and failed go to RestLeft exactly as waitingPosted does. RestLeft then writes the row 'waiting on human', and the lane can end laneDone with success although no Waiting on human comment was put on the issue. Nothing in the lane's result says that the comment is missing. (it says: "left open with Waiting on human on it") Suggested: Route checkFailed and failed through a state that records in the row and the waiting line that the comment could not be posted and must be added by the human, and have the contract name that case.
- low `Lane/AskBranch`: branchNamed only compares the answer with branchNow, the branch blocked last. When a second pull request is left open on the second branch, the human can name the first branch again, which still has its own open pull request. The check accepts it and the next issue starts on a blocked branch. (it says: "Behind an open pull request, the rest of the lane started only on another branch name the human gave.") Suggested: Keep a list of the branches left with an open pull request and refuse any name in it, not only branchNow.
- medium `LayeredRelease/ReleaseLayer`: When a Release child fails without reaching one of its ends, `childFailed` goes straight to NextLayer and nothing records the failure. That repository may have no releases/<repo>.md, yet the higher layers are taken up and the run ends `layersReleased`, a success whose description is then untrue. A dependent repository above and the hand-off have no result saying that the lower release failed or waits. (it says: "Every layer's release was taken up; each result is in releases/<repo>.md.") Suggested: Route `childFailed` through a state that writes releases/<repo>.md (and the waiting note) for each repository whose release failed, saying it waits on the human and why, before going to NextLayer.

## Findings

- untested `cover:Followup/WaitingLeft`: no generated path sends itemsWaiting (a path made for it stops: WaitingLeft sends noneWaiting, not itemsWaiting): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: Followup/LabelTicket (no generated path sends ticketLabelled, wayfinderCommented); Followup/LabelTicketFailed (no generated path sends labelTicketFailed); Followup/LabelTicketCheckFailed (no generated path sends labelTicketCheckFailed)
- untested `cover:Gate/Judge`: no generated path sends mergeDecided, passesSpent, evidenceSpent, evidenceAsked (mergeDecided: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:mergeDecided (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased); passesSpent: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:passesSpent (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased); evidenceSpent: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:evidenceSpent (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased); evidenceAsked: a path made for it stops: ReleaseAll: LayeredRelease never sends Judge:evidenceAsked (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:Followup`: parameter checkout of Lane (Lanes → Lane/OpenLane, Lane/GatePr): no path checks it where it is used
- unchecked `needed:Followup`: parameter notes of Lane (Lanes → Lane/OpenLane, Lane/GatePr): no path checks it where it is used
- unchecked `needed:Followup`: parameter laneBrief of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter branch of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter hub of Lane (Lanes → Lane/GatePr): no path checks it where it is used
- unchecked `needed:Followup`: parameter lanes of LayeredRelease (ReleaseAll → LayeredRelease/OrderLayers, LayeredRelease/NextLayer): no path checks it where it is used
- unchecked `needed:Followup`: parameter repos of LayeredRelease (ReleaseAll → LayeredRelease/ReleaseLayer): no path checks it where it is used
- unchecked `needed:Followup`: parameter hub of LayeredRelease (ReleaseAll → LayeredRelease/ReleaseLayer): no path checks it where it is used
- unchecked `needed:Gate`: var spentNote (NameRisk, Judge → BlockGate): no path checks it where it is used
- unchecked `needed:Gate`: var fixedAll (NameRisk, FixFindings → FixFindings, PassGate, BlockGate): no path checks it where it is used
- unchecked `needed:Gate`: var evidenceAsk (Judge → Review): no path checks it where it is used
- unchecked `needed:Gate`: var waitingNow (Judge, FixFindings, ReviewStopped, JudgeStopped, FixFindingsStopped, NameRiskStopped → BlockGate): no path checks it where it is used
- unchecked `needed:Lane`: var issueRef (NextIssue → Claim, Merge, RestLeft): no path checks it where it is used
- unchecked `needed:Lane`: var acceptedPr (NextIssue, Fix → Fix, FixStopped): no path checks it where it is used
- unchecked `needed:Lane`: var ticket (Fix → GatePr): no path checks it where it is used
- unchecked `needed:Lane`: file gate-fixed.md (TakeVerdict, TakeBlock → TakeVerdict): no path checks it where it is used
- unchecked `needed:Lane`: file gate-filed.md (TakeVerdict, TakeBlock → TakeVerdict): no path checks it where it is used
- unchecked `needed:Lane`: parameter repo of Gate (GatePr → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
- unchecked `needed:Lane`: parameter pr of Gate (GatePr → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
- unchecked `needed:LayeredRelease`: var layers (OrderLayers → NextLayer): no path checks it where it is used
- unchecked `needed:LayeredRelease`: var layerIndex (OrderLayers, NextLayer → NextLayer): no path checks it where it is used
- unchecked `needed:LayeredRelease`: var layerLanes (NextLayer → ReleaseLayer): no path checks it where it is used
- unchecked `needed:LayeredRelease`: parameter repo of Release (ReleaseLayer → Release/GateVersion, Release/TakeRecord, Release/TakeReason, Release/WriteReleased, Release/WriteWaiting, Release/WriteNothing): no path checks it where it is used
- unchecked `needed:LayeredRelease`: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:LayeredRelease`: parameter dependsOn of Release (ReleaseLayer → Release/CheckLower): no path checks it where it is used
- unchecked `needed:LayeredRelease`: parameter hub of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:Release`: var lowerWaits (CheckLower → LowerSettled): no path checks it where it is used
- unchecked `needed:Release`: var fixedAll (VersionPr, TakeRecord, TakeReason → TakeRecord, TakeReason, WriteReleased, WriteWaiting): no path checks it where it is used
- unchecked `needed:Release`: var releaseNote (VersionPr → WriteNothing): no path checks it where it is used
- unchecked `needed:Release`: parameter repo of Gate (GateVersion → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
- unchecked `needed:Release`: parameter pr of Gate (GateVersion → Gate/PassGate, Gate/BlockGate): no path checks it where it is used
- contested `items-alike:LayeredRelease/ReleaseLayer.spawn.itemKey`: two items of ReleaseLayer that read alike ("Scratched door!" and "scratched door", two people of one name) would both write release-fixed/${slug(params.repo)}.md, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, `vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1`, with a message that asks to tell them apart), or give each child its place as a parameter (`"id": "string(index + 1)"`) and name the file by it The writer's reason: Its list is the lanes, handed on unchanged, and Followup/Collect refuses lanes unless each repository's slug occurs once. Two items that read alike cannot reach it.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `stopped-early` | `stoppedEarly` | the shortest route to the end `stoppedEarly` |
| `brief-lanes-stopped` | `stoppedEarly` | `BriefLanesStopped` sends `briefLanesStopped` back to `ReportStop` once |
| `checkpoint-failed` | `resolved` | `CheckpointFailed` sends `checkpointFailed` back to `WriteNote` once |
| `checkpoint-check-failed` | `resolved` | `CheckpointCheckFailed` sends `checkpointCheckFailed` back to `WriteNote` once |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint` |
| `collect-failed` | `stoppedEarly` | `Collect` sends `failed` |
| `prepare-check-failed` | `stoppedEarly` | `Prepare` sends `checkFailed` |
| `prepare-failed` | `stoppedEarly` | `Prepare` sends `failed` |
| `brief-lanes-failed` | `stoppedEarly` | `BriefLanes` sends `failed` |
| `lanes-lane-cut-short` | `waitingOnHuman` | `Lanes` sends `laneCutShort` |
| `lane-merge-merged-twice` | `resolved` | one Lane: `Merge` sends `merged` back to `NextIssue` twice, on the route of `resolved` |
| `lane-fix-needs-human-elsewhere` | `waitingOnHuman` | one Lane: `Fix` sends `needsHuman`, on the route of `lanes-lane-cut-short` |
| `lane-merge-merge-held-elsewhere` | `waitingOnHuman` | one Lane: `Merge` sends `mergeHeld`, on the route of `lanes-lane-cut-short` |
| `lane-merge-stopped-merge-stopped-elsewhere` | `waitingOnHuman` | one Lane: `MergeStopped` sends `mergeStopped`, on the route of `lanes-lane-cut-short` |
| `lane-claim-revise` | `resolved` | one Lane: the check sends `Claim`'s malformed answer back once, on the route of `resolved` |
| `lane-fix-revise` | `resolved` | one Lane: the check sends `Fix`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-revise` | `resolved` | one Lane: the check sends `Merge`'s malformed answer back once, on the route of `resolved` |
| `lane-post-waiting-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `PostWaiting`'s malformed answer back once, on the route of `lanes-lane-cut-short` |
| `gate-fix-findings-not-fixable-elsewhere` | `waitingOnHuman` | one Gate: `FixFindings` sends `notFixable`, on the route of `lanes-lane-cut-short` |
| `gate-after-fix-pass-due-elsewhere` | `waitingOnHuman` | one Gate: `AfterFix` sends `passDue`, on the route of `lanes-lane-cut-short` |
| `gate-name-risk-stopped-name-risk-stopped-elsewhere` | `waitingOnHuman` | one Gate: `NameRiskStopped` sends `nameRiskStopped`, on the route of `lanes-lane-cut-short` |
| `gate-review-stopped-review-stopped-elsewhere` | `waitingOnHuman` | one Gate: `ReviewStopped` sends `reviewStopped`, on the route of `lanes-lane-cut-short` |
| `gate-fix-findings-stopped-fix-findings-stopped-elsewhere` | `waitingOnHuman` | one Gate: `FixFindingsStopped` sends `fixFindingsStopped`, on the route of `lanes-lane-cut-short` |
| `gate-name-risk-revise` | `resolved` | one Gate: the check sends `NameRisk`'s malformed answer back once, on the route of `resolved` |
| `gate-review-revise` | `resolved` | one Gate: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `gate-fix-findings-revise` | `resolved` | one Gate: the check sends `FixFindings`'s malformed answer back once, on the route of `resolved` |
| `release-version-pr-version-handed-back` | `resolved` | one Release: `VersionPr` sends `versionHandedBack`, on the route of `resolved` |
| `release-version-pr-revise` | `resolved` | one Release: the check sends `VersionPr`'s malformed answer back once, on the route of `resolved` |
| `release-merge-version-revise` | `resolved` | one Release: the check sends `MergeVersion`'s malformed answer back once, on the route of `resolved` |
| `release-await-publish-revise` | `resolved` | one Release: the check sends `AwaitPublish`'s malformed answer back once, on the route of `resolved` |
| `release-confirm-npm-revise` | `resolved` | one Release: the check sends `ConfirmNpm`'s malformed answer back once, on the route of `resolved` |
| `commit-note-note-committed-none-waiting` | `resolved` | `CommitNote` sends `noteCommitted` back to `WaitingLeft` once; there `WaitingLeft` sends `noneWaiting` |
| `commit-note-note-held-none-waiting` | `resolved` | `CommitNote` sends `noteHeld` back to `WaitingLeft` once; there `WaitingLeft` sends `noneWaiting` |
| `write-note-failed-none-waiting` | `resolved` | `WriteNoteFailed` sends `writeNoteFailed` back to `WaitingLeft` once; there `WaitingLeft` sends `noneWaiting` |
| `write-note-check-failed-none-waiting` | `resolved` | `WriteNoteCheckFailed` sends `writeNoteCheckFailed` back to `WaitingLeft` once; there `WaitingLeft` sends `noneWaiting` |
| `commit-note-failed-none-waiting` | `resolved` | `CommitNoteFailed` sends `commitNoteFailed` back to `WaitingLeft` once; there `WaitingLeft` sends `noneWaiting` |
| `commit-note-check-failed-none-waiting` | `resolved` | `CommitNoteCheckFailed` sends `commitNoteCheckFailed` back to `WaitingLeft` once; there `WaitingLeft` sends `noneWaiting` |
| `lane-merge-merge-held-twice-no-ticket-to-mark` | `waitingOnHuman` | one Lane: `Merge` sends `mergeHeld` back to `PostWaiting` twice, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `lane-fix-stopped-fix-stopped-twice-no-ticket-to-mark` | `waitingOnHuman` | one Lane: `FixStopped` sends `fixStopped` back to `PostWaiting` twice, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `lane-merge-stopped-merge-stopped-twice-no-ticket-to-mark` | `waitingOnHuman` | one Lane: `MergeStopped` sends `mergeStopped` back to `PostWaiting` twice, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `lane-fix-needs-human-no-ticket-to-mark` | `waitingOnHuman` | one Lane: `Fix` sends `needsHuman`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `lane-claim-stopped-claim-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Lane: `ClaimStopped` sends `claimStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `lane-post-waiting-revise-no-ticket-to-mark` | `waitingOnHuman` | one Lane: the check sends `PostWaiting`'s malformed answer back once, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `gate-fix-findings-not-fixable-no-ticket-to-mark` | `waitingOnHuman` | one Gate: `FixFindings` sends `notFixable`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `gate-after-fix-pass-due-no-ticket-to-mark` | `waitingOnHuman` | one Gate: `AfterFix` sends `passDue`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `gate-name-risk-stopped-name-risk-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Gate: `NameRiskStopped` sends `nameRiskStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `gate-review-stopped-review-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Gate: `ReviewStopped` sends `reviewStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `gate-fix-findings-stopped-fix-findings-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Gate: `FixFindingsStopped` sends `fixFindingsStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-lower-settled-held-by-lower-no-ticket-to-mark` | `waitingOnHuman` | one Release: `LowerSettled` sends `heldByLower`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-new-packages-first-publish-needed-no-ticket-to-mark` | `waitingOnHuman` | one Release: `NewPackages` sends `firstPublishNeeded`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-merge-version-version-held-no-ticket-to-mark` | `waitingOnHuman` | one Release: `MergeVersion` sends `versionHeld`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-await-publish-publisher-missing-no-ticket-to-mark` | `waitingOnHuman` | one Release: `AwaitPublish` sends `publisherMissing`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-await-publish-job-failed-no-ticket-to-mark` | `waitingOnHuman` | one Release: `AwaitPublish` sends `jobFailed`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-confirm-npm-not-served-no-ticket-to-mark` | `waitingOnHuman` | one Release: `ConfirmNpm` sends `notServed`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-version-pr-stopped-version-pr-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Release: `VersionPrStopped` sends `versionPrStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-draft-first-publish-stopped-draft-first-publish-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Release: `DraftFirstPublishStopped` sends `draftFirstPublishStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-merge-version-stopped-merge-version-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Release: `MergeVersionStopped` sends `mergeVersionStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-await-publish-stopped-await-publish-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Release: `AwaitPublishStopped` sends `awaitPublishStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-draft-trust-stopped-draft-trust-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Release: `DraftTrustStopped` sends `draftTrustStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-confirm-npm-stopped-confirm-npm-stopped-no-ticket-to-mark` | `waitingOnHuman` | one Release: `ConfirmNpmStopped` sends `confirmNpmStopped`, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-draft-first-publish-revise-no-ticket-to-mark` | `waitingOnHuman` | one Release: the check sends `DraftFirstPublish`'s malformed answer back once, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-draft-trust-revise-no-ticket-to-mark` | `waitingOnHuman` | one Release: the check sends `DraftTrust`'s malformed answer back once, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `release-post-comment-revise-no-ticket-to-mark` | `waitingOnHuman` | one Release: the check sends `PostComment`'s malformed answer back once, on the route of `resolved`; there `WaitingLeft` sends `noTicketToMark` |
| `collect-revised-fix-none-waiting` | `resolved` | the check sends a malformed answer back once: `Collect`, `Prepare`, `BriefLanes`, `WriteNote`; a child sends `needsHuman` at `Fix`; there `WaitingLeft` sends `noneWaiting` |
| `commit-note-revised-fix-none-waiting` | `resolved` | the check sends a malformed answer back once: `CommitNote`; a child sends `needsHuman` at `Fix`; there `WaitingLeft` sends `noneWaiting` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- no writer of waiting before it is read
- path waiting-on-human dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not noTicketToMark)
- path label-ticket-failed dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not itemsWaiting)
- path label-ticket-check-failed dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not itemsWaiting)
- path collect-revised dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not noTicketToMark)
- path commit-note-revised dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not noTicketToMark)
- path label-ticket-revised dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not itemsWaiting)
- path label-ticket-wayfinder-commented dropped: not realizable by the generated data (WaitingLeft sends noneWaiting, not itemsWaiting)
- path lane-merge-merge-held-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Merge:mergeHeld)
- path lane-rest-left-branch-free-twice dropped: not realizable by the generated data (Lanes: Lane never sends RestLeft:branchFree)
- path lane-rest-left-branch-free-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends RestLeft:branchFree)
- path lane-ask-branch-branch-named-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-branch-named-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchNamed)
- path lane-fix-stopped-fix-stopped-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends FixStopped:fixStopped)
- path lane-merge-stopped-merge-stopped-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends MergeStopped:mergeStopped)
- path lane-rest-left-none-left dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path lane-rest-left-none-left-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends RestLeft:noneLeft)
- path lane-rest-left-branch-free dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path lane-rest-left-branch-free-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends RestLeft:branchFree)
- path lane-ask-branch-branch-named dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path lane-ask-branch-branch-named-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchNamed)
- path lane-claim-stopped-claim-stopped-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends ClaimStopped:claimStopped)
- path lane-fix-stopped-fix-stopped dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path lane-fix-stopped-fix-stopped-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends FixStopped:fixStopped)
- path gate-judge-passes-spent dropped: not realizable by the generated data (Lanes: Lane never sends Judge:passesSpent (> Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:passesSpent))
- path gate-judge-passes-spent-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:passesSpent (> Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:passesSpent))
- path gate-judge-evidence-spent dropped: not realizable by the generated data (Lanes: Lane never sends Judge:evidenceSpent (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:evidenceSpent))
- path gate-judge-evidence-spent-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:evidenceSpent (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:evidenceSpent))
- path gate-judge-reverify-asked-twice dropped: not realizable by the generated data (Lanes: Lane never sends Judge:reverifyAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:reverifyAsked))
- path gate-judge-reverify-asked-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:reverifyAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:reverifyAsked))
- path gate-judge-reverify-asked-twice-left dropped: not realizable by the generated data (Lanes: Lane never sends Judge:reverifyAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:reverifyAsked))
- path gate-judge-reverify-asked-twice-left-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:reverifyAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:reverifyAsked))
- path gate-judge-evidence-asked-twice dropped: not realizable by the generated data (Lanes: Lane never sends Judge:evidenceAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:evidenceAsked))
- path gate-judge-evidence-asked-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:evidenceAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:evidenceAsked))
- path gate-judge-evidence-asked-twice-left dropped: not realizable by the generated data (Lanes: Lane never sends Judge:evidenceAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:evidenceAsked))
- path gate-judge-evidence-asked-twice-left-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:evidenceAsked (Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:evidenceAsked))
- path gate-after-fix-pass-due-twice dropped: not realizable by the generated data (Lanes: Lane never sends AfterFix:passDue ( > Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends AfterFix:passDue))
- path gate-after-fix-pass-due-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AfterFix:passDue ( > Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends AfterFix:passDue))
- path gate-judge-merge-decided dropped: not realizable by the generated data (Lanes: Lane never sends Judge:mergeDecided ( Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:mergeDecided))
- path gate-judge-merge-decided-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Judge:mergeDecided ( Claim:claimed > Fix:handedBack > GatePr:gatePassed > TakeVerdict:verdictTaken > Merge:mergeHeld > PostWaiting:waitingPosted > RestLeft:branchBlocked > AskBranch:branchNamed > NextIssue:issueTaken > Claim:claimed > Fix:revise > Fix:revise > Fix:handedBack > GatePr Gate never sends Judge:mergeDecided))
- path release-draft-first-publish-first-publish-drafted dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path release-draft-trust-trust-drafted dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path release-post-comment-commented dropped: not realizable by the generated data (WaitingLeft sends noTicketToMark, not noneWaiting)
- path gate-judge-passes-spent dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:passesSpent (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-judge-evidence-spent dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:evidenceSpent (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-judge-reverify-asked-twice dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:reverifyAsked (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-judge-reverify-asked-twice-left dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:reverifyAsked (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-judge-evidence-asked-twice dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:evidenceAsked (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-judge-evidence-asked-twice-left dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:evidenceAsked (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-after-fix-pass-due-twice dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends AfterFix:passDue (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))
- path gate-judge-merge-decided dropped: not realizable by the generated data (ReleaseAll: LayeredRelease never sends Judge:mergeDecided (OrderLayers:layersOrdered > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer:layerTaken > ReleaseLayer:layerReleased > NextLayer ends layersReleased))

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `noBranch` | What happens to the rest of a lane when the human gives no other branch name? | The rest of the lane is not started. List those issues as waiting on human, with the step needed (give another branch name, or land or close the open pull request). The other lanes carry on. The text says: "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request", and each issue ends merged and closed or waiting on human. | fact | Lane/AskBranch.noBranch and Lane/StopLane, which lists each issue not started with the step needed; Followup/Lanes joins the other lanes. |
| `lowerLayerWaits` | When a repository's release waits on the human, are the layers above it still released? | No: hold the release of any higher layer that depends on the unreleased change, and list it as waiting, naming the lower release it waits for. This follows from the purpose of "so lower layers merge and release first". A higher repository that does not depend on the pending release is released as usual, since holding it gains nothing. | assume | repos.dependsOn (Followup/Prepare); Release/CheckLower and Release/LowerSettled hold a dependent release and name the lower one; LayeredRelease/ReleaseLayer goes on to the next layer either way. |
| `stoppedLaneRelease` | Is a repository released when its lane left issues waiting or not started? | Yes: release what was merged, through the same gate, and list the unfinished issues as waiting. Each issue is merged on its own, so finished fixes should not sit unshipped behind a blocked one. The text's own holds still apply, such as a brand-new package awaiting its first publish. | assume | Followup/Lanes.laneCutShort goes to ReleaseAll; Release/GateVersion and Release/NewPackages; Lane/StopLane lists the unfinished issues. |
| `evidenceBound` | How often may the reviewer be asked to reproduce a fix through the shipped dependencies before the pull request waits on the human? | Twice. If the reviewer still cannot reproduce the fix through the shipped dependencies, the fix is unproven: leave the pull request open as Waiting on human and say what could not be reproduced. The text sets no limit for this request (its "at most three passes" is about re-verifying critical fixes), but the run has to end. | assume | The Gate loop evidenceRounds, bound 2; evidenceSpent names what was not reproduced and goes to Gate/BlockGate. |
| `noRootTicket` | Where do the checkpoint and the handoff note go when the human gave a list of issues and no root ticket? | Do not file a new ticket. Put the table and the numbered Waiting on human list in the report to the human, and keep each waiting issue's own "Waiting on human:" comment on that issue. The text writes a handoff note "only when the issues can't hold what is left"; if that happens, commit the note as the text says and link it from the affected issues. | assume | Followup/RootTicket.noTicket goes to WriteNote; CommitNote links the note on the affected issues; WaitingLeft.noTicketToMark; Report holds the table and the numbered list; Lane/PostWaiting comments on each issue. |
| `publishOther` | Who takes over when the publish job fails for another reason than a 404, or npm does not serve a version after a green job? | The human: the release waits, with a "Waiting on human" comment giving the failure and the exact next steps. First apply the ordinary remedies: re-run only the failed jobs once if it is a flake (and file the flake), and allow a few minutes for npm to serve a new version before calling it missing. A release-path failure should not be patched unattended. | assume | Release/AwaitPublish (one re-run, the flake filed, nextSteps), Release/ConfirmNpm (looks again for some minutes), both to Release/PostComment. |

## Outside systems and their fakes

- github: The projects' issues, pull requests, checks and repositories on GitHub, reached with gh and git. Fake: a git repository in `fixtures/core`, `fixtures/ui`, made by `fixtures/setup.sh`.
- npm: The npm registry, asked with npm view. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- process docs: The folder with the process documents, the project table and the two briefs. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `hub`.

## Departures (what the model cannot express)

- The path stopped at Followup/Collect, the first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. This path was not reported in the round before, and since then only notes were added to the model's departures: no step, route, check or example changed. Four other paths stopped at the same early point in that round, so the stop moves from path to path while the model stays the same. That points to the path runs being cut off now and then (load or a time limit); this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped before Followup entered its first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. This path was not reported in the round before, and since then only notes were added to the model's departures: no step, route, check or example changed. Four other paths stopped at the same early point in that round, so the stop moves from path to path while the model stays the same. That points to the path runs being cut off now and then (load or a time limit); this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped before Followup entered its first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. This path was not reported in the round before, and since then only notes were added to the model's departures: no step, route, check or example changed. Four other paths stopped at the same early point in that round, so the stop moves from path to path while the model stays the same. That points to the path runs being cut off now and then (load or a time limit); this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped before Followup entered its first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. This path was not reported in the round before, and since then only notes were added to the model's departures: no step, route, check or example changed. Four other paths stopped at the same early point in that round, so the stop moves from path to path while the model stays the same. That points to the path runs being cut off now and then (load or a time limit); this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped before Followup entered its first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. The steps up to there (Collect, Prepare) are the same on every path and read nothing of what this path varies, which comes in a later child. In the round before, this path went through them and on past RootTicket, and they have not changed since. That points to the path's run being cut off, not to a route; this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped before Followup entered its first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. The steps up to there (Collect, Prepare) are the same on every path and read nothing of what this path varies, which comes in a later child. In the round before, this path went through them and on past RootTicket, and they have not changed since. That points to the path's run being cut off, not to a route; this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped at Followup/Prepare, with nothing to wait on; the model is left as it is.: No cause was found in the model. The steps up to there (Collect, Prepare) are the same on every path and read nothing of what this path varies, which comes in a later child. In the round before, this path went through them and on past RootTicket, and they have not changed since. That points to the path's run being cut off, not to a route; this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The path stopped before Followup entered its first step, with nothing to wait on; the model is left as it is.: No cause was found in the model. The steps up to there (Collect, Prepare) are the same on every path and read nothing of what this path varies, which comes in a later child. In the round before, this path went through them and on past RootTicket, and they have not changed since. That points to the path's run being cut off, not to a route; this is inferred, not reproduced, since the model writer cannot run paths. If the path stops there again when run alone, the finding stands.
- The release spawn does not check again that two repositories read alike.: Its list is the lanes, handed on unchanged, and Followup/Collect refuses lanes unless each repository's slug occurs once. Two items that read alike cannot reach it.
- A repository is attached by cloning it with push access through gh and git, not with add_repo, and is not registered with the session.: add_repo belongs to the source's own runtime and no step here can call it. The preparation proves the push access instead, and refuses a checkout without it. (source: "attach it with `add_repo` and `access: "push"`, clone it, and register it")
- Lanes of more than about seven issues are not split into batches.: The lane process works each issue in an agent call of its own, so no agent's context ever holds a lane's issues, which is what the split is for; the release follows the last issue in any case. (source: "Split a lane of more than about seven issues into sequential batches")
- Lower layers release first; their merges are not held before those of the layers above.: The source also starts all lanes at once, and a lane waiting for the lower ones would not run at the same time. The order is kept where versions are published. (source: "so lower layers merge and release first")
- The version pull request is handed back once every lane has ended, not as each lane ends.: Releases go layer by layer after the parallel lanes, which needs the lanes joined first. (source: "A lane's last step hands back its repository's version pull request")

## Assumptions and ambiguities

- An issue another session claims after the lanes were made is set aside in its lane.: The source sets aside an issue with a live claim when collecting; the same holds when claiming. (source: "it has no live claim")
- What a release waits for is commented on the version pull request.: The source says to comment and names no place; the pull request left open is the thing that waits. (source: "Comment `Waiting on human: first publish of <package>`")
- An issue that waits without an open pull request does not block the branch, so the lane goes on.: The source blocks the branch only by a pull request left open. (source: "A pull request left open blocks the branch.")
- The process documents, the project table and the two briefs are found under one folder, hub.: The source names them by relative paths and does not say where they are. (source: "Read those four before step 1.")

## Out of scope

- That lanes have no Agent tool to launch a reviewer, and that subagents return findings in their final message.: It describes the source's own runtime; here the engine starts the reviewer and hands on its report. (source: "because lanes have no Agent tool to launch a reviewer")
- The 10-minute limit of pollers in the foreground.: A fact of the source's own runtime; the briefs carry the rule it explains. (source: "Pollers in the foreground hit the 10-minute limit.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `nothingToWork` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/BriefLanes` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/WriteNote` | session | normal | medium | `noteNotNeeded`, `noteDrafted` |
| `Followup/CommitNote` | session | small | low | `noteCommitted`, `noteHeld` |
| `Followup/LabelTicket` | session | small | low | `ticketLabelled`, `wayfinderCommented` |
| `Lane/Claim` | session | small | low | `claimed`, `claimedElsewhere` |
| `Lane/Fix` | lane | big | high | `handedBack`, `needsHuman` |
| `Lane/Merge` | lane | small | low | `merged`, `mergeHeld` |
| `Lane/PostWaiting` | lane | small | low | `waitingPosted` |
| `Gate/NameRisk` | session | normal | medium | `riskNamed` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `mergeDecided`, `fixThenMerge`, `reverifyAsked`, `evidenceAsked`, `humanNeeded` |
| `Gate/FixFindings` | lane | big | high | `fixed`, `notFixable` |
| `Release/VersionPr` | lane | normal | medium | `versionHandedBack`, `noVersionPr` |
| `Release/DraftFirstPublish` | session | small | low | `firstPublishDrafted` |
| `Release/MergeVersion` | session | small | low | `versionMerged`, `versionHeld` |
| `Release/AwaitPublish` | session | small | low | `jobGreen`, `publisherMissing`, `jobFailed` |
| `Release/DraftTrust` | session | small | low | `trustDrafted` |
| `Release/ConfirmNpm` | session | small | low | `served`, `notServed` |
| `Release/PostComment` | session | small | low | `commented` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 6666 lines of JSON; 5 process(es), 79 leaves (22 agent), 89 states with composites;
- library: 144 generated files, 53865 lines; 68 generated paths.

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
  participant LayeredRelease as LayeredRelease
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect (hub, request)
  Followup_agent-->>Followup: Collect_rounds, lanes, named, rootTicket, setAside
  Followup->>Followup_agent: Prepare (hub, lanes)
  Followup_agent-->>Followup: Prepare_rounds, repos
  Followup->>Followup_agent: BriefLanes (lane-brief.md, hub, lanes, repos)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, laneNotes
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (repo, issues, checkout, notes, laneBrief, branch, hub)
      Lane->>Lane_agent: Claim (branch, hub, issueNumber, issueRef, repo, rows)
      Lane_agent-->>Lane: Claim_rounds, claimNote, claimUrl, rows
      Lane->>Shared: CloseLane writes lanes/*.md
      Lane->>Shared: CloseLane writes waiting/*-lane.md
      Lane->>Shared: CloseLane writes lane-fixed/*.md
      Lane->>Shared: CloseLane writes lane-filed/*.md
      Note over Lane: IssueWork
      Lane->>Lane_agent: Fix (lane.md, acceptedPr, branchNow, checkout, filedAll, hub, issueNumber, repo)
      Lane_agent-->>Lane: Fix_rounds, acceptedPr, ciState, filedAll, filedNow, headSha, pr, ticket, waitingNow
      loop each item of [vars.pr]
        Lane->>+Gate: GatePr spawns Gate (repo, checkout, pr, headSha, ticket, notes, hub)
          Gate->>Gate_agent: NameRisk (request.md, headSha, hub, notes, pr, repo, ticket)
          Gate_agent-->>Gate: request.md, NameRisk_rounds, filedAll, fixedAll, headNow, records, spentNote
          Note over Gate: Passes
          Gate->>Gate_agent: Review (request.md, review.md, verdict.md, evidenceAsk, headNow, hub, pr, records, repo, reviewedSha, sentReview)
          Gate_agent-->>Gate: review.md, Review_rounds, headNow, prHead, reviewedSha, sentReview
          Gate->>Gate_agent: Judge (request.md, review.md, verdict.md, evidenceRounds, filedAll, headNow, hub, passes, pr, records, repo, reviewedSha)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, criticalOpen, decision, evidenceAsk, evidenceRounds, filedAll, filedNow, openCriticals, passes, recordRow, records, spentNote, waitingNow
          Gate->>Gate_agent: FixFindings (verdict.md, checkout, decision, filedAll, fixedAll, headNow, hub, pr, repo, reviewedSha)
          Gate_agent-->>Gate: FixFindings_rounds, ciState, filedAll, filedNow, fixedAll, fixedNow, fixedSha, headNow, waitingNow
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —reverifyAsked→ FixFindings
          Note over Gate: again: Judge —evidenceAsked→ Review
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: FixFindings —failed→ FixFindingsStopped
          Note over Gate: again: AfterFix —passDue→ Review
          Gate->>Shared: PassGate writes gates/*-*.md
          Gate->>Shared: PassGate writes gates/*-*-head.md
          Gate->>Shared: PassGate writes fixed/*-*.md
          Gate->>Shared: PassGate writes filed/*-*.md
          Gate->>Shared: BlockGate writes gates/*-*.md
          Gate->>Shared: BlockGate writes gates/*-*-waiting.md
          Gate->>Shared: BlockGate writes fixed/*-*.md
          Gate->>Shared: BlockGate writes filed/*-*.md
          Note over Gate: again: NameRisk —failed→ NameRiskStopped
          Note over Gate: again: Passes —evidenceSpent→ BlockGate
          Note over Gate: again: Passes —humanNeeded→ BlockGate
          Note over Gate: again: Passes —notFixable→ BlockGate
          Note over Gate: again: Passes —mergeDue→ PassGate
          Note over Gate: again: Passes —reviewStopped→ BlockGate
          Note over Gate: again: Passes —judgeStopped→ BlockGate
          Note over Gate: again: Passes —fixFindingsStopped→ BlockGate
          Note over Gate: again: NameRiskStopped —nameRiskStopped→ BlockGate
        Gate-->>-Lane: passed | blocked (GatePr joins)
      end
      Shared-->>Lane: TakeVerdict reads filed/*-*.md
      Shared-->>Lane: TakeVerdict reads fixed/*-*.md
      Shared-->>Lane: TakeVerdict reads gates/*-*-head.md
      Shared-->>Lane: TakeVerdict reads gates/*-*.md
      Shared-->>Lane: TakeBlock reads filed/*-*.md
      Shared-->>Lane: TakeBlock reads fixed/*-*.md
      Shared-->>Lane: TakeBlock reads gates/*-*-waiting.md
      Shared-->>Lane: TakeBlock reads gates/*-*.md
      Lane->>Lane_agent: Merge (record.md, headSha, issueNumber, issueRef, pr, repo, rows)
      Lane_agent-->>Lane: Merge_rounds, issueState, mergeCommit, recordUrl, rows, waitingNow
      Note over Lane: again: Fix —failed→ FixStopped
      Note over Lane: again: GatePr —childFailed→ TakeBlock
      Note over Lane: again: Merge —failed→ MergeStopped
      Lane->>Lane_agent: PostWaiting (blocked-record.md, issueNumber, pr, recordDue, repo, waitingNow)
      Lane_agent-->>Lane: PostWaiting_rounds, waitingUrl
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Lane->>Shared: StopLane writes lanes/*.md
      Lane->>Shared: StopLane writes waiting/*-lane.md
      Lane->>Shared: StopLane writes lane-fixed/*.md
      Lane->>Shared: StopLane writes lane-filed/*.md
      Note over Lane: again: Claim —claimedElsewhere→ NextIssue
      Note over Lane: again: Claim —failed→ ClaimStopped
      Note over Lane: again: IssueWork —merged→ NextIssue
      Note over Lane: again: IssueWork —mergeHeld→ PostWaiting
      Note over Lane: again: IssueWork —blockTaken→ PostWaiting
      Note over Lane: again: IssueWork —fixStopped→ PostWaiting
      Note over Lane: again: IssueWork —mergeStopped→ PostWaiting
      Note over Lane: again: ClaimStopped —claimStopped→ PostWaiting
      Note over Lane: again: PostWaiting —checkFailed→ RestLeft
      Note over Lane: again: PostWaiting —failed→ RestLeft
      Note over Lane: again: RestLeft —noneLeft→ CloseLane
      Note over Lane: again: RestLeft —branchFree→ NextIssue
      Note over Lane: again: AskBranch —branchNamed→ NextIssue
    Lane-->>-Followup: laneDone | laneStopped (Lanes joins)
  end
  loop each item of ["all"]
    Followup->>+LayeredRelease: ReleaseAll spawns LayeredRelease (lanes, repos, hub)
      loop each item of vars.layerLanes
        LayeredRelease->>+Release: ReleaseLayer spawns Release (repo, checkout, mechanics, dependsOn, hub)
          Note over Release: Lower
          Shared-->>Release: CheckLower reads releases/*.md
          Release->>Shared: WriteWaiting writes release-fixed/*.md
          Release->>Shared: WriteWaiting writes release-filed/*.md
          Release->>Shared: WriteWaiting writes releases/*.md
          Release->>Shared: WriteWaiting writes waiting/*-release.md
          Release->>Release_agent: VersionPr (checkout, mechanics, repo)
          Release_agent-->>Release: VersionPr_rounds, ciState, filedAll, filedNow, fixedAll, headSha, newPackages, packages, pr, releaseNote
          loop each item of [vars.pr]
            Release->>+Gate: GateVersion spawns Gate (repo, checkout, pr, headSha, ticket, notes, hub)
              Gate->>Gate_agent: NameRisk (request.md, headSha, hub, notes, pr, repo, ticket)
              Gate_agent-->>Gate: request.md, NameRisk_rounds, filedAll, fixedAll, headNow, records, spentNote
              Note over Gate: Passes
              Gate->>Gate_agent: Review (request.md, review.md, verdict.md, evidenceAsk, headNow, hub, pr, records, repo, reviewedSha, sentReview)
              Gate_agent-->>Gate: review.md, Review_rounds, headNow, prHead, reviewedSha, sentReview
              Gate->>Gate_agent: Judge (request.md, review.md, verdict.md, evidenceRounds, filedAll, headNow, hub, passes, pr, records, repo, reviewedSha)
              Gate_agent-->>Gate: verdict.md, Judge_rounds, criticalOpen, decision, evidenceAsk, evidenceRounds, filedAll, filedNow, openCriticals, passes, recordRow, records, spentNote, waitingNow
              Gate->>Gate_agent: FixFindings (verdict.md, checkout, decision, filedAll, fixedAll, headNow, hub, pr, repo, reviewedSha)
              Gate_agent-->>Gate: FixFindings_rounds, ciState, filedAll, filedNow, fixedAll, fixedNow, fixedSha, headNow, waitingNow
              Note over Gate: again: Review —failed→ ReviewStopped
              Note over Gate: again: Judge —reverifyAsked→ FixFindings
              Note over Gate: again: Judge —evidenceAsked→ Review
              Note over Gate: again: Judge —failed→ JudgeStopped
              Note over Gate: again: FixFindings —failed→ FixFindingsStopped
              Note over Gate: again: AfterFix —passDue→ Review
              Gate->>Shared: PassGate writes gates/*-*.md
              Gate->>Shared: PassGate writes gates/*-*-head.md
              Gate->>Shared: PassGate writes fixed/*-*.md
              Gate->>Shared: PassGate writes filed/*-*.md
              Gate->>Shared: BlockGate writes gates/*-*.md
              Gate->>Shared: BlockGate writes gates/*-*-waiting.md
              Gate->>Shared: BlockGate writes fixed/*-*.md
              Gate->>Shared: BlockGate writes filed/*-*.md
              Note over Gate: again: NameRisk —failed→ NameRiskStopped
              Note over Gate: again: Passes —evidenceSpent→ BlockGate
              Note over Gate: again: Passes —humanNeeded→ BlockGate
              Note over Gate: again: Passes —notFixable→ BlockGate
              Note over Gate: again: Passes —mergeDue→ PassGate
              Note over Gate: again: Passes —reviewStopped→ BlockGate
              Note over Gate: again: Passes —judgeStopped→ BlockGate
              Note over Gate: again: Passes —fixFindingsStopped→ BlockGate
              Note over Gate: again: NameRiskStopped —nameRiskStopped→ BlockGate
            Gate-->>-Release: passed | blocked (GateVersion joins)
          end
          Release->>Shared: WriteNothing writes releases/*.md
          Release->>Shared: WriteNothing writes waiting/*-release.md
          Shared-->>Release: TakeRecord reads filed/*-*.md
          Shared-->>Release: TakeRecord reads fixed/*-*.md
          Shared-->>Release: TakeRecord reads gates/*-*-head.md
          Shared-->>Release: TakeRecord reads gates/*-*.md
          Shared-->>Release: TakeReason reads filed/*-*.md
          Shared-->>Release: TakeReason reads fixed/*-*.md
          Shared-->>Release: TakeReason reads gates/*-*-waiting.md
          Shared-->>Release: TakeReason reads gates/*-*.md
          Release->>Release_agent: PostComment (blocked-record.md, pr, repo, waitingText)
          Release_agent-->>Release: PostComment_rounds, commentUrl
          Release->>Release_agent: DraftFirstPublish (checkout, mechanics, newPackages)
          Release_agent-->>Release: DraftFirstPublish_rounds, waitingText
          Note over Release: Publish
          Release->>Release_agent: MergeVersion (record.md, headSha, pr, repo)
          Release_agent-->>Release: MergeVersion_rounds, mergeCommit, mergeHeldNote, recordUrl, waitingText
          Release->>Release_agent: AwaitPublish (filedAll, mergeCommit, packages, repo)
          Release_agent-->>Release: AwaitPublish_rounds, filedAll, filedNow, jobNote, jobState, nextSteps, waitingText
          Release->>Release_agent: ConfirmNpm (packages)
          Release_agent-->>Release: ConfirmNpm_rounds, served, waitingText
          Note over Release: again: MergeVersion —failed→ MergeVersionStopped
          Note over Release: again: AwaitPublish —failed→ AwaitPublishStopped
          Note over Release: again: ConfirmNpm —failed→ ConfirmNpmStopped
          Release->>Release_agent: DraftTrust (jobNote, mechanics, packages, repo)
          Release_agent-->>Release: DraftTrust_rounds, waitingText
          Release->>Shared: WriteReleased writes release-fixed/*.md
          Release->>Shared: WriteReleased writes release-filed/*.md
          Release->>Shared: WriteReleased writes releases/*.md
          Release->>Shared: WriteReleased writes waiting/*-release.md
          Note over Release: again: VersionPr —failed→ VersionPrStopped
          Note over Release: again: GateVersion —childFailed→ TakeReason
          Note over Release: again: VersionPrStopped —versionPrStopped→ WriteWaiting
          Note over Release: again: PostComment —commented→ WriteWaiting
          Note over Release: again: PostComment —checkFailed→ WriteWaiting
          Note over Release: again: PostComment —failed→ WriteWaiting
          Note over Release: again: DraftFirstPublish —firstPublishDrafted→ PostComment
          Note over Release: again: DraftFirstPublish —failed→ DraftFirstPublishStopped
          Note over Release: again: Publish —versionHeld→ PostComment
          Note over Release: again: Publish —jobFailed→ PostComment
          Note over Release: again: Publish —notServed→ PostComment
          Note over Release: again: Publish —mergeVersionStopped→ PostComment
          Note over Release: again: Publish —awaitPublishStopped→ PostComment
          Note over Release: again: Publish —confirmNpmStopped→ PostComment
          Note over Release: again: DraftFirstPublishStopped —draftFirstPublishStopped→ PostComment
          Note over Release: again: DraftTrust —trustDrafted→ PostComment
          Note over Release: again: DraftTrust —failed→ DraftTrustStopped
          Note over Release: again: DraftTrustStopped —draftTrustStopped→ PostComment
        Release-->>-LayeredRelease: released | releaseWaiting | nothingToRelease (ReleaseLayer joins)
      end
      Note over LayeredRelease: again: ReleaseLayer —layerReleased→ NextLayer
      Note over LayeredRelease: again: ReleaseLayer —layerHeld→ NextLayer
      Note over LayeredRelease: again: ReleaseLayer —childFailed→ NextLayer
    LayeredRelease-->>-Followup: layersReleased (ReleaseAll joins)
  end
  Shared-->>Followup: Gather reads lane-filed/*.md
  Shared-->>Followup: Gather reads lane-fixed/*.md
  Shared-->>Followup: Gather reads lanes/*.md
  Shared-->>Followup: Gather reads release-filed/*.md
  Shared-->>Followup: Gather reads release-fixed/*.md
  Shared-->>Followup: Gather reads releases/*.md
  Shared-->>Followup: Gather reads waiting/*-lane.md
  Shared-->>Followup: Gather reads waiting/*-release.md
  Note over Followup: HandOff
  Followup->>Followup_agent: Checkpoint (progress.md, hub, rootTicket)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: WriteNote (note.md, progress.md, hub, rootTicket, sentWriteNote)
  Followup_agent-->>Followup: note.md, WriteNote_rounds, noteReason, sentWriteNote
  Followup->>Followup_agent: CommitNote (note.md, hub, missed, rootTicket)
  Followup_agent-->>Followup: CommitNote_rounds, missed, notCommitted, noteLinkUrl, notePath
  Followup->>Followup_agent: LabelTicket (rootTicket, waiting)
  Followup_agent-->>Followup: LabelTicket_rounds, ticketKind, ticketLabels, waitingUrl
  Note over Followup: again: Checkpoint —checkpointed→ WriteNote
  Note over Followup: again: CheckpointCheckFailed —checkpointCheckFailed→ WriteNote
  Note over Followup: again: CheckpointFailed —checkpointFailed→ WriteNote
  Note over Followup: again: CommitNote —noteCommitted→ WaitingLeft
  Note over Followup: again: CommitNote —noteHeld→ WaitingLeft
  Note over Followup: again: WriteNoteCheckFailed —writeNoteCheckFailed→ WaitingLeft
  Note over Followup: again: WriteNoteFailed —writeNoteFailed→ WaitingLeft
  Note over Followup: again: CommitNoteCheckFailed —commitNoteCheckFailed→ WaitingLeft
  Note over Followup: again: CommitNoteFailed —commitNoteFailed→ WaitingLeft
  Note over Followup: again: Collect —failed→ CollectStopped
  Note over Followup: again: Prepare —failed→ PrepareStopped
  Note over Followup: again: BriefLanes —failed→ BriefLanesStopped
  Note over Followup: again: PrepareStopped —prepareStopped→ ReportStop
  Note over Followup: again: Lanes —laneCutShort→ ReleaseAll
  Note over Followup: again: Lanes —childFailed→ ReleaseAll
  Note over Followup: again: BriefLanesStopped —briefLanesStopped→ ReportStop
  Note over Followup: again: ReleaseAll —childFailed→ Gather
  Note over Followup: again: HandOff —noneWaiting→ Report
  Note over Followup: again: HandOff —ticketLabelled→ Report
  Note over Followup: again: HandOff —wayfinderCommented→ Report
  Note over Followup: again: HandOff —labelTicketFailed→ Report
  Note over Followup: again: HandOff —labelTicketCheckFailed→ Report
```

