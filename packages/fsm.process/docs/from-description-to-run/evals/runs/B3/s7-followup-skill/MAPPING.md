# MAPPING: the follow-up skill

Three processes: `Followup` (root: the session, called the coordinator here), `Lane` (one child per repository) and `Gate` (one child per pull request, spawned by `Lane` for an issue's pull request and by `Followup` for a version pull request).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" (`docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`) | `Followup/Collect` reads all four first; every later agent state reads the one it works from | agent work; the start parameter `docs` names the folder holding them |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list" | start parameter `request`; `Collect` | agent work |
| "it is open; it has no live claim; it is not a duplicate" | `Collect`: an issue failing one is in `setAside` with its reason | agent work, checked |
| "Group the issues by repository. Order the repositories by layer" ("using the project table in `docs/projects.md`") | `Collect`: `lanes`, sorted by `layer` in the rule's `set` | agent work, checked |
| "bugs before features; an issue that another one builds on before that other one; by issue number" | `Collect`: `order`, checked by the rule for the first two; the number is the prompt's tie-break | agent work, checked |
| "attach it with `add_repo` and `access: "push"`, clone it, and register it" | `Followup/Prepare`: clones into the start parameter `workspace` (the local equivalent; `add_repo` when the session has that tool) | agent work |
| "List its deferred bugs. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works" | `Prepare`: `deferredBugs`, `versionPr`, `publishJob`, `firstPublish` per repository, all handed to its lane | agent work, checked |
| "Lanes get one branch name per repository: the session branch" | start parameter `branch`, `Lane`'s parameter `branch`, kept in `branchNow` | data |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad"; "any per-issue notes: the risk to watch, or "first publish needed"" | `Followup/WriteBrief`: `lane-brief.md`, one note per lane | agent work, checked |
| "the session claims each issue" | `Followup/ClaimIssues`, right before the lanes start | agent work, checked |
| "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/RunLanes` spawns one `Lane` per entry of `lanes`; those facts are its parameters | parallel children, a join |
| (engine) the lanes' results and the issues of a repository with no lane, put together | `Followup/GatherLanes` | code (a `write`) |
| "A **lane** is one subagent working one repository's issues strictly in sequence" | `Lane/StartLane`, `PickIssue`: a position in the ordered list, one issue at a time | decision, per-item loop |
| "one by one: claim, fix"; "`prevention.md` requires tests first" | `Lane/WorkIssue` (the test written first is named in the hand-back) | agent work, checked |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `WorkIssue` sends `handedBack`: `handback` holds the four, `ci` is `green` | agent work, checked |
| "Run the gate on every handback": "which **you** run for every pull request" | `Lane/GateIssue` spawns `Gate`; `ReadVerdict` reads how it ended | a child, a decision |
| "Name the risk the change carries, and ask the reviewer to try to break it: identity and credentials, revocation, storage formats, published APIs, the release path, production deploys" | `Gate/StartGate`, `NameRisk`: `risk`, `reviewer-brief.md` from REVIEWER-BRIEF.md | agent work, checked |
| "Launch **one fresh reviewer**" | `Gate/ReviewChange`: a new agent call per pass | agent work, checked |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `ReviewChange` on `pass` 2 and 3: `review.from` is checked against `lastReviewed`; `records` is its input | agent work, checked |
| "**Judge** every finding yourself, by the rubric" | `Gate/JudgeFindings`, by the coordinator | agent work, checked |
| "A change that newly grants authority ... is class d. That holds even when no data loss is shown" | `JudgeFindings`: a judgement with `grantsAuthority` has `class` d and severity critical or high, else it is sent back | rule |
| "A test that exercises the code without the production path ... is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies" | `JudgeFindings` sends `unproven` back to `ReviewChange`, `reproduce` saying what to reproduce | a loop, bounded |
| "A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along" | `JudgeFindings`: a judgement with `failsOpen` is critical or high, and has a fix | rule |
| "**Send the verdict** to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `JudgeFindings`: `verdict` (checked for each), an input of `Gate/FixFindings` | agent work, checked |
| "merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `JudgeFindings`: `mergeAsIs`, `mergeAfterFix`, `reverify`, `needsHuman`; `FixFindings` by the lane; `AfterFix` routes to the next pass or out | events, agent work, a decision |
| (engine) the gate's result for the state that asked for it | `Gate/ClearGate`, `HoldGate`: `gates/<id>.json` | code (a `write`) |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/LandIssue`, then `PickIssue` | agent work, checked |
| "left open with `Waiting on human` on its issue", "with the exact steps the human must take" | `Lane/HoldIssue`, then `RecordHold` | agent work, a decision |
| "A pull request left open blocks the branch ... The lane then stops for that repository and hands back. Ask the human for another branch name before starting the rest of that lane" | `Lane/RecordHold` (`moreIssues`, by `openPr`) to `NewBranch`; with no pull request open the branch is not blocked: `branchFree`, on to the next issue | a decision, a person's step |
| "A lane's last step hands back its repository's version pull request" | `Lane/ReleaseDue`, `HandBackVersion`; `CloseLane` publishes the lane's result | a decision, agent work, code |
| "Run the gate on it like any other pull request" | `Followup/PickRelease`, `GateVersion` (spawns `Gate`), `VersionVerdict`, one repository after another in layer order | a loop per item, a child, a decision |
| "**You** merge it" | `Followup/MergeVersion` | agent work, checked |
| "then wait for the `publish` job on the merge commit"; "Confirm the new versions with `npm view`. A green job is not proof" | `Followup/VerifyPublish`: `served` needs the job's success and each version served | agent work, checked |
| "**A brand-new package:** ... Leave the version pull request that would release it open ... Comment `Waiting on human: first publish of <package>`" | `VersionVerdict` sends `firstPublish` to `Followup/HoldRelease` | a decision, agent work |
| "**A 404 for a package that already exists** ... Comment the `npm trust github …` commands and "re-run the failed publish job"" | `VerifyPublish` sends `trustMissing` to `HoldRelease`, whose comment is checked for both | agent work, checked |
| (engine) one release's result, added to the list | `Followup/RecordRelease` | decision with a `set` |
| "**Problems outside an issue's scope**, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check"; "file the flake in the project's tracker" | `Followup/SortProblems`, `FileProblems` (once, from every lane's, gate's and publish's list) | a decision, agent work, checked |
| "a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Tally` composes `progress.md`; `Checkpoint` posts it first | code, agent work |
| "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left ... and commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `Followup/JudgeNote` judges it, with or without a root ticket; `noteNeeded` goes to `Followup/WriteNote`, which comments the link only when there is a ticket | agent work, checked |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Followup/AnyBlocked`, `FlagTicket` (the kind of ticket decides which, checked) | a decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `Followup/Report`: `report.md` | code (a `write`) |
| (engine) phases sharing data, each owning the cells its states share | composites `Followup/Preparation` (`Collect` to `ClaimIssues`: `lanes`), `ReleaseVersions`, `HandOff`; `Lane/IssueLoop` (`StartLane` to `NewBranch`: the current issue and its pull request), `VersionHandBack` (`ReleaseDue`, `HandBackVersion`: `release`) | composites |

## Sentences moved, narrowed or left out

| source | where, why |
| --- | --- |
| frontmatter: "disable-model-invocation: true" | out of scope: how the skill's own runtime starts it |
| "`docs/process/README.md` sets the landing order and the release", "defines the gate", "requires tests first", "defines the claims" | the prompts of `Collect`, `NameRisk`, `JudgeFindings`, `WorkIssue`, `ClaimIssues`, `MergeVersion` send the agent to that file; the skill "repeats none of them", nor does the library |
| "lanes have no Agent tool to launch a reviewer" | the reason the gate's review and judgement belong to the coordinator: `Gate` is its own process, `JudgeFindings` has the role coordinator, and no lane state judges. The child is spawned inside `Lane` so that each hand-back is gated when it comes, not when the slowest lane is done |
| "The lane then stops ... Ask the human for another branch name" | the form `NewBranch` sits in the child: the lane's agent work has stopped, the other lanes go on, and the join waits. In the parent it would be asked only after every lane |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release" | met by construction: `WorkIssue` is a fresh agent call per issue (a batch of one, smaller than seven), and `HandBackVersion` runs once, after the last. No batch state |
| "Done when every lane is running and none of their issues overlap" | `Collect`'s rule: every named issue is in exactly one lane or set aside, one lane per repository; `RunLanes` starts all at once |
| "A lane restarts that branch from `origin/main` only after its previous pull request has **merged**"; "`--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead"; "never restart the branch over an open pull request" | the route: `WorkIssue` is entered again only after `LandIssue` merged, `NewBranch` gave another name, or the last issue left no pull request open (`branchFree`) (a name equal to the blocked one is asked again); the push itself in `WorkIssue`'s prompt |
| "when a critical finding is still open after three passes" | `JudgeFindings`: `reverify` needs `pass` below 3 |
| "The job holds back that package's dependents too"; "No code change is needed" | `VerifyPublish`'s and `HoldRelease`'s prompts |
| "**CI flakes.** Re-run only the failed jobs, and file the flake ...; never retry inside a test or push an empty commit" | prompts of `WorkIssue`, `FixFindings`, `HandBackVersion`, `VerifyPublish`; each returns the flake in `problems`, filed by `FileProblems` |
| "If the same flake fails on `main` and skips a deploy, raise it on its issue" | `problems[].skippedDeploy`, raised by `FileProblems` on the flake's issue |
| "They never ride along in an unrelated pull request" | prompts of `WorkIssue`, `FixFindings` |
| "**Shared container.**" port 0, scratch clones, stop only your own processes, findings as text | prompts of `WorkIssue`, `ReviewChange`, `FixFindings`; `WriteBrief` puts them in `lane-brief.md`; findings are the returned variable `review` |
| "**Waiting.** Use a background bash until-loop ..., with a long timeout" | prompts of `WorkIssue`, `FixFindings`, `HandBackVersion`, `VerifyPublish` |
| the note "links what the pull requests and issues already say", "Keep it to what the next session needs" | `WriteNote`'s prompt |
| what the human does after the hand-off (a first publish, a trusted publisher, a re-run) | out of scope: after the end `waitingOnHuman` |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| "bugs before features" and "an issue that another one builds on before that other one", for a bug that builds on a feature | the feature first: the dependency is the more specific rule, and a fix cannot build on work that is not merged. `Collect`'s prompt and rule |
| "Start one background lane per repository, all at once" and "lower layers merge and release first" | the lanes run at once; the releases run one by one in layer order (`PickRelease`), after every lane is done |
| "A lane ... hands back ... once CI on that head is green" and a lane that finds no fix | the source names only two ends of an issue: `stuck` goes to `HoldIssue`, Waiting on human |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| every named issue is closed, claimed or a duplicate, or every claim is lost | `Collect` or `ClaimIssues` `nothingToDo` to `ReportNothing`, end `nothingToDo` (assumed) |
| a document or brief the skill works from is missing, or the tracker cannot be reached | `Collect` `unconfigured` end (assumed), `missing` naming it |
| no repository can be attached | `Prepare` `noneReady` to `GatherLanes`: every issue is waiting on the human, with the reason |
| one repository cannot be attached | `Prepare` `prepared`: its issues are waiting on the human, the others go on |
| a lane cannot fix an issue, the merge is refused, the gate holds, or an agent fails in the lane | `HoldIssue` (`stuck`, `mergeRefused`, `gateHeld`, `failed`, `checkFailed`), then `RecordHold` |
| an issue waits and issues are left: a pull request open on the branch, or an agent failed before it said whether one is | `RecordHold` `moreIssues` to `NewBranch` |
| an issue waits with no pull request open (`stuck`, `pr` empty) and issues are left | `RecordHold` `branchFree` to `PickIssue`: the next issue restarts the same branch from `origin/main` |
| the human gives no other branch name | `NewBranch` `branchRefused`: the rest of the lane is recorded as waiting for one, and `PickIssue` finds every issue done; the merged issues are still released |
| nothing merged in a repository | `ReleaseDue` `nothingMerged`: no version pull request |
| a lane crashes | `RunLanes` `childFailed` to `GatherLanes`: what each lane published is kept, the rest is waiting on the human |
| the reviewer's evidence is no evidence | `unproven`, at most twice a pass; then the judge must decide on what there is |
| a critical finding | `reverify`: `FixFindings`, `AfterFix` `nextPass`, at most three passes; then `needsHuman` |
| a release's gate holds, its merge is refused, its versions are not served | `HoldRelease` (`versionHeld`, `versionRefused`, `notServed`), then the next release |
| the human named a list: no root ticket | `Tally` `noTicket` to `JudgeNote`: no checkpoint, link, label or comment; the note when the issues cannot hold what is left |
| the hand-off's own steps fail | the source's goal is met: on to `Report`, which says what was not posted |
| an agent before any lane started fails | `failed`, `checkFailed` ends of `Followup` |
| loops | per issue (`PickIssue`), per release (`PickRelease`), passes (3), evidence (2 a pass), each agent state's own check (`revise`, 3 calls), the branch asked again (`reask`, unbounded: the human may decline) |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run; out of run at `waitingOnHuman`: first publish, trusted publisher, re-runs) | `NewBranch` | `branchGiven`, `branchRefused` |
| coordinator (the session, "you") | `Collect`, `Prepare`, `WriteBrief`, `ClaimIssues`, `NameRisk`, `JudgeFindings`, `MergeVersion`, `VerifyPublish`, `HoldRelease`, `FileProblems`, `Checkpoint`, `JudgeNote`, `WriteNote`, `FlagTicket` | `collected`, `nothingToDo` (`Collect`, `ClaimIssues`), `unconfigured`, `prepared`, `noneReady`, `briefed`, `claimed`, `riskNamed`, `unproven`, `mergeAsIs`, `mergeAfterFix`, `reverify`, `needsHuman`, `versionMerged`, `versionRefused`, `served`, `trustMissing`, `notServed`, `releaseHeld`, `problemsFiled`, `checkpointed`, `noteNeeded`, `issuesSuffice`, `noted`, `flagged` |
| lane (one per repository) | `WorkIssue`, `FixFindings`, `LandIssue`, `HoldIssue`, `HandBackVersion` | `handedBack`, `stuck`, `fixed`, `notFixed`, `merged`, `mergeRefused`, `waiting`, `versionReady`, `noVersion` |
| reviewer (fresh for each pass) | `ReviewChange` | `reviewed` |
| (check) | every agent state | `revise`, `checkFailed` |
| (decision) | `StartLane`, `PickIssue`, `ReadVerdict`, `RecordHold`, `ReleaseDue`, `StartGate`, `AfterFix`, `PickRelease`, `VersionVerdict`, `RecordRelease`, `SortProblems`, `AnyBlocked`, `Tally`, `Report` | `laneStarted`, `nextIssue`, `issuesDone`, `gateCleared`, `gateHeld`, `branchFree`, `moreIssues`, `noMoreIssues`, `releaseDue`, `nothingMerged`, `gateStarted`, `nextPass`, `settled`, `nextRelease`, `noneLeft`, `publishable`, `firstPublish`, `versionHeld`, `releaseRecorded`, `problemsFound`, `noProblems`, `humanNeeded`, `nothingToFlag`, `ticketNamed`, `noTicket`, `waitingOnHuman`, `resolved` |
| (handler) | `ReportNothing`, `GatherLanes`, `CloseLane`, `ClearGate`, `HoldGate` | `nothingToDo` (`ReportNothing`), `gathered`, `laneClosed`, `cleared`, `held` |
| (join) | `RunLanes`, `GateIssue`, `GateVersion` | `lanesDone`, `gateDone`, `versionGated` |

## Goals

- `Followup`'s outcome, fact by fact:
  - every issue merged and closed (`resolved`; at `waitingOnHuman`, those not waiting): `RunLanes`, by its child `Lane` (`LandIssue`), lane;
  - every other issue waiting on the human with the exact steps (`waitingOnHuman`): `HoldIssue`, lane; the list in `Report`;
  - every merged repository's versions served by npm (`resolved`), or waiting on the human with the steps (`waitingOnHuman`): `ReleaseVersions` (`VerifyPublish`, `HoldRelease`), coordinator;
  - the root ticket holds the state of all of it, when there is one (`resolved`, `waitingOnHuman`): `HandOff` (`Checkpoint`, the link by `WriteNote`, `FlagTicket`), coordinator;
  - what the issues cannot hold is in a hand-off note, with or without a root ticket (`resolved`, `waitingOnHuman`): `HandOff` (`JudgeNote`, `WriteNote`), coordinator;
  - report.md tells the human, what is blocked on them first (`resolved`, `waitingOnHuman`): `Report`; the reasons no issue was worked on (`nothingToDo`): `ReportNothing`;
  - `unconfigured`: what is missing is named in `missing`: `Collect`;
  - `failed`, `checkFailed` (engine): an agent of the preparation failed before any lane started.
- Actions the source assigns: "the session claims each issue": `ClaimIssues`, coordinator; "file the flake", "become new issues": `FileProblems`, coordinator; "you merge it": `MergeVersion`, coordinator; "the lane posts the record, merges, closes": `LandIssue`, lane; "Launch one fresh reviewer": `ReviewChange`, reviewer.
- `Preparation`: every lane ready to start: `Collect` (the issues, their order, `setAside`), `Prepare` (checkouts, mechanics, `unready`), `WriteBrief` (`lane-brief.md`, the notes), `ClaimIssues` (the claims).
- `ReleaseVersions`: every version pull request is released (`VerifyPublish`) or left waiting with its steps (`HoldRelease`), in `released` (`RecordRelease`).
- `HandOff`: `progress.md` (`Tally`), posted (`Checkpoint`), the note when needed (`JudgeNote`, `WriteNote`), the ticket flagged when there is one and the list is not empty (`FlagTicket`), `report.md` (`Report`).
- `Lane` (`laneClosed`): each issue's row, the problems found and the version pull request, in the run's shared data: `CloseLane`.
- `IssueLoop`: a row per issue: merged and closed (`LandIssue`), waiting with its steps (`HoldIssue`, `RecordHold`), or never started (`NewBranch`); the problems found (`WorkIssue`, `ReadVerdict`).
- `VersionHandBack`: the version pull request to release (`HandBackVersion`), or that nothing is (`ReleaseDue`).
- `Gate`: `cleared`: every finding judged, every fix made, the record ready: `JudgeFindings`, `FixFindings`, `ClearGate`; `held`: the steps the human must take: `HoldGate`.
