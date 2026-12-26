# MAPPING: Follow-up

Four processes: `FollowUp` (the run), `Lane` (one repository's issues, in parallel), `Gate` (one pull request, shared by issues and version pull requests), `Release` (one repository, in sequence by layer). (q*n*) is the owner's answer, (G*n*) a gap's reading.

The states before the lanes and the release loop sit at the root: grouped, they shared one cell and none (`validate --strict`, D5). `Lanes`, `HandOff`, `ResolveIssue`, `Prove`, `Publish` are phases that share cells.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | `FollowUp/CollectIssues` | agent work: the prompt's first paragraph |
| "Start from what the human names: a root ticket … or a list" | start parameter `request` | input |
| "it is open; it has no live claim; it is not a duplicate"; "set aside with a stated reason" | `CollectIssues` | agent work, checked: every issue in one lane, else in `setAside` with a reason |
| "Order the repositories by layer"; "bugs before features", "builds on", "by issue number" | `CollectIssues` | the order of its work: layers checked, the rest in the prompt |
| "the session claims each issue" | `CollectIssues` | agent work; every issue in a lane is claimed (G15) |
| "attach it with `add_repo` and `access: "push"`, clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `FollowUp/PrepareRepositories` | agent work; `inCloud` says whether `add_repo` applies |
| "Write the lane brief from LANE-BRIEF.md"; "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `FollowUp/BriefLanes` | agent work: `lane-brief.md` and `lanes`, both parameters of `Lane` |
| "Done when … none of their issues overlap" | `BriefLanes` | its rule: `lanes` equals the plan |
| "Start one background lane per repository, all at once" | `Lanes/RunLanes`, child `Lane` | per-repository children in parallel |
| "Split a lane of more than about seven issues into sequential batches" | `BriefLanes` (the brief's batch sections), `Lane/NextIssue` (`batch`, from `batchSize`, default 7: G12), `FixIssue` (reads its batch only) | code and agent work. Each issue is an agent call of its own, so no context holds a whole lane |
| "The last batch owns the release" | `ReleaseRepository`, after the lanes | the release follows the last issue |
| "working one repository's issues strictly in sequence"; "starts its next issue" | `Lane/StartLane`, `NextIssue` | decision from data |
| "`docs/process/prevention.md` requires tests first"; "once CI on that head is green" | `Lane/ResolveIssue/FixIssue` | agent work, checked: tests named, CI green, head SHA |
| "restarts that branch from `origin/main` only after its previous pull request has **merged**"; "`--force-with-lease`"; "merges the previous pull request's squashed head instead" | `FixIssue` | its prompt, from `previousMerge` |
| "Run the gate on every handback" | `ResolveIssue/RunGate`, child `Gate` | child. It sits in the lane, not after a join, so that a handback never waits for another lane |
| "Launch **one fresh reviewer**"; "Name the risk the change carries" | `Gate/OpenGate`, `ReviewChange` | agent work, a new call per pass; `risk` is a parameter |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `ReviewChange` | `lastReviewedSha`, `records` |
| "**Judge** every finding yourself, by the rubric" and its three rules | `Gate/JudgeFindings` | agent work; the three rules are in its prompt |
| "re-verify after a critical fix (at most three passes)" | `Gate/FixCritical` | agent work of the lane: every fix of the verdict, kept with its record row in `fixedInGate` |
| "**Send the verdict** to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Gate/PublishVerdict`, `TakeVerdict` | write: `gates/<id>.json`, then `verdict.json` |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue" | `ResolveIssue/LandPullRequest` | agent work, checked |
| "left open with `Waiting on human` on its issue" | `Lane/PostWaiting` | agent work |
| "A pull request left open blocks the branch" | `Lane/CheckBranch` | decision from data |
| "The lane then stops for that repository and hands back" | `Lane/PublishLane` (`blocked`) | write |
| "Ask the human for another branch name before starting the rest of that lane" | `Lanes/GatherLanes`, `AskBranchName`, `CheckNames`, `CheckResume` | join, a person's step, decision |
| no answer when everything else is finished (q3) | `AskBranchName` (`unanswered`), `GiveUpOnNames` | wait: `branchNameWaitMs`, default 60 minutes (G8) |
| the rest is "waiting on human, with the step: give a branch name, or settle the open pull request" (q3) | `Lanes/SetRestAside` | agent work |
| "so lower layers merge and release first" (q1: releases only) | `FollowUp/ReleaseRepository`, `NextRelease`, child `Release` | per-repository children, one after another |
| "A lane's last step hands back its repository's version pull request" | `Release/StartRelease`, `Prove/FindVersionPullRequest` | agent work; a stopped lane's repository too (q6) |
| "Run the gate on it like any other pull request" | `Prove/RunGate`, `Prove/TakeVerdict` | child `Gate` |
| a change needing a lower layer's unreleased version is held (q1) | `Prove/CheckLowerLayers` | decision from data |
| "**A brand-new package:** … Leave the version pull request that would release it open" | `Prove/CheckFirstPublish` | decision from data |
| "**You** merge it" | `Prove/MergeVersion` | agent work |
| "then wait for the `publish` job on the merge commit" | `Publish/StartPublishWait`, `CheckPublish`, `PauseForPublish` | wait: `publishWaitMs`, default 60 minutes (q4), read every `publishCheckEveryMs` (assumed: a minute) |
| "Re-run only the failed jobs, and file the flake", once (q4) | `Publish/RerunPublish` | agent work |
| "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions" | `Publish/StartNpmWait`, `ConfirmVersions`, `PauseForNpm` | wait: `npmWaitMs`, default 5 minutes, every `npmCheckEveryMs`, 30 seconds (G7) |
| "Comment `Waiting on human: first publish of <package>`"; "Comment the `npm trust github …` commands and 're-run the failed publish job'" | `Release/PostReleaseWaiting` | agent work, its texts checked by cause |
| (engine) the release's result for the run | `Release/PublishRelease` | write |
| (engine) what waits, for "if the list is not empty" | `HandOff/SumUp`, `CheckMark` | decisions from data |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `HandOff/CheckpointRootTicket` | agent work; no root ticket: no comment (q5) |
| "Write a handoff note … only when the issues can't hold what is left"; "commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `HandOff/WriteNote` | agent work, its four parts checked |
| "label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `HandOff/MarkRootTicket` | agent work |
| "report the same to the human, leading with what is blocked on them" | `HandOff/ReportToHuman` | agent work: `report.md`, shown to the human, no answer asked |
| (engine) the run's end | `HandOff/CloseRun` | decision from data |

## Required contents

| item | carried by |
| --- | --- |
| the brief's rules | `lane-brief.md` → `Lane`'s parameter `brief` → `FixIssue` |
| "a repository, a pull request, a head SHA and a ticket" | `handback` and `Gate`'s parameters |
| the verdict's parts | `judged` (severity, reason, fix, recordRow), `gateLine`, `decision` in `verdict.json` |
| the note's table, findings fixed, issues filed, numbered list | `laneResults`, `releaseResults` (`findingsFixed`: those of `fixedInGate`, then those fixed on landing; `filed`, `steps`) → `WriteNote`, `ReportToHuman` |
| "every issue filed along the way" | `newIssues`, `landIssues`, `filedNow`, `flakeIssue` → `filed` |

## Done when, otherwise, loops

| row | route |
| --- | --- |
| every issue set aside (G3) | `nothingToFix` → `ReportNothingToDo` (the report, and the root ticket's `Progress:` comment), end `nothingToDo` |
| a repository that cannot be prepared (G4) | its issues in `waitingAccess`; none ready: `noRepositoryReady` → `HandOff`, end `waitingOnHuman` |
| "every lane is running and none of their issues overlap" | `briefed`'s rule; all lanes start on entering `RunLanes` |
| an issue with no green pull request (q7) | `blocked` (`FixIssue`) → `PostWaiting` |
| an issue building on one waiting on a human (q7) | `buildsOnWaiting` → `PostWaiting` |
| the gate's loop, "at most three passes", the first counted (q2) | `fixCritical`, `reproductionNeeded` (G9) back to `ReviewChange`; the third: `passesOut` → waiting on human |
| the expected head (G10) | `TakeVerdict` puts the head the gate reviewed last in `handback`, so a critical fix is merged with no further pass |
| the head moved before the merge (G10) | `headMoved` → `RunGate`, `passesUsed` carried; with three used: `noPassLeft` |
| a branch name already used, or unusable | `reask` (engine) back to `AskBranchName`, unbounded: the human may decline |
| a decline of the branch name | `declined` → `CheckNames` → `SetRestAside` |
| a lane blocked again on its new branch | `lanesNamed`, `resumeLeft` → `RunLanes` → `GatherLanes`; each round ends at least one issue |
| "A 404 for a package that already exists" | `notFound` → `PostReleaseWaiting`, never re-run |
| another failure of the publish job | `firstFailure` → `RerunPublish` once; `failedAgain` → `PostReleaseWaiting` (q4) |
| the publish job late; npm not serving | `expired`; `notServed` → `PostReleaseWaiting`, never `released` (q4) |
| an agent's output failing its check | `revise`, at most three calls, then `checkFailed` |
| an agent failing in a lane, a gate or a release | the issue or the release waits on a human with the preset steps; the other lanes keep their results |
| an agent failing before the lanes, or in a report | `failed`, `checkFailed` ends |
| an agent failing elsewhere in `HandOff`, or in `SetRestAside` | the run goes on; `report.md` names what was not posted |
| a child crashing | `childFailed` end |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "the lane … merges" (step 4) / "**You** merge it" (step 5) | the session merges a version pull request (the more specific), `MergeVersion` (G13) |
| "**You** merge it" / "Leave the version pull request … open" | a brand-new package leaves it open, after the gate: `CheckFirstPublish` comes before `MergeVersion` (G13) |
| "Order the repositories by layer … merge and release first" / "Start one background lane per repository, all at once" | layers order the releases only (q1) |
| "one fresh reviewer" per handback / "Ask the reviewer to reproduce the fix" | a further pass with that request, counted (G9) |
| "A lane … hands back" its version pull request / the lane ended | the lane's role does it in `Release`, after all lanes, so that the layer order holds |

## Moved or left out

| sentence | where, why |
| --- | --- |
| "Ask the human for another branch name" | asked when every running lane has ended, not at the moment one lane stops: the lane hands back (`blocked`) and the session asks. A table cannot see from one child whether the others are finished (q3). A departure, for `RESULT.md` |
| "Re-run only the failed jobs … file the flake"; "Problems outside an issue's scope … become new issues … after a duplicate check" | prompts of `FixIssue`, `LandPullRequest`, `JudgeFindings`, `RerunPublish` (flakes also `FixCritical`, `FindVersionPullRequest`, `MergeVersion`); the session files what a reviewer finds (G17) |
| "give each its own ports (port 0)"; "stop only processes you started yourself" | prompts of `FixIssue`, `LandPullRequest`, `ReviewChange`, `FixCritical`, `MergeVersion` |
| "reviewers work in their own scratch clones, never in a lane's checkout" | prompt of `ReviewChange` |
| "Use a background bash until-loop on the check runs" | prompt of `FixIssue` (CI, at most `ciWaitMs`); for the publish job the engine's timers do it |
| "Pollers in the foreground hit the 10-minute limit" | out of scope: the source's runtime only |
| "lanes have no Agent tool"; "in the background"; "subagents return their findings as text in their final message" | out of scope: how the source's runtime starts agents; the roles stay split |
| "into the scratchpad" | the brief is a file of the run |
| "disable-model-invocation: true"; "This skill repeats none of them" | out of scope: the skill's loader, a remark on the text |
| a human's first publish, trusted publisher, open pull requests | out of run: handed over at `waitingOnHuman` |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| tracker, pull requests, CI (`gh`) | references in `request`; `-R <repository>` | `fixtures/bin/gh` |
| repositories | `gitHost`, `checkoutsDir`, `sessionBranch` | `fixtures/repos` (built by `fixtures/setup.sh`) |
| npm | `npmRegistry` | `fixtures/bin/npm` |
| process documents, `docs/projects.md`, handoff notes | `rootRepo` | `fixtures/root` |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `briefsDir` | `fixtures/briefs` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run) | `AskBranchName` | `named`, `declined` |
| human (out of run, after `waitingOnHuman`) | none | none |
| session | `CollectIssues`, `PrepareRepositories`, `BriefLanes`, `GiveUpOnNames`, `CheckpointRootTicket`, `WriteNote`, `MarkRootTicket`, `ReportToHuman`, `ReportNothingToDo`, `RunGate`, `JudgeFindings`, `StartRelease`, `ReleaseRepository`, `MergeVersion`, `CheckPublish`, `RerunPublish`, `ConfirmVersions`, `PostReleaseWaiting` | `collected`, `nothingToFix`, `prepared`, `noRepositoryReady`, `briefed`, `gaveUp`, `noteNeeded`, `noNote`, `noteWritten`, `marked`, `reported`, `nothingToDo`, `merge` (`JudgeFindings`), `merge` (`TakeVerdict`), `waitingOnHuman` (`TakeVerdict`), `fixCritical`, `reproductionNeeded`, `leftToHuman`, `started` (`StartRelease`), `merged` (`MergeVersion`), `rerun`, `posted` (`PostReleaseWaiting`) |
| lane | `RunLanes`, `SetRestAside`, `StartLane`, `FixIssue`, `TakeVerdict`, `LandPullRequest`, `PostWaiting`, `PublishLane`, `FixCritical`, `FindVersionPullRequest` | `restSetAside`, `started` (`StartLane`), `handedBack`, `blocked` (`FixIssue`), `blocked` (`FixCritical`), `blocked` (`PublishLane`), `merged` (`LandPullRequest`), `posted` (`PostWaiting`), `finished`, `fixed`, `nothingToRelease` (`FindVersionPullRequest`) |
| reviewer | `ReviewChange` | `reviewed` |
| CI | `PauseForPublish` | `headMoved`, `published`, `stillRunning`, `notFound`, `firstFailure`, `failedAgain` |
| npm registry | `PauseForNpm` | `served`, `notServedYet` |
| (decision) | `GatherLanes`, `CheckNames`, `NextRelease`, `SumUp`, `CheckMark`, `CloseRun`, `CheckResume`, `NextIssue`, `CheckBranch`, `OpenGate`, `PublishVerdict`, `CheckLowerLayers`, `CheckFirstPublish`, `StartPublishWait`, `StartNpmWait`, `PublishRelease` | `branchNeeded`, `lanesFinished`, `nameNeeded`, `restLeft`, `lanesNamed`, `resumeLeft`, `releaseLeft`, `releasesFinished`, `summedUp`, `markNeeded`, `noMark`, `done`, `waitingOnHuman` (`CloseRun`), `issueLeft`, `buildsOnWaiting`, `noIssueLeft`, `branchBlocked`, `branchFree`, `passOpened`, `noPassLeft`, `merge` (`PublishVerdict`), `waitingOnHuman` (`PublishVerdict`), `needsUnreleased`, `clear`, `brandNew`, `alreadyPublished`, `publishWaitSet`, `npmWaitSet`, `released`, `nothingToRelease` (`PublishRelease`), `waitingOnHuman` (`PublishRelease`) |
| (join) | `RunLanes`, `RunGate`, `ReleaseRepository` | `lanesEnded`, `judged`, `releaseEnded` |
| (clock) | `AskBranchName`, `PauseForPublish`, `PauseForNpm` | `unanswered`, `checkAgain`, `expired`, `notServed` |
| (check) | every agent state | `revise`, `checkFailed`, `passesOut`, `failed` (engine), `childFailed` (engine), `reask` (engine) |

## Goals

- `FollowUp`: "every issue ended merged and closed, or waiting on a human with the exact steps, or set aside with its reason": `CollectIssues` (set aside), `PrepareRepositories` (no access), `Lanes` (merged, waiting, not started), at `done`, `waitingOnHuman`, `nothingToDo`; "the released versions are served by npm": `ReleaseRepository`, at `done` and `waitingOnHuman`; "report.md tells the human": `ReportToHuman` (`done`, `waitingOnHuman`), `ReportNothingToDo` (`nothingToDo`). Engine ends: `failed`, `checkFailed` (an agent before the lanes, or a report), `childFailed` (a child crashed).
- `Lanes`: each issue's end: `RunLanes` and `Lane`; the branch name: `AskBranchName`; the rest not started: `SetRestAside`.
- `Lane`: "how each issue ended": `ResolveIssue` (merged), `CheckBranch` (waiting); "the issues it did not reach": `PublishLane`.
- `ResolveIssue`: the pull request: `FixIssue`; the verdict: `RunGate`, `TakeVerdict`; the merge with the issue closed: `LandPullRequest`.
- `Gate`: findings: `ReviewChange`; severity, rows, line, decision: `JudgeFindings`; critical fixes: `FixCritical`; the file: `PublishVerdict`.
- `Release`: `Prove` (proven, merged), `Publish` (served by npm), `PostReleaseWaiting` (the comment), `PublishRelease` (the result).
- `HandOff`: "Progress: comment": `CheckpointRootTicket`; the note: `WriteNote`; the mark: `MarkRootTicket`; the report: `ReportToHuman`.
- Actions assigned: "file the flake": lane in `FixIssue`, session in `RerunPublish`; "become new issues": lane in `FixIssue`, `LandPullRequest`, session in `JudgeFindings`; "Comment" on a held release: session in `PostReleaseWaiting`.

## For RESULT.md

Departures and readings:

- The human is asked for a branch name when every running lane has ended, not when one lane stops: a table cannot see from one child whether the others are finished. The 60 minutes (`branchNameWaitMs`) start then, one deadline for all the lanes asked about.
- No root ticket marking or handoff note when every issue is set aside: `ReportNothingToDo` posts the `Progress:` comment and the report, and the run ends.
- `publishCheckEveryMs` (a minute) and `ciWaitMs` (60 minutes) are assumed; the source gives no figure.
- The gate's fix step makes every fix its verdict names, not only the critical ones, so that a lesser fix is not lost when the next pass brings a new verdict.
- An agent that stops in the middle of an issue leaves its branch treated as held, since a pull request may be open on it.
- A brand-new package holds the whole version pull request, existing packages in it too (G13).

Not run by any generated smoke run, proved only by the route and rule layers: the branch-name question with its answers, its decline and its timeout; several lanes at once; a second release and a version held by a lower layer; the first-publish and trusted-publisher comments; the `done` end on a kept path (the check's own request for it asks an impossible route; the run made under that name did reach `done`); `childFailed`, `failed` and `checkFailed` routes; `expired` and `notServed`. No real agent has run.

Stand-in rows of `CollectIssues` keyed on the name of the smoke run, since its only input is the same `request` in all of them: nothing to do, no repository ready (two), every way an issue ends. The other rows are keyed on inputs.

The fakes (`fixtures/bin/gh`, `fixtures/bin/npm`, `fixtures/setup.sh`) were tried by hand once: listing, viewing and merging a version pull request, a merge refused on another head, npm serving the version after the merge.
