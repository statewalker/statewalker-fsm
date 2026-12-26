# MAPPING

Source: the agent skill `followup`. Four processes: `FollowUp` (the session's run), `Lane` (one child per repository), `Gate` (one pull request, spawned by a lane for an issue's and for the version pull request), `LaneWatch` (beside the branch-name question). "Answer qN" is the owner's answer in the analysis.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | `FollowUp/CollectIssues` | start parameter `request`, read by agent work |
| "Read those four before step 1" | `FollowUp/CollectIssues` | agent work: its prompt names the four files, under the parameter `docs` |
| "it is open; it has no live claim; it is not a duplicate" / "set aside with a stated reason" | `FollowUp/CollectIssues` | agent work, `setAside` checked for reasons |
| "the session claims each issue" | `FollowUp/CollectIssues` | agent work; `claimed` checked to hold every issue in a lane; set-aside issues are not claimed (G14) |
| "Group the issues by repository. Order the repositories by layer" / "bugs before features" / "by issue number" | `FollowUp/CollectIssues` | agent work; one lane per issue and the layer order are checked |
| "In the cloud, attach it with `add_repo` and `access: \"push\"`, clone it, and register it" / "List its deferred bugs" / "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`" | `FollowUp/PrepareRepositories` | agent work, for each repository |
| "Lanes get one branch name per repository: the session branch" | `FollowUp/PrepareRepositories`, `Lane/OpenLane` | `branch` per repository, handed to the lane |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad" / "any per-issue notes: the risk to watch, or \"first publish needed\"" | `FollowUp/StartLanes` | agent work: `lane-brief.md`, `laneNotes` |
| "Start one background lane per repository, all at once" / "Each lane's prompt names its repository, its checkout, its ordered issues" | `FollowUp/RunLanes` | per-item children `Lane`; the parameters carry these |
| "A **lane** is one subagent working one repository's issues strictly in sequence" / "starts its next issue" | `Lane/NextIssue` | a decision: the first issue without a result |
| "requires tests first" / "A lane restarts that branch from `origin/main` only after its previous pull request has **merged**" / "`--force-with-lease`" / "merges the previous pull request's squashed head instead" | `Lane/FixIssue` | agent work |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/FixIssue` | agent work: the event's rule checks each; the repository is the lane's |
| "Run the gate on every handback" | `Lane/GatePullRequest`, `TakeVerdict` | child `Gate`, its verdict taken from the shared data |
| "Name the risk the change carries" | `Gate/NameRisk` | agent work, by the session |
| "Launch **one fresh reviewer** in the background with REVIEWER-BRIEF.md" / "ask the reviewer to try to break it" / "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Gate/ReviewPullRequest` | agent work, a new agent call each pass; `mode`, `lastReviewed`, `records` |
| "**Judge** every finding yourself, by the rubric" and its three rules | `Gate/JudgeFindings` | agent work ending in a decision; the rubric's rules are checked on `findings` |
| "**Send the verdict** to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Gate/JudgeFindings`, `ApplyFix`, `PassGate`, `HoldGate` | variables read by the lane's fix; `gates/<key>.json` read by its merge |
| "merge after a fix, re-verify after a critical fix" / "cheap fail-open fixes ride along in the same pull request" | `Gate/ApplyFix` | agent work, by the lane |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue" | `Lane/MergePullRequest` | agent work, by the lane |
| "so lower layers merge and release first" | `Lane/CheckLanding`, `CheckReleaseOrder` | decisions waiting on the lanes' shared status (answer q1) |
| "left open with `Waiting on human` on its issue" / "with the exact steps the human must take" | `Lane/MarkWaiting` | agent work, by the session |
| "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `Lane/AskBranchName` | a person's step, re-asked while the name is blank or the blocked one |
| (engine) "If the blocking pull request is merged meanwhile, the lane continues" (answer q2) | `LaneWatch/LookAtLanes`, `CheckBlocker` | a timer and agent work beside the question |
| (engine) the merged issue still needs its record and its closing: "merged with its record posted" | `Lane/SettleMerged` | agent work, by the session, after `blockerMerged` |
| "The lane then stops for that repository and hands back" | `Lane/MarkUnstarted` | agent work: each unstarted issue is commented, naming the pull request (answer q2) |
| (engine) nothing merged, nothing to release (G5, answer q3) | `Lane/AnyMerged` | a decision |
| "A lane's last step hands back its repository's version pull request (\"version packages\")" | `Lane/OpenVersionPullRequest` | agent work, by the lane |
| "Run the gate on it like any other pull request" | `Lane/GateVersion`, `TakeVersionVerdict` | child `Gate` |
| "**A brand-new package:** a human must publish its first version" / "Leave the version pull request that would release it open" | `Lane/CheckFirstPublish` | a decision, after the gate (G13) |
| "**You** merge it" | `Lane/MergeVersion` | agent work, by the session |
| "wait for the `publish` job on the merge commit" / "**A 404 for a package that already exists**" | `Lane/AwaitPublish` | agent work waiting on CI |
| "Re-run only the failed jobs, and file the flake in the project's tracker" | `Lane/RerunPublish` | agent work, once (answer q4) |
| "Confirm the new versions with `npm view`" | `Lane/ConfirmVersions` | agent work, about 10 minutes (answer q4) |
| "Comment `Waiting on human: first publish of <package>` with the repository's own steps" / "Comment the `npm trust github …` commands and \"re-run the failed publish job\"" | `Lane/CommentWaiting` | agent work; the comment's text is checked per kind |
| (engine) every lane's result for the other lanes and the hand-off | `Lane/CloseLane`, `FollowUp/GatherResults` | code (`write`) |
| "Checkpoint the root ticket first" / "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left" / "comment one line on the root ticket linking the note" / "label the ticket `ready-for-human`" | `FollowUp/HandOff` | agent work, in this order |
| (engine) every issue set aside: "set aside with a stated reason" is done, step 1 (G9, G15) | `FollowUp/HandOffSetAside` | agent work: the checkpoint and `report.md` with the reasons; nothing waits, so the run ends `resolved` |
| "report the same to the human, leading with what is blocked on them" | `FollowUp/HandOff`, `ReportToHuman` | `report.md`, then the decision on the run's end |

