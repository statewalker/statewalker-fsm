# MAPPING: Follow-up

Source: the agent skill `followup` ("Resolve a set of follow-up issues across projects, one by one: claim, fix, gate, merge, release, hand off."). `(qN)` marks a reading the owner settled.

Three processes: `Followup` (the run), `Repository` (one per repository: its lane, then its release) and `PullRequest` (the gate, spawned for an issue's pull request and for the version pull request alike).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | `Followup/CollectIssues`, first line of its prompt; the later prompts name the document each step needs | agent work |
| "Start from what the human names: a root ticket … or a list" | the start parameters `rootTicket`, `issues`; `Followup/CollectIssues` | agent work |
| "For each issue, check three things" (open, no live claim, no duplicate) | `Followup/CollectIssues`, `candidates` | agent work, checked |
| "Group the issues by repository. Order the repositories by layer"; "bugs before features", what "another one builds on before", "by issue number" | `Followup/CollectIssues`, `repositories`; the rule checks all three orders | agent work, checked |
| "attach it with `add_repo`", "clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `Followup/PrepareRepositories` (attaching only when `inCloud`) | agent work |
| "Write the lane brief"; "any per-issue notes: the risk to watch, or "first publish needed"" | `Followup/StartLanes` | agent work |
| "Split a lane of more than about seven issues into sequential batches" | `Followup/StartLanes` (`batch`, at most `batchSize`), kept in sequence by `Repository/PickNextIssue` | agent work, checked |
| "Start one background lane per repository, all at once" | `Followup/RunRepositories`, one child `Repository` each | parallel, per item |
| "working one repository's issues strictly in sequence"; "starts its next issue" | `Repository/PickNextIssue` | decision |
| "the session claims each issue" | `Repository/ClaimIssue`, when the issue's turn comes, so no claim sits on unstarted work | agent work |
| "`prevention.md` requires tests first"; "restarts that branch from `origin/main` only after its previous pull request has **merged**"; "`--force-with-lease`"; "merges the previous pull request's squashed head instead" | `Repository/FixIssue` (`failingTestFirst`, `branchStart`, `lastMerged`) | agent work, checked |
| "lower layers merge and release first" (q1): an issue needing an unreleased lower change waits | `Repository/WaitForLowerRelease` | a wait |
| "Ask the human for another branch name before starting the rest of that lane" (q4) | `Repository/AskBranchName` | a person's step |
| "The **gate** … which **you** run for every pull request" | `Repository/RunIssueGate`, `RunVersionGate`, child `PullRequest` | a reused step |
| "once CI on that head is green"; "**Waiting.** … with a long timeout" (q6: 60 minutes) | `PullRequest/WaitForCi` | a wait, by an agent |
| CI red (q6) | `PullRequest/RepairCi` | agent work |
| "Re-run only the failed jobs, and file the flake"; "If the same flake fails on `main` and skips a deploy, raise it on its issue" | `PullRequest/RerunFailedJobs` | agent work, checked |
| "Name the risk the change carries" | `PullRequest/NameRisk` | agent work |
| "Launch **one fresh reviewer**"; "try to break it"; "A re-verification pass reviews only the fix diff … with the earlier records attached" | `PullRequest/ReviewPullRequest`, a new agent session per visit; `lastReviewed`, `records` | agent work |
| "**Judge** every finding yourself, by the rubric"; "**Send the verdict** to the lane" | `PullRequest/JudgeFindings`; the lane's states read `verdict`, `records`, `gateLine` | agent work, checked |
| "Ask the reviewer to reproduce the fix through the shipped dependencies" | `PullRequest/JudgeFindings` `reproduce` back to `ReviewPullRequest`, once per pass | loop |
| "cheap fail-open fixes ride along in the same pull request"; "for each fix, the exact record row" | `PullRequest/FixFindings` | agent work |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue" | `PullRequest/MergePullRequest` | agent work |
| "Run the gate on it like any other pull request": a version pull request gets its record too | `PullRequest/PostRecord`, before the release's own checks; the merge is `Repository/MergeVersion` | agent work, checked |
| "left open with `Waiting on human` on its issue" | `PullRequest/MarkWaiting`; an issue that never reached the gate: `Repository/MarkIssueWaiting`; the rest of a stopped lane: `Repository/MarkRestWaiting` | agent work |
| "A lane's last step hands back its repository's version pull request" | `Repository/PrepareVersion` | agent work |
| "lower layers merge and release first", one release at a time (q1, q4) | `Repository/WaitForReleaseTurn` | a wait |
| "**A brand-new package** … Leave the version pull request … open"; "Comment `Waiting on human: first publish of <package>`" | `Repository/CheckReleaseHolds` `brandNew`, `AskFirstPublish` | decision, agent work |
| dependents of a blocked release wait (q2) | `Repository/CheckReleaseHolds` `dependsOnBlocked`, `HoldRelease` | decision, agent work |
| "**You** merge it" | `Repository/MergeVersion` | agent work |
| "wait for the `publish` job on the merge commit" (q7: 60 minutes) | `Repository/WaitForPublish` | a wait, by an agent |
| a flaked publish job, re-run once (q7) | `Repository/RerunPublishJob` | agent work |
| "Confirm the new versions with `npm view`" (q7: five checks) | `Repository/ConfirmVersions` | agent work, checked |
| "**A 404 for a package that already exists**" | `Repository/WaitForPublish` `notFound`, `AskTrustedPublisher` | agent work |
| "**waiting on human** with the exact steps", for a release that did not get through (q7) | `Repository/MarkReleaseWaiting` | agent work |
| "Checkpoint the root ticket first" | `Followup/CheckpointRoot` | agent work |
| "only when the issues can't hold what is left" | `Followup/DecideNote` | agent decision |
| "The note holds" its four parts | `Followup/WriteNote` | agent work, checked |
| "commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `Followup/PublishNote` | agent work |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `Followup/CheckWaiting`, `MarkRootTicket` | decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `Followup/ReportToHuman`, `report.md` | data composed by a table |
| (engine) the starts, joins, records and results that carry the above | `Followup/GatherResults`; `Repository/OpenLane`, `RecordIssueGate`, `RecordIssueWaiting`, `CheckRelease`, `RecordVersionGate`, `CloseRepository`; `PullRequest/OpenGate`, `RouteByKind`, `HandBack` | data |

## Rules carried by prompts

| source | where |
| --- | --- |
| "Problems outside an issue's scope … become new issues … after a duplicate check. They never ride along" | the shared rules at the end of every prompt; the issues come back in `filedIssues` |
| "give each its own ports (port 0)"; "stop only processes you started yourself"; "return their findings as text" | the shared rules at the end of every prompt |
| "reviewers work in their own scratch clones, never in a lane's checkout" | prompt of `ReviewPullRequest` |
| "never retry inside a test or push an empty commit" | prompts of `RerunFailedJobs`, `RepairCi` |
| "newly grants authority … is class d"; "a test that exercises the code without the production path"; ""below the gate" … upgraded to high when it fails open" | prompt of `JudgeFindings`; its rules check the three from the reviewer's `grantsNewAuthority`, `bypassesProductionPath`, `failsOpen` |
| "The job holds back that package's dependents too"; "No code change is needed" | prompts of `WaitForPublish`, `AskTrustedPublisher` |
| "Keep it to what the next session needs to continue, and link what the pull requests and issues already say" | prompt of `WriteNote` |

## Done when

| source | check |
| --- | --- |
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | the rules of `CollectIssues` |
| "every lane is running and none of their issues overlap" | `RunRepositories` spawns every lane on entry; the overlap is refused in `CollectIssues` |
| "merged with its record posted, or left open with `Waiting on human` on its issue" | `MergePullRequest` `merged` (`recordUrl`, `issueClosed`); `MarkWaiting` `marked`; for a version pull request `PostRecord` `recordPosted` (`recordUrl`), without which the gate is not `passed` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| `Followup` ends | `resolved`, `waitingOnHuman` (`ReportToHuman`, by `waitingList`); `failed` and `checkFailed` only before a lane started |
| `Repository` ends | `released`, `nothingToRelease`, `waitingOnHuman`: how the release ended; the issues are in its result |
| `PullRequest` ends | `merged` (an issue's), `passed` (a version's: record posted, not merged yet), `waitingOnHuman` |
| every issue set aside | `CollectIssues` `nothingToDo` to `GatherResults`: no lane, checkpoint and report, `resolved` |
| no root ticket (q8) | `GatherResults` `noRootTicket` skips the checkpoint; `CheckWaiting` skips the mark; none is created |
| an issue claimed since it was collected | `ClaimIssue` `alreadyClaimed`: set aside with who holds it |
| next issue (loop) | ends when `position` passes the last issue, or `AskBranchName` is declined |
| the branch asked again (loop) | the human ends it by declining; no deadline (q4) |
| the human names no branch | `AskBranchName` `declined`: the rest waits on the human with the blocking pull request, what merged is still released (q5) |
| the lower release ended without releasing | `WaitForLowerRelease` `lowerBlocked` to `MarkIssueWaiting` |
| CI repairs and re-runs (loop, q6) | three in total per pull request (`attempts`), then `attemptsSpent` to `MarkWaiting`; a refused merge counts too (assumed) |
| "re-verify after a critical fix (at most three passes)" (loop, q3) | `reverify` only before pass 3; a critical finding open on pass 3 is `waitingOnHuman` |
| the reproduction still shows nothing | `reproduce` is refused a second time in a pass; the fix is then a critical finding |
| fixes that are not critical | `mergeAfterFix`: CI again, then the merge, without a new review |
| CI red after `mergeAfterFix` | `RepairCi`, then the merge on green CI without another review, as for a fix that is not critical (assumed) |
| nothing merged, or nothing releasable (q5) | `CheckRelease` `nothingMerged`, `PrepareVersion` `nothingReleasable` |
| the version pull request's head moves | `MergeVersion` `headMoved` back to the gate; the third time to `MarkReleaseWaiting` (assumed) |
| an agent fails, or its answer fails its check to the bound | in a gate or lane: a Waiting on human comment on the item; in the hand-off: on to the report, which names the missing part |
| a repository's child breaks off | `childFailed` to `GatherResults`, which lists its issues and release as waiting on human |

## Two sentences, one case

| case | order chosen |
| --- | --- |
| "the lane posts the record, merges" and "**You** merge it" | the specific one: the session merges a version pull request, the lane an issue's |
| "Start … all at once" and "lower layers merge and release first" | lanes run and merge at once; only releases take turns, lower layers first (q1) |
| "Run the gate on it … Then" and "Leave the version pull request … open" | the gate comes first, then the first publish is asked and the pull request stays open |
| "Each one ends merged and closed, or waiting on human" and "or is set aside with a stated reason" | the specific one: a set-aside issue is in the report with its reason, not on the waiting list |

## Required contents

| item | carried by |
| --- | --- |
| "a table of issue → pull request → release" | `issueTable` (`GatherResults`) to `CheckpointRoot`, `WriteNote`, `ReportToHuman` |
| "the gate findings that were fixed before merging" | `fixed` (`FixFindings`) to `fixedList` |
| "every issue filed along the way" | `filedIssues` of the lane, reviewer and session states to `filedList` |
| "the numbered **Waiting on human** list" | `waitingList` (numbered by Markdown: every item starts with `1.`) |
| "a repository, a pull request, a head SHA and a ticket" | the parameters `repository`, `pullRequest`, `headSha`, `issue` of `PullRequest` |

## Left out

| source | why |
| --- | --- |
| front matter, `disable-model-invocation: true` | out of scope: only the source's own skill loader reads it |
| "because lanes have no Agent tool to launch a reviewer" | out of scope: a reason of the source's runtime; the session runs the gate |
| "in the background", "Pollers in the foreground hit the 10-minute limit" | out of scope: runtime mechanics; children, timers and the prompts' until-loops replace them |
| "so one agent's context does not have to hold them all" | the reason for batches; every issue also gets an agent call of its own |
| the first publish, the trusted publisher and the re-run after it | out of scope: the human's steps after the comment |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| code host, tracker, CI | repositories named by the issues | `fixtures/bin/gh`, repositories built by `fixtures/setup.sh` |
| npm registry | none | `fixtures/bin/npm` (`npm view` only) |
| `add_repo` | `inCloud` | `fixtures/bin/add_repo` |
| the process documents, `docs/projects.md` | `projectRoot` | `fixtures/workspace/docs/` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (not beside the source) | `laneBriefTemplate`, `reviewerBrief` | `fixtures/workspace/` |

## Departures

- "Start one background lane … one subagent": a lane is the child `Repository`; each of its steps is a fresh agent call given the brief, the issue and the branch.
- A release turn and a lower release are looked for once a minute: a table cannot watch a file whose name it computes.
- These two waits have no limit of their own. A repository whose child breaks off never writes its final state, but the others do not wait for it: the break sends `childFailed` to `RunRepositories`, which leaves that state, cancels the children still running, and reports their unfinished work as waiting on human.

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `Followup`) | `CollectIssues`, `AskBranchName`, `ReportToHuman` | `named`, `declined` |
| human's later steps | out of run (after `waitingOnHuman`) | none |
| session | `CollectIssues`, `PrepareRepositories`, `StartLanes`, `RunRepositories`, `GatherResults`, `CheckpointRoot`, `DecideNote`, `WriteNote`, `PublishNote`, `CheckWaiting`, `MarkRootTicket`, `ReportToHuman`, `OpenLane`, `ClaimIssue`, `WaitForLowerRelease`, `RunIssueGate`, `RecordIssueGate`, `MarkIssueWaiting`, `RecordIssueWaiting`, `MarkRestWaiting`, `CheckRelease`, `WaitForReleaseTurn`, `RunVersionGate`, `RecordVersionGate`, `CheckReleaseHolds`, `AskFirstPublish`, `HoldRelease`, `MergeVersion`, `WaitForPublish`, `RerunPublishJob`, `ConfirmVersions`, `AskTrustedPublisher`, `MarkReleaseWaiting`, `CloseRepository`, `OpenGate`, `WaitForCi`, `NameRisk`, `JudgeFindings`, `RouteByKind`, `PostRecord`, `MarkWaiting`, `HandBack` | `nothingToDo`, `collected`, `prepared`, `briefed`, `checkpointed`, `noteNeeded`, `issuesHoldIt`, `noteWritten`, `notePublished`, `marked`, `claimed`, `alreadyClaimed`, `commented`, `merged` (`MergeVersion`), `headMoved` (`MergeVersion`), `headKeepsMoving`, `rerun` (`RerunPublishJob`), `served`, `notServed`, `riskNamed`, `recordPosted`, `reproduce`, `merge`, `mergeAfterFix`, `reverify`, `waitingOnHuman` (`JudgeFindings`) |
| lane | `PickNextIssue`, `FixIssue`, `PrepareVersion`, `RepairCi`, `RerunFailedJobs`, `FixFindings`, `MergePullRequest`, `MarkWaiting` | `pullRequestReady`, `needsLowerRelease`, `handedBack`, `nothingReleasable`, `repaired`, `rerun` (`RerunFailedJobs`), `fixed`, `merged` (`MergePullRequest`), `headMoved` (`MergePullRequest`), `attemptsSpent` (`MergePullRequest`) |
| reviewer | `ReviewPullRequest` | `reviewed` |
| CI | `WaitForCi`, `WaitForPublish` | `readyForReview`, `readyToMerge`, `red`, `flaked`, `expired`, `attemptsSpent` (`WaitForCi`), `published`, `notFound`, `publishFailed` |
| (decision) | `CheckWaiting`, `ReportToHuman`, `PickNextIssue`, `WaitForLowerRelease`, `RecordIssueGate`, `RecordIssueWaiting`, `CheckRelease`, `WaitForReleaseTurn`, `RecordVersionGate`, `CheckReleaseHolds`, `CloseRepository`, `RouteByKind`, `HandBack`, `GatherResults`, `OpenLane`, `OpenGate` | `ticketToMark`, `nothingToMark`, `resolved`, `waitingOnHuman` (`ReportToHuman`, `RecordIssueGate`, `RecordVersionGate`, `CloseRepository`, `HandBack`), `picked`, `branchBlocked`, `noneLeft`, `lowerReleased`, `lowerBlocked`, `merged` (`RecordIssueGate`, `HandBack`), `recorded`, `versionPending`, `nothingMerged`, `turnCame`, `passed`, `brandNew`, `dependsOnBlocked`, `clear`, `released`, `nothingToRelease`, `issuePullRequest`, `versionPullRequest`, `gathered`, `noRootTicket`, `opened` |
| (check) | every agent state | `revise`, `checkFailed` |
| (join) | `RunRepositories`, `RunIssueGate`, `RunVersionGate` | `repositoriesDone`, `gated` |
| (clock) | `WaitForLowerRelease`, `WaitForReleaseTurn` | `recheck` |

