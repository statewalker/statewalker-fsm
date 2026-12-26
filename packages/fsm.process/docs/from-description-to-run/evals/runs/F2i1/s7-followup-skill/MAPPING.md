# MAPPING: the follow-up skill as `Followup` and `Lane`

Source: `source.md` of s7 (the skill `followup`). `Followup` is the session's procedure; `Lane` is one repository's lane, one child per repository.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | start parameter `request` | the run's input |
| "Read those four before step 1" | `Followup/Collect` (its prompt; `processDocs` says where) | agent work |
| "For each issue, check three things: it is open; it has no live claim; it is not a duplicate" | `Followup/Collect` | agent work, checked, bounded |
| "Group the issues by repository. Order the repositories by layer" and "bugs before features; …; by issue number" | `Followup/Collect` (order in its prompt; layer order in its rule) | agent work |
| "In the cloud, attach it with `add_repo` … List its deferred bugs. Note its release mechanics" | `Followup/Prepare` | agent work, every repository in one record |
| "Lanes get one branch name per repository: the session branch" | `Followup/Prepare` (`branch`), `Lane/Start` (`workBranch`) | data |
| "Write the lane brief from LANE-BRIEF.md" and "its ordered issues and any per-issue notes" | `Followup/Brief` | agent work |
| "Start one background lane per repository, all at once" | `Followup/Lanes`, child `Lane` | per-item children, a join |
| (engine) the lane's counts and lists | `Lane/Start` | data |
| "working one repository's issues strictly in sequence" | `Lane/NextStep` | a decision over `queue` and `position` |
| "the session claims each issue"; "requires tests first"; "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/WorkIssue` | agent work (lane) |
| "Launch one fresh reviewer … ask the reviewer to try to break it"; "A re-verification pass reviews only the fix diff" | `Lane/Review` | agent work (reviewer) |
| "Judge every finding yourself, by the rubric" and "Send the verdict to the lane" | `Lane/Judge` | agent work (session), its rules checked |
| "Ask the reviewer to reproduce the fix through the shipped dependencies" | `Lane/Judge` `evidenceNeeded`, back to `Lane/Review` | a loop, once per head commit |
| "merge after a fix, re-verify after a critical fix (at most three passes)" | `Lane/Fix` | agent work (lane) |
| (engine) "Run the gate on it like any other pull request": one gate for both kinds | `Lane/Accepted` | a decision on `kind` |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Merge` | agent work (lane) |
| "A lane's last step hands back its repository's version pull request" | `Lane/HandVersion` | agent work (lane) |
| "A brand-new package: a human must publish its first version … Leave the version pull request … open" | `Lane/Accepted` `firstPublish`, `Lane/Park` | a decision, then the comment |
| "so lower layers merge and release first" (owner's answer 1) | `Lane/LowerLayers`, `Lane/AwaitLower` | a decision, an agent waiting |
| "You merge it" | `Lane/MergeVersion` | agent work (session) |
| "then wait for the `publish` job on the merge commit"; "A 404 for a package that already exists" | `Lane/WatchPublish` | agent work (session) |
| "Confirm the new versions with `npm view`. A green job is not proof" | `Lane/ConfirmNpm` | agent work (session) |
| "left open with `Waiting on human` on its issue"; "Comment `Waiting on human: first publish of <package>`"; "Comment the `npm trust github …` commands" | `Lane/Park` | agent work (session) |
| "A pull request left open blocks the branch" | `Lane/BranchLeft` | a decision |
| "Ask the human for another branch name before starting the rest of that lane" | `Lane/AskBranch` | a person's step |
| "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check" | `Lane/FileOutside` (a reviewer's, owner's answer 10); `Lane/WorkIssue` (a lane's own) | agent work |
| (engine) a lane whose agent fails leaves its rest to the human | `Lane/LaneStopped` | data |
| (engine) the lane's result for the hand-off | `Lane/LaneResult`, `Followup/Gather` | writes |
| "Checkpoint the root ticket first: a `Progress:` comment" | `Followup/Checkpoint` | agent work |
| "Write a handoff note … only when the issues can't hold what is left" | `Followup/Checkpoint` (judges), `Followup/Note` (writes) | agent work |
| "comment one line on the root ticket linking the note"; "label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `Followup/TicketLeft`, `Followup/MarkTicket` | a decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `Followup/Report` (`report.md`) | a write |

## Moved, narrowed or left out

| source | where, why |
| --- | --- |
| "The gate is the merge gate, which you run for every pull request" | the gate's states sit in the child `Lane`, played by the roles session and reviewer: every handback is gated as it arrives and no lane waits for another's gate (owner's answer 2); a gate in the parent after the join would hold every lane for the slowest |
| "Split a lane of more than about seven issues into sequential batches" | not drawn: `Lane/WorkIssue` is a fresh agent per issue, so no context holds the lane; the lane's last step owns the release (owner's answer 8) |
| "Start one background lane per repository, all at once" against "lower layers merge and release first" | both: lanes start together, a release waits only for lower releases it depends on (`Lane/LowerLayers`); a merge whose CI needs one waits in the prompt of `Lane/WorkIssue` (owner's answer 1) |
| "restarts that branch from `origin/main` only after its previous pull request has merged"; `--force-with-lease` | the prompt of `Lane/WorkIssue`; the order is the chart's (`Merge` before the next issue, `BranchLeft` over an open one) |
| "CI flakes. Re-run only the failed jobs …" | the prompts of `Lane/WorkIssue`, `Lane/Fix`, `Lane/WatchPublish` |
| "Shared container" (port 0, own clones, stop only own processes) | the prompts of `Lane/WorkIssue`, `Lane/Review`, and `Followup/Brief` |
| "subagents return their findings as text in their final message" | the engine's outputs carry them |
| "Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit" | the prompts that wait |
| "A test that exercises the code without the production path … is not evidence" | the prompts of `Lane/Judge`, `Lane/WorkIssue`, `Lane/Fix`; once per head as `evidenceNeeded` |
| "Workers launched in the background", "the scratchpad" | out of scope: the source's own runtime; the lane brief is `lane-brief.md` |
| a defect found by the publish job | `Lane/WatchPublish` `defectFiled`: queued as an issue of the lane, at most two, then the human (owner's answer 7; the bound is assumed) |

## Required contents

| list | carried by |
| --- | --- |
| lane's prompt: "its repository, its checkout, its ordered issues and any per-issue notes" | `laneOrders`, the parameters of `Lane`; `NextStep` gives the issues one by one |
| handback: repository, pull request, head SHA, ticket, green CI | `Lane/WorkIssue` outputs, checked by `handedBack` |
| verdict: "each finding with its judged severity and reason; … the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Lane/Judge` `judged`, `record`, its event |
| note: table, gate findings fixed, issues filed, numbered waiting list | `results.md` (`Gather`) and the headings `Note` is checked for |

