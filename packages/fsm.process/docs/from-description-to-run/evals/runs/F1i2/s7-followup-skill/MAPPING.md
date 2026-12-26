# Mapping: follow-up skill to process library

Source: `source.md`. A quoted cell holds the source's words; a cell in parentheses is this mapping's note.

## Stages, decisions, people, waits, parallel groups

| source | state (events) | kind |
| --- | --- | --- |
| "You resolve a set of **follow-up issues** … Each one ends **merged and closed**, or **waiting on human**" | `FollowUp/FollowUp` | process (root) |
| "### 1. Collect the issues" | `FollowUp/CollectIssues` | composite stage |
| "Read those four before step 1"; "Start from what the human names: a root ticket … or a list of `owner/repo#n` references. For each issue, check three things" | `FollowUp/CheckIssues` (`issuesEligible`, `nothingToResolve`, `revise`, `checkFailed`) | agent step with a checked decision |
| "the session claims each issue" | `FollowUp/ClaimIssues` (`issuesClaimed`, `nothingToResolve`, `revise`, `checkFailed`) | agent step |
| "Group the issues by repository. Order the repositories by layer … Within a repository, order the issues" | `FollowUp/OrderLanes` (`lanesOrdered`, `revise`, `checkFailed`) | agent step with a checked decision |
| "### 2. Prepare the repositories" | `FollowUp/PrepareRepositories` | composite stage |
| "For each repository:" | `FollowUp/PrepareEach` (`allEnded`, `failed`) | parallel group (one child per lane) |
| "For each repository:" (the work done for one) | `PrepareRepository/PrepareRepository` | process (child) |
| "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | `PrepareRepository/CheckOut` (`checkedOut`, `blocked`, `revise`, `checkFailed`) | agent step |
| "List its deferred bugs." "Note its release mechanics" | `PrepareRepository/Survey` (`surveyed`, `revise`, `checkFailed`) | agent step |
| (not in the source: hands the child's result to the parent) | `PrepareRepository/Publish` (`prepared`)<br>`PrepareRepository/PublishBlocked` (`blocked`) | handler (write) |
| (not in the source: collects the children's results) | `FollowUp/GatherRepositories` (`someUnprepared`, `repositoriesReady`) | handler (write) and decision |
| (answer: the issues of a repository that cannot be prepared wait on a human) | `FollowUp/HoldIssues` (`held`, `revise`, `checkFailed`) | agent step (checked) |
| (the same answer: the other lanes run) | `FollowUp/TakeOutHeld` (`noLaneLeft`, `partlyPrepared`) | decision |
| "### 3. Start the lanes" | `FollowUp/RunLanes` | composite stage (loop target) |
| "Write the lane brief from LANE-BRIEF.md"; lower layers' releases confirmed before deferred issues run | `FollowUp/PlanPass` (`passPlanned`, `revise`, `checkFailed`) | agent step |
| "none of their issues overlap" | `FollowUp/SelectLanes` (`lanesDue`, `lanesSettled`) | decision |
| "Start one background lane per repository, all at once." | `FollowUp/RunRepositoryLanes` (`laneEnded`) | parallel group (one child per lane) |
| (not in the source: merges the lanes' results) | `FollowUp/CollectLaneResults` (`lanesSettled`) | handler (write) and decision |
| "A **lane** is one subagent working one repository's issues strictly in sequence." | `RepositoryLane/RepositoryLane` | process (child) |
| "A lane restarts that branch from `origin/main` only after its previous pull request has **merged**" (the record of an earlier pass) | `RepositoryLane/Start` (`started`) | decision |
| "strictly in sequence"; "A pull request left open blocks the branch." | `RepositoryLane/NextIssue` (`issuesDone`, `branchBlocked`, `issueDue`) | decision (loop head) |
| "Ask the human for another branch name before starting the rest of that lane" | `RepositoryLane/AskBranch` (`branchGiven`, `branchRefused`) | person: human answers a form (wait) |
| "A lane hands back … once CI on that head is green." "`docs/process/prevention.md` requires tests first"; "**CI flakes.** Re-run only the failed jobs" | `RepositoryLane/WorkIssue` (`handedBack`, `deferred`, `heldForHuman`, `revise`, `checkFailed`) | agent step (lane) with a wait on CI |
| "Launch **one fresh reviewer** in the background" | `RepositoryLane/Review` (`reviewed`, `revise`, `checkFailed`) | person: reviewer (agent step) |
| "**Judge** every finding yourself, by the rubric"; "**Send the verdict** to the lane" | `RepositoryLane/Judge` (`mergeCleared`, `fixRequired`, `passesSpent`, `heldForHuman`, `revise`, `checkFailed`) | agent step (session) with a checked decision |
| "merge after a fix, re-verify after a critical fix (at most three passes)" | `RepositoryLane/FixFindings` (`fixPushed`, `heldForHuman`, `revise`, `checkFailed`) | agent step (lane), review loop |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue" | `RepositoryLane/FinishPullRequest` (`merged`, `versionCleared`, `heldForHuman`, `revise`, `checkFailed`) | agent step (lane) with a wait on CI |
| "left open with `Waiting on human` on its issue" | `RepositoryLane/HoldPullRequest` (`issueHeld`, `versionHeld`, `revise`, `checkFailed`) | agent step (lane) |
| "A lane's last step hands back its repository's version pull request" | `RepositoryLane/HandBackVersion` (`versionHandedBack`, `noRelease`, `heldForHuman`, `revise`, `checkFailed`) | agent step (lane) with a wait on CI |
| "The lane then stops for that repository and hands back." | `RepositoryLane/StopLane` (`restStopped`, `versionStopped`, `revise`, `failed`) | agent step (session) |
| (not in the source: publishes the lane's record) | `RepositoryLane/Report` (`reported`) | handler (write) |
| "### 5. Release each repository" | `FollowUp/ReleaseRepositories` | composite stage |
| "lower layers merge and release first" | `FollowUp/Queue` (`queued`) | decision |
| (one version pull request after another) | `FollowUp/Pick` (`gateLeftOpen`, `gatePassed`, `queueDone`) | decision (loop head) |
| "**A brand-new package:** a human must publish its first version"; dependents held back | `FollowUp/CheckRelease` (`firstPublishNeeded`, `heldBehind`, `clear`, `revise`, `checkFailed`) | agent step (checked) |
| "**You** merge it" | `FollowUp/MergeVersion` (`merged`, `mergeRefused`, `revise`, `checkFailed`) | agent step |
| "then wait for the `publish` job on the merge commit"; "Confirm the new versions with `npm view`."; "**A 404 for a package that already exists**" | `FollowUp/ConfirmRelease` (`confirmed`, `publisherMissing`, `unconfirmed`, `revise`, `checkFailed`) | agent step with a wait (`waitLimit`) |
| "Comment `Waiting on human: first publish of <package>`"; "Comment the `npm trust github …` commands" | `FollowUp/LeaveWaiting` (`commented`, `revise`, `checkFailed`) | agent step |
| (answer: deferred issues run once the release is confirmed) | `FollowUp/Settle` (`dependentsUnblocked`, `deferredStranded`, `releasesSettled`) | decision |
| (answer: a deferred issue whose release waits on a human is marked so) | `FollowUp/MarkDeferred` (`releasesSettled`, `revise`, `checkFailed`) | agent step (checked) |
| "### 6. Hand off" | `FollowUp/HandOff` | composite stage |
| "a table of issue → pull request → release; the gate findings …; every issue filed …; the numbered **Waiting on human** list" | `FollowUp/CompileProgress` (`compiled`) | decision |
| "Checkpoint the root ticket first" | `FollowUp/Checkpoint` (`checkpointed`, `revise`, `checkFailed`) | agent step |
| "Write a handoff note … only when the issues can't hold what is left" | `FollowUp/WriteNote` (`noteWritten`, `noNote`, `revise`, `checkFailed`) | agent step |
| "comment one line on the root ticket linking the note" (whether to mark) | `FollowUp/RouteTicket` (`ticketToMark`, `ticketSettled`) | decision |
| "label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `FollowUp/MarkTicket` (`ticketMarked`, `revise`, `checkFailed`) | agent step |
| "report the same to the human, leading with what is blocked on them" | `FollowUp/ReportHandOff` (`waitingOnHuman`, `allResolved`) | decision that composes the report |

## Ends

| end | process | what holds there |
| --- | --- | --- |
| `allResolved` | FollowUp | the compiled Waiting on human list is empty |
| `waitingOnHuman` | FollowUp | the compiled Waiting on human list has entries, and the report leads with it |
| `nothingToResolve` | FollowUp | no named issue was free or could be claimed; no lane started, no hand-off |
| `failed` | FollowUp | a step broke down; no hand-off is made |
| `checkFailed` | FollowUp | a step's answer failed its check three times; no hand-off is made |
| `timedOut` | FollowUp | the lane stage ran out of time; no hand-off is made |
| `prepared` | PrepareRepository | the repository's entry is in the shared data |
| `blocked` | PrepareRepository | the refusal and the human's step are in the shared data |
| `failed`, `checkFailed` | PrepareRepository | the child broke down before settling its repository |
| `reported` | RepositoryLane | the lane's record is in the shared data |
| `failed` | RepositoryLane | stopping the lane itself failed; the lane publishes no record |

## Loops

| source | loop | bound |
| --- | --- | --- |
| "strictly in sequence" | `NextIssue` → `WorkIssue` → … → `NextIssue` | the lane's issues |
| "re-verify after a critical fix (at most three passes)" | `Judge` → `FixFindings` → `Review` → `Judge` | three passes (`passesSpent`) |
| "Ask the human for another branch name" | `NextIssue` → `AskBranch` → `NextIssue` | one answer per blocked branch |
| "Release each repository" | `Pick` → … → `Pick` | the release queue |
| "lower layers merge and release first" | `ReleaseRepositories` → `RunLanes` on `dependentsUnblocked` | only while a new release unblocks a deferred issue |
| (not in the source) | a checked agent step repeats itself on `revise` | three rounds, then `checkFailed` (`StopLane`: `failed`) |

## Sentences left out

| source | why |
| --- | --- |
| the front matter (`name`, `description`, `disable-model-invocation`) | skill metadata, not a step |
| "The procedure is the standard one; this skill is how one session drives many issues through it at once"; "This skill repeats none of them."; "Two leading words run through it" | framing, with nothing to do |
| "Split a lane of more than about seven issues into sequential batches … The last batch owns the release." | each step of a lane is its own agent call, so no one context holds the whole lane; no state splits batches |

## Cast

| role | states | sends |
| --- | --- | --- |
| human | `AskBranch` | `branchGiven` (`AskBranch`), `branchRefused` (`AskBranch`) |
| session | `CheckIssues`, `ClaimIssues`, `OrderLanes`, `HoldIssues`, `PlanPass`, `CheckRelease`, `MergeVersion`, `ConfirmRelease`, `LeaveWaiting`, `MarkDeferred`, `Checkpoint`, `WriteNote`, `MarkTicket`, `Judge`, `StopLane`, `CheckOut`, `Survey` | `issuesEligible` (`CheckIssues`), `nothingToResolve` (`CheckIssues`), `revise` (`CheckIssues`), `checkFailed` (`CheckIssues`), `issuesClaimed` (`ClaimIssues`), `nothingToResolve` (`ClaimIssues`), `revise` (`ClaimIssues`), `checkFailed` (`ClaimIssues`), `lanesOrdered` (`OrderLanes`), `revise` (`OrderLanes`), `checkFailed` (`OrderLanes`), `held` (`HoldIssues`), `revise` (`HoldIssues`), `checkFailed` (`HoldIssues`), `passPlanned` (`PlanPass`), `revise` (`PlanPass`), `checkFailed` (`PlanPass`), `firstPublishNeeded` (`CheckRelease`), `heldBehind` (`CheckRelease`), `clear` (`CheckRelease`), `revise` (`CheckRelease`), `checkFailed` (`CheckRelease`), `merged` (`MergeVersion`), `mergeRefused` (`MergeVersion`), `revise` (`MergeVersion`), `checkFailed` (`MergeVersion`), `confirmed` (`ConfirmRelease`), `publisherMissing` (`ConfirmRelease`), `unconfirmed` (`ConfirmRelease`), `revise` (`ConfirmRelease`), `checkFailed` (`ConfirmRelease`), `commented` (`LeaveWaiting`), `revise` (`LeaveWaiting`), `checkFailed` (`LeaveWaiting`), `releasesSettled` (`MarkDeferred`), `revise` (`MarkDeferred`), `checkFailed` (`MarkDeferred`), `checkpointed` (`Checkpoint`), `revise` (`Checkpoint`), `checkFailed` (`Checkpoint`), `noteWritten` (`WriteNote`), `noNote` (`WriteNote`), `revise` (`WriteNote`), `checkFailed` (`WriteNote`), `ticketMarked` (`MarkTicket`), `revise` (`MarkTicket`), `checkFailed` (`MarkTicket`), `mergeCleared` (`Judge`), `fixRequired` (`Judge`), `passesSpent` (`Judge`), `heldForHuman` (`Judge`), `revise` (`Judge`), `checkFailed` (`Judge`), `restStopped` (`StopLane`), `versionStopped` (`StopLane`), `revise` (`StopLane`), `failed` (`StopLane`), `checkedOut` (`CheckOut`), `blocked` (`CheckOut`), `revise` (`CheckOut`), `checkFailed` (`CheckOut`), `surveyed` (`Survey`), `revise` (`Survey`), `checkFailed` (`Survey`) |
| lane | `WorkIssue`, `FixFindings`, `FinishPullRequest`, `HoldPullRequest`, `HandBackVersion` | `handedBack` (`WorkIssue`), `deferred` (`WorkIssue`), `heldForHuman` (`WorkIssue`), `revise` (`WorkIssue`), `checkFailed` (`WorkIssue`), `fixPushed` (`FixFindings`), `heldForHuman` (`FixFindings`), `revise` (`FixFindings`), `checkFailed` (`FixFindings`), `merged` (`FinishPullRequest`), `versionCleared` (`FinishPullRequest`), `heldForHuman` (`FinishPullRequest`), `revise` (`FinishPullRequest`), `checkFailed` (`FinishPullRequest`), `issueHeld` (`HoldPullRequest`), `versionHeld` (`HoldPullRequest`), `revise` (`HoldPullRequest`), `checkFailed` (`HoldPullRequest`), `versionHandedBack` (`HandBackVersion`), `noRelease` (`HandBackVersion`), `heldForHuman` (`HandBackVersion`), `revise` (`HandBackVersion`), `checkFailed` (`HandBackVersion`) |
| reviewer | `Review` | `reviewed` (`Review`), `revise` (`Review`), `checkFailed` (`Review`) |
| (decision) | `GatherRepositories`, `TakeOutHeld`, `SelectLanes`, `CollectLaneResults`, `Queue`, `Pick`, `Settle`, `CompileProgress`, `RouteTicket`, `ReportHandOff`, `Start`, `NextIssue` | `someUnprepared` (`GatherRepositories`), `repositoriesReady` (`GatherRepositories`), `noLaneLeft` (`TakeOutHeld`), `partlyPrepared` (`TakeOutHeld`), `lanesDue` (`SelectLanes`), `lanesSettled` (`SelectLanes`), `lanesSettled` (`CollectLaneResults`), `queued` (`Queue`), `gateLeftOpen` (`Pick`), `gatePassed` (`Pick`), `queueDone` (`Pick`), `dependentsUnblocked` (`Settle`), `deferredStranded` (`Settle`), `releasesSettled` (`Settle`), `compiled` (`CompileProgress`), `ticketToMark` (`RouteTicket`), `ticketSettled` (`RouteTicket`), `waitingOnHuman` (`ReportHandOff`), `allResolved` (`ReportHandOff`), `started` (`Start`), `issuesDone` (`NextIssue`), `branchBlocked` (`NextIssue`), `issueDue` (`NextIssue`) |
| (join) | `PrepareEach`, `RunRepositoryLanes` | `allEnded` (`PrepareEach`), `failed` (`PrepareEach`), `laneEnded` (`RunRepositoryLanes`) |
| (handler) | `Publish`, `PublishBlocked`, `Report` | `prepared` (`Publish`), `blocked` (`PublishBlocked`), `reported` (`Report`) |

The composite states and process roots send no event of their own. `revise`, `checkFailed` and `failed` from a checked step's rounds are raised by the engine; they are listed with the state's role.

## Goals

- **Every collected issue is merged and closed, or waits on a human with the exact steps.** Produced by `RepositoryLane/FinishPullRequest` (`merged`), `RepositoryLane/HoldPullRequest` (`issueHeld`), `RepositoryLane/StopLane` (`restStopped`), `FollowUp/HoldIssues` (`held`) and `FollowUp/MarkDeferred` (`releasesSettled`). Holds at `allResolved` (all merged) and `waitingOnHuman` (some wait).
- **The hand-off is reported to the human.** Composed by `FollowUp/ReportHandOff` (`allResolved`, `waitingOnHuman`) into the output `handoff`; no state sends it to the human. Holds at `allResolved` and `waitingOnHuman`.
- **Ends where the outcome is not reached:** `nothingToResolve` (every named issue set aside at `FollowUp/CheckIssues` or `FollowUp/ClaimIssues`; no report is composed), `failed`, `checkFailed` and `timedOut` (the run stops without a hand-off, and claims may stay held).