## Goals

- `Followup`'s outcome "every issue is merged and closed, set aside, or waiting on human with the exact steps" (`resolved`, `waitingOnHuman`): `CollectIssues` (set aside), `RunRepositories` with `Repository` and `PullRequest` (merged, waiting), `GatherResults` (each one's end); "report.md tells the human, leading with what is blocked on them" (`resolved`, `waitingOnHuman`): `ReportToHuman`; "changed no issue" (`failed`, `checkFailed`): `CollectIssues`, `PrepareRepositories`, `StartLanes`, which claim nothing.
- `Repository`'s outcome "each issue is merged and closed, set aside or waiting": `ClaimIssue`, `FixIssue`, `RunIssueGate`, `MarkIssueWaiting`, `MarkRestWaiting`; "what merged is released and served" (`released`): `PrepareVersion`, `RunVersionGate`, `MergeVersion`, `WaitForPublish`, `ConfirmVersions`; "had nothing to release" (`nothingToRelease`): `CheckRelease`, `PrepareVersion`; "waits on a human with the exact steps" (`waitingOnHuman`): `AskFirstPublish`, `HoldRelease`, `AskTrustedPublisher`, `MarkReleaseWaiting`, `RunVersionGate`.
- `PullRequest`'s outcome "passed the gate" (`merged`, `passed`): `WaitForCi`, `ReviewPullRequest`, `JudgeFindings`, `FixFindings`, `MergePullRequest`, `PostRecord`; "left open with Waiting on human" (`waitingOnHuman`): `MarkWaiting`.
- Actions: "the session claims each issue": `ClaimIssue` (session); "file the flake": `RerunFailedJobs` (lane), `RerunPublishJob` (session); "findings … become new issues": `ReviewPullRequest` (reviewer), `JudgeFindings` (session), `FixIssue`, `FixFindings`, `RepairCi` (lane); "comment one line on the root ticket": `PublishNote` (session).