## Done when

| source | check |
| --- | --- |
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | rule `collected` of `Collect` |
| "every lane is running and none of their issues overlap" | rule `collected` (one lane per repository, an issue once); `Lanes` spawns them all |
| "merged with its record posted, or left open with `Waiting on human` on its issue" | rules `merged` (`Merge`), `issueParked` (`Park`) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no issue to work | `Collect` `allAside` to `Gather`: the hand-off still reports what was set aside |
| an agent's output breaks its form | `revise` back to the same state, `checkFailed` after three calls (two for a state whose work is an effect: it re-reads and corrects the record) |
| critical fix | `Judge` `fixThenVerify`, `Fix` `fixedForVerify`, `Review` `reviewed` (loop, at most `maxPasses`, three; the passes count the re-verifications after a fix, owner's answer 9); then `waitingOnHuman` |
| fixes below critical | `Judge` `fixThenMerge`, `Fix` `fixedForMerge` |
| nothing to fix | `Judge` `accepted` |
| an issue waits on human | `Park` `issueParked`; an open pull request with issues left: `branchBlocked` to `AskBranch`; else `branchFree` |
| another branch name; none given (decline) | `named`; `noBranch`: the rest waits on human, what is merged is still released (owner's answer 5) |
| the blocked branch's own name, a name of spaces | asked again (loop, unbounded: the human may decline) |
| a release waits on human | `firstPublish`, `lowerStuck`, `trustMissing`, `jobFailed`, `notServed` to `Park` `versionParked` |
| no version pull request | `HandVersion` `noVersion` |
| a lane's agent fails, or its check | `failed`, `checkFailed` to `LaneStopped` `brokenOff`; `Lane` ends `stopped`, the other lanes go on |
| a lane crashes | `childFailed` end of `Followup` |
| `Collect`, `Prepare` or `Brief` fails | `failed`, `checkFailed` ends: nothing was started |
| `Checkpoint`, `Note` or `MarkTicket` fails | on to `Report`, which says what did not reach the root ticket |
| the end | `resolved`: nothing left; `waitingOnHuman`: the report opens with the human's steps |

## Outside resources

| resource | parameter |
| --- | --- |
| trackers and repositories | `request`, then each lane's `repo`, `checkout` |
| the process documents | `processDocs` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `laneBriefTemplate`, `reviewerBrief` |
| npm | the package names in `releasing` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `Followup`; out of run after `waitingOnHuman`) | `AskBranch` | `named`, `noBranch` |
| session | `Collect`, `Prepare`, `Brief`, `Checkpoint`, `Note`, `MarkTicket`, `Judge`, `AwaitLower`, `MergeVersion`, `WatchPublish`, `ConfirmNpm`, `Park`, `FileOutside` | `collected`, `allAside`, `prepared`, `briefed`, `issuesHold`, `noteNeeded`, `noted`, `marked`, `accepted`, `fixThenMerge`, `fixThenVerify`, `evidenceNeeded`, `waitingOnHuman` (`Judge`), `lowerServed`, `lowerStuck`, `versionMerged`, `jobGreen`, `trustMissing`, `defectFiled`, `jobFailed`, `served`, `notServed`, `issueParked`, `versionParked`, `outsideFiled` |
| lane | `WorkIssue`, `Fix`, `Merge`, `HandVersion` | `handedBack`, `waitingOnHuman` (`WorkIssue`), `fixedForMerge`, `fixedForVerify`, `merged`, `versionReady`, `noVersion` |
| reviewer | `Review` | `reviewed` |
| (decision) | `NextStep`, `Accepted`, `LowerLayers`, `BranchLeft`, `TicketLeft`, `Report`, `LaneResult` | `issueReady`, `releaseDue`, `outsideToFile`, `laneDone`, `issueAccepted`, `firstPublish`, `versionAccepted`, `lowerFirst`, `independent`, `branchBlocked`, `branchFree`, `ticketOpen`, `nothingToMark`, `resolved`, `waitingOnHuman` (`Report`), `finished`, `stopped` |
| (handler) | `Start`, `LaneStopped`, `Gather` | `begun`, `brokenOff`, `gathered` |
| (join) | `Lanes` | `settled` |

## Goals

- `Followup`'s outcome "every issue is merged and closed, or waiting on human with the exact steps" (`resolved`, `waitingOnHuman`): `Lanes` and `Lane` (each issue's status and steps in `lanes/<key>.json`), `Gather` (the table and the list). "each repository with merged work is released, or its release waits on human" (`resolved`, `waitingOnHuman`): `Lanes`. "report.md tells the human so" (`resolved`, `waitingOnHuman`): `Report`. Engine ends: `failed` and `checkFailed` (`Collect`, `Prepare`, `Brief`: no lane was started), `childFailed` (`Lanes`: a lane crashed).
- `Lane`'s outcome "merged and closed or waiting on human with its steps": `Merge`, `Park`, `AskBranch`, `LaneStopped`; "the merged work is released or its release waits on human": `HandVersion`, `MergeVersion`, `WatchPublish`, `ConfirmNpm`, `Park`; "lanes/<key>.json says so": `LaneResult`.
- Actions the source assigns: claim an issue (`WorkIssue`, lane, in the session's name); run the gate (`Review`, reviewer; `Judge`, session); post the record, merge, close (`Merge`, lane); merge the version pull request (`MergeVersion`, session); file problems (`WorkIssue`, lane; `FileOutside`, session); checkpoint, note, link, label (`Checkpoint`, `Note`, `MarkTicket`, session).