## Rules, order and places

| source | carried by |
| --- | --- |
| "bugs before features" against "an issue that another one builds on before that other one" | when a bug builds on a feature, the feature goes first (the more specific sentence); prompt of `CollectIssues` |
| "Start one background lane per repository, all at once" against "lower layers merge and release first" | all lanes start at once; only `CheckLanding` (a needed lower change not released) and `CheckReleaseOrder` (lower repositories not settled) hold (answer q1) |
| "the lane … merges with `expectedHeadSha`" against "**You** merge it" | the lane merges an issue's pull request (`MergePullRequest`), the session the version pull request (`MergeVersion`) |
| "one by one" against "one background lane per repository" | one by one within a repository |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release" | each issue is an agent call of its own (`FixIssue`), so a batch is one issue and no agent holds two; the release follows the last one (`Release`). No batch of seven is built: a narrowing for RESULT.md |
| "at most three passes" | `maxPasses`, default 3; every reviewer run counts, a reproduction too (answer q6); `JudgeFindings` checks it in data |
| "a critical finding is still open after three passes" | `JudgeFindings` `waitingOnHuman` |
| "newly grants authority to requests that did not have it is class d" | `JudgeFindings`: `grantsAuthority` needs class d |
| "is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies" | `JudgeFindings` `reproduce`; `productionPath` false never merges |
| "upgraded to high when it fails open" | `JudgeFindings`: `failsOpen` needs high or critical, which need a fix |
| "The job holds back that package's dependents too" | `AwaitPublish` `heldPackages`, each named in the comment of `CommentWaiting` |
| "**CI flakes.** Re-run only the failed jobs, and file the flake" / "never retry inside a test or push an empty commit" / "raise it on its issue" | prompts of `FixIssue`, `ApplyFix`, `OpenVersionPullRequest`, `RerunPublish`; one re-run (answer q5) |
| "**Problems outside an issue's scope** … become new issues in the project's own tracker, after a duplicate check" | prompts of `FixIssue`, `ApplyFix` (the lane), `JudgeFindings` (the reviewer's); refs in `filed` |
| "give each its own ports (port 0)" / "stop only processes you started yourself, never by name" | prompts of `FixIssue`, `ApplyFix`, `OpenVersionPullRequest`, `ReviewPullRequest` |
| "reviewers work in their own scratch clones, never in a lane's checkout" / "subagents return their findings as text" | `ReviewPullRequest` (`reviewText`) |
| "with a long timeout" | `ciWaitMinutes`, default 60 (answer q5); `npmWaitMinutes`, default 10 (answer q4) |
| the note holds "a table of issue → pull request → release; the gate findings that were fixed before merging; every issue filed along the way; the numbered **Waiting on human** list" | `results.json` (`results`, `fixed`, `versionFixed`, `filed`, `waitingItems`) to `HandOff`; the same four parts in `report.md` |
| "A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `HandOff`: `label` checked against `wayfinder` |
| no root ticket (answer q7) | `HandOff`: no checkpoint, link or label, checked; the report holds everything |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| every issue set aside, or no repository attachable (G9, G15) | `nothingToDo` to `HandOffSetAside`, then `resolved` |
| CI not green, or the wait ran out (answer q5) | `FixIssue` `ciNotGreen` to `MarkWaiting`; `ApplyFix` `ciNotGreen` to `HoldGate`; `OpenVersionPullRequest` `ciNotGreen` to `CommentWaiting` |
| a merge refused | `notMerged` to `MarkWaiting`, `CommentWaiting` |
| a needed lower change blocked on a human (answer q1) | `lowerBlocked` to `MarkWaiting`, `CommentWaiting` |
| the lower lanes not settled yet | `recheck` back to the same decision every 4 seconds (loop, ends when those lanes end or ask) |
| an issue waits and no pull request is open | `MarkWaiting` `laneFree` to `NextIssue`: nothing blocks the branch |
| the blocking pull request is merged meanwhile (answer q2) | `blockerMerged` turns the issue's result into merged, so it leaves the waiting list and counts for the release and for higher lanes; `SettleMerged`, then `NextIssue` on the same branch |
| the human declines, or everything else is finished (answer q2) | `declined`, `unanswered` to `MarkUnstarted`, then the release of what merged (answer q3) |
| a publish failure that is no flake, or a second one; a timeout (answers q4, q5) | `publishFailed` to `CommentWaiting` |
| versions still missing | `notServed` to `CommentWaiting`: not released |
| an agent fails or its output fails its check to the bound, in a lane | `failed`, `checkFailed` to the waiting step of that place (`MarkWaiting`, `HoldGate`, `CommentWaiting`), so nothing done is lost |
| a step of a lane fails outside an agent | `failed` to `CloseLane`: the lane still ends with its result, unfinished issues and an unstarted release on the waiting list; the other lanes go on, and one that needs its change is `lowerBlocked` |
| `OpenLane` or `CloseLane` itself fails | `RunLanes` `childFailed` to `GatherResults`: the engine ends the other lanes, and each lane without a result is recorded as stopped, on the waiting list |
| an agent fails in the session's own steps | `failed`, `checkFailed` ends of `FollowUp` |
| loop: review, judge, fix or reproduce, review | `JudgeFindings` `reproduce`, `ApplyFix` `fixedToReverify`; bound `maxPasses` |
| loop: the lane's issues | `NextIssue`; ends when every issue has a result |
| loop: the publish re-run | `flaked`, `rerun`; once |
| loop: the branch name until usable | `AskBranchName` asked again; the human may decline |
| per issue, "merged and closed" | `MergePullRequest` `merged`, with `recordUrl` |
| end `resolved` | every issue merged and closed or set aside, `waiting` empty (`ReportToHuman`), or every issue set aside (`HandOffSetAside`) |
| end `waitingOnHuman` | `waiting` not empty: each item has its steps; the human acts out of run |

## Out of scope

| source | why |
| --- | --- |
| "disable-model-invocation: true" | how the skill is invoked |
| "Pollers in the foreground hit the 10-minute limit" | the source runtime's shell; the waits stay |
| "because lanes have no Agent tool to launch a reviewer" | a reason; the split of roles stays |
| "This skill repeats none of them." | about the text |
| the first publish, the trusted publisher and "re-run the failed publish job" by the human | after the run: comments and the report name them (G2) |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| the standard's documents, `docs/projects.md` | `docs` | `fixtures/standard/` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `skillFolder` | `fixtures/skill/` (short, from what the source says of them) |
| the issue tracker, repositories, CI | `request`, each lane's `repo` | `fixtures/bin/gh`, bare repositories built by `fixtures/setup.sh` |
| npm | the versions of a release | `fixtures/bin/npm` |
| checkouts | `workspace` | `fixtures/workspace/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `FollowUp`; out of run after `waitingOnHuman`) | `HandOff`, `HandOffSetAside`, `ReportToHuman`, `AskBranchName` | `branchGiven`, `declined` |
| session | `CollectIssues`, `PrepareRepositories`, `StartLanes`, `GatherResults`, `HandOff`, `HandOffSetAside`, `ReportToHuman`, `GatePullRequest`, `TakeVerdict`, `CheckLanding`, `MarkWaiting`, `SettleMerged`, `MarkUnstarted`, `Release`, `AnyMerged`, `GateVersion`, `TakeVersionVerdict`, `CheckFirstPublish`, `CheckReleaseOrder`, `MergeVersion`, `AwaitPublish`, `RerunPublish`, `ConfirmVersions`, `CommentWaiting`, `OpenGate`, `NameRisk`, `JudgeFindings`, `PassGate`, `HoldGate`, `LookAtLanes`, `CheckBlocker` | `collected`, `nothingToDo`, `prepared`, `briefed`, `handedOff`, `mergeDecided`, `waitingOnHuman` (`JudgeFindings`), `waitingOnHuman` (`HoldGate`), `waitingOnHuman` (`TakeVerdict`), `waitingOnHuman` (`TakeVersionVerdict`), `marked`, `settled`, `resolved` (`HandOffSetAside`), `versionMerged`, `notMerged` (`MergeVersion`), `published`, `notFound`, `flaked`, `publishFailed`, `rerun`, `served`, `notServed`, `commented`, `riskNamed`, `merge`, `mergeAfterFix`, `reverify`, `reproduce` |
| lane | `RunLanes`, `OpenLane`, `NextIssue`, `FixIssue`, `GatePullRequest`, `MergePullRequest`, `Release`, `OpenVersionPullRequest`, `GateVersion`, `CloseLane`, `ApplyFix` | `handedBack`, `ciNotGreen`, `merged`, `notMerged` (`MergePullRequest`), `versionHandedBack`, `nothingToRelease` (`OpenVersionPullRequest`), `fixedToMerge`, `fixedToReverify` |
| reviewer | `GatePullRequest`, `Release`, `GateVersion`, `ReviewPullRequest` | `reviewed` |
| (check, decision, clock) | `NextIssue`, `CheckLanding`, `MarkWaiting`, `AskBranchName`, `AnyMerged`, `CheckFirstPublish`, `CheckReleaseOrder`, `ReportToHuman`, `LookAtLanes`, `CheckBlocker` | `issueLeft`, `noIssueLeft`, `clear`, `lowerBlocked`, `recheck`, `laneBlocked`, `laneFree`, `lastIssueWaiting`, `blockerMerged`, `stillOpen`, `unanswered`, `releaseDue`, `nothingToRelease` (`AnyMerged`), `brandNew`, `alreadyPublished`, `resolved` (`ReportToHuman`), `waitingOnHuman` (`ReportToHuman`), `everyoneElseDone`, `lookDue`, `revise`, `checkFailed` |
| (handler, join) | `OpenLane`, `CloseLane`, `GatherResults`, `OpenGate`, `RunLanes`, `GatePullRequest`, `GateVersion` | `opened`, `laneDone`, `gathered`, `allLanesDone`, `gateEnded` |

## Goals

- `FollowUp`'s outcome "each issue is merged and closed, waiting on human with the exact steps, or set aside with a reason" (`resolved`, `waitingOnHuman`): `CollectIssues` and `PrepareRepositories` (set aside), `RunLanes` with `Lane` (the rest), `GatherResults`. "report.md says which, leading with what is blocked on the human": `HandOff`, then `ReportToHuman`; `HandOffSetAside` when no lane ran. The run stops short on `failed` and `checkFailed` (an agent of the session's own steps).
- `StartLanes` serves `RunLanes`: the brief and the notes.
- `Lane`'s outcome "each issue of the lane is merged and closed, or waiting on human" (`laneDone`): `NextIssue`, `FixIssue`, `GatePullRequest`, `TakeVerdict`, `CheckLanding`, `MergePullRequest`; `MarkWaiting`, `AskBranchName`, `SettleMerged`, `MarkUnstarted`. "the repository is released, has nothing to release, or waits on a human": `Release`. "lanes/<slug>.json says which": `CloseLane`.
- `Release`'s outcome "released when npm serves every new version": `AnyMerged`, `OpenVersionPullRequest`, `GateVersion`, `TakeVersionVerdict`, `CheckFirstPublish`, `CheckReleaseOrder`, `MergeVersion`, `AwaitPublish`, `RerunPublish`, `ConfirmVersions`. "nothingToRelease": `AnyMerged`, `OpenVersionPullRequest`. "waitingOnHuman with releaseSteps": `CommentWaiting`.
- `Gate`'s outcome "gates/<key>.json holds the verdict: merge" (`mergeDecided`): `NameRisk`, `ReviewPullRequest`, `JudgeFindings`, `ApplyFix`, `PassGate`; "waitingOnHuman with the problem": `HoldGate`.
- `LaneWatch`'s outcome "blockerMerged": `CheckBlocker`; "everyoneElseDone": `LookAtLanes`.
- The source's actions: "findings become new issues": `JudgeFindings` (session), `FixIssue` and `ApplyFix` (lane); "file the flake": `FixIssue`, `RerunPublish`; "Checkpoint the root ticket", "label the ticket": `HandOff` (session).

## Departures, for RESULT.md

- No batch of seven is built: each issue has its own agent call, which meets the reason the source gives for batches.
- A lane sees the other lanes' status by looking every 4 seconds, not at the moment it changes: a table cannot watch a path computed from the lane. A lane held for an hour adds about 900 steps to the run's history; a longer interval (20 seconds) let the scripted check, which stops a run after 6 quiet seconds, stop it between the lane's end and the hand-off.
- The blocking pull request is looked up every 5 minutes, only while the branch name is asked. "Everything else is finished" is two such looks in a row at which every other lane has ended, is asking, or is held by a lower lane; with a single lane, that leaves the human about 5 to 10 minutes to answer.
- The 60-minute and 10-minute waits are inside the agents' calls, which wait with their own tools; the agents' time limits are set above them.
- A merge that is refused, and an issue that waits with no open pull request, are not in the source: the first waits on a human, the second lets the lane go on.
- A lane learns that another one failed only from the result that lane writes when it ends. A lane that stops without ending and without failing (its host lost, the run not resumed) would keep the lanes above it waiting: those waits have no deadline, since a lower lane may rightly take hours.
- The scripted first publish of `@acme/app` is keyed on the path's name (a path ending on waiting): no input of the lane tells it apart. So is the scripted run in which no repository can be attached (the path ending on resolved): every scripted run starts from one request.
- The linked briefs and the standard's documents were not given: the fakes hold only what the source says of them. The fake tracker answers every check green and never fails a publish.
