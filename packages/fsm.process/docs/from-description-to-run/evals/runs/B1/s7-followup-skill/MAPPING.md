# MAPPING: Follow-up (an agent skill)

Two processes: `FollowUp` (the session's run) and its child `Lane` (one repository, one child per repository). The session is the **coordinator**; the lanes and reviewers are its subagents.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | `FollowUp/Collect` (prompt, first line); each later prompt names the one document its step applies | agent work |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list" | start parameters `rootTicket`, `issues`; `FollowUp/Collect` | agent work |
| "it is open; it has no live claim; it is not a duplicate" | `FollowUp/Collect` (`setAside` with its reason) | agent work, checked |
| "Group the issues by repository. Order the repositories by layer" | `FollowUp/Collect` (`repositories`, `layer`) | agent work |
| "bugs before features; an issue that another one builds on …; by issue number" | `FollowUp/Collect` (prompt; departure 1 in `RESULT.md`) | agent work |
| "attach it with `add_repo` …, clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `FollowUp/Prepare` (`prepared`) | agent work, one checklist per repository |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad" | `FollowUp/Brief` (`lane-brief.md`, handed to each lane as `laneBrief`) | agent work |
| "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `FollowUp/Brief` (`lanes`), the spawn parameters of `FollowUp/Lanes` | agent work, spawn |
| "Split a lane of more than about seven issues into sequential batches … The last batch owns the release" | `FollowUp/Brief` (`batch`, checked against `batchSize`); `Lane/Next` shows `Work` its batch's issues only (`batchIssues`), turns to the release after the last batch | agent work, a decision |
| "Start one background lane per repository, all at once" | `FollowUp/Lanes`, child `Lane` | per-item children, a join |
| "the session claims each issue" | `Lane/Claim` | agent work |
| "A lane is one subagent working one repository's issues strictly in sequence" | `Lane/Next`, `Lane/Work` | a decision, agent work per item |
| (engine) the lane's lists start empty | `Lane/Open` | code |
| "A lane restarts that branch from `origin/main` only after its previous pull request has merged"; "`--force-with-lease`; where that push is refused, the lane merges the previous … squashed head" | `Lane/Work` (prompt, from `previousPr`) | agent work |
| "Ask the human for another branch name before starting the rest of that lane" | `Lane/Next` (`branchBlocked`), `Lane/Branch` | a decision, a person's form |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Work`, `Lane/VersionPr` (`handedBack`: `pr`, `headSha`, `ci` green; the repository and the ticket are `repo` and `item`) | agent work, checked |
| "Name the risk the change carries" | `Lane/NameRisk` | agent work |
| "Launch one fresh reviewer … ask the reviewer to try to break it" | `Lane/Review` | agent work |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Lane/Review` (`reviewFrom`, `records`) | agent work |
| "Judge every finding yourself, by the rubric" (class d; not evidence; fails open) | `Lane/Judge` | agent work, checked |
| "Ask the reviewer to reproduce the fix through the shipped dependencies" | `Lane/Judge` (`reproduce`) back to `Lane/Review` | a loop |
| "Send the verdict to the lane: each finding …; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Lane/Judge` (`verdict.md`, tied to its pull request and head), read by `Lane/Fix`; the rows and gate lines of every pass kept in `fixRecords` | agent work, checked |
| "merge after a fix, re-verify after a critical fix" | `Lane/Fix` | agent work, checked |
| (engine) the record of all passes, for "the lane posts the record" | `Lane/Landing` (`record.md`, from `fixRecords`), read by `Lane/Merge`, `Lane/MergeVersion` | code |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Merge`, then `Lane/Next` | agent work |
| "so lower layers merge and release first" | `Lane/Landing`, `Lane/Hold` (`lowerLanes`, `looks`) | a decision, a bounded wait |
| "A lane's last step hands back its repository's version pull request" | `Lane/VersionPr` | agent work |
| "Run the gate on it like any other pull request" | `Lane/Gate`, entered from `Work` and `VersionPr`, `kind` telling them apart | a shared composite |
| "You merge it" | `Lane/MergeVersion` (role coordinator) | agent work |
| "then wait for the `publish` job"; "Confirm the new versions with `npm view`. A green job is not proof" | `Lane/ConfirmPublish` | agent work, checked |
| "A brand-new package: … Leave the version pull request … open" | `Lane/Landing` (`brandNew`), `Lane/DraftWaiting` | a decision, agent work |
| "A 404 for a package that already exists …: Comment the `npm trust github …` commands and 're-run the failed publish job'" | `Lane/ConfirmPublish` (`trustMissing`), `Lane/DraftWaiting` | agent work |
| "or left open with `Waiting on human` on its issue"; "with the exact steps the human must take" | `Lane/DraftWaiting` (written, checked), `Lane/PostWaiting` (posted) | agent work |
| (engine) the comment itself failed | `Lane/Unposted` | code |
| (engine) the child's result for the parent | `Lane/Settle`, `FollowUp/Gather` | code |
| "a `Progress:` comment with the table below, and `Waiting on human:` lines" | `FollowUp/Progress` (composed), `FollowUp/Checkpoint` (posted) | code, agent work |
| "Write a handoff note … only when the issues can't hold what is left" | `FollowUp/Note` | agent work |
| "commit it in the session's root pull request" | `FollowUp/CommitNote` | agent work |
| "comment one line on the root ticket linking the note"; "label the ticket `ready-for-human`. A Wayfinder ticket …" | `FollowUp/Closing`, `FollowUp/UpdateTicket` | a decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `FollowUp/Report` (`report.md`) | code |
| (engine) a handoff step failed after the work is done | `FollowUp/HandoffMissed` | code |

## Sentences moved, narrowed or left out

| source | where |
| --- | --- |
| "**you** run [the gate] for every pull request, because lanes have no Agent tool"; "the coordinator judges" | the gate is the coordinator's work (roles in `Lane/Gate`), but it sits in the child: it runs on every handback while the other lanes go on; in the parent it would run after a join, each lane waiting for the slowest |
| "the gate … for every pull request" and "the lane posts the record, merges" | the lane merges an issue's pull request (`Merge`), the coordinator the version pull request (`MergeVersion`): the source's own split |
| "This skill repeats none of them" | the prompts name the document and its rule, not its content; the four and `docs/projects.md`, `docs/process/handoffs.md` are under `projectRoot`, the two briefs under `skillFolder` |
| "**CI flakes.** Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit. If the same flake fails on `main` …" | prompts of `Work`, `VersionPr`, `Fix`; `ConfirmPublish` for the publish job; filed ones in `filed` |
| "**Problems outside an issue's scope** … become new issues …, after a duplicate check. They never ride along" | prompts of `Work`, `VersionPr`, `Fix` (a lane's), `Judge` (a reviewer's); listed in `filed` |
| "give each its own ports (port 0)"; "stop only processes you started yourself" | the `Lane` process's description, prompts of `Work`, `VersionPr`, `Fix`, `Review` |
| "reviewers work in their own scratch clones" | prompt of `Review` |
| "subagents return their findings as text in their final message" | the agents' output variables (`findings`, `obstacle`, `newIssues`) |
| "**Waiting.** Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit" | prompts of `Work`, `VersionPr`, `Fix`, `ConfirmPublish` |
| "`docs/process/prevention.md` requires tests first" | prompts of `Work` and `Fix` |
| "in the background" (lanes, reviewers) | out of scope: the engine runs children and agents beside each other itself |
| "disable-model-invocation: true" | out of scope: the source's own runtime |
| "In the cloud, attach it with `add_repo`" | prompt of `Prepare`: where the session has no `add_repo`, the local checkout or a clone |

## Required contents

| list | carried by |
| --- | --- |
| the handback: repository, pull request, head SHA, ticket | `repo`, `pr`, `headSha`, `item` |
| the verdict: finding, severity, reason; record row, gate line; decision | `verdict.md`, `judged` (`Judge`'s prompt and rules: each fix's `record` and `gate` stand in the file) |
| the posted record: the row and gate line "for each fix" | `fixRecords` (every pass of the pull request), `record.md` |
| the note: table; gate findings fixed; issues filed; numbered Waiting on human list | `results.json` (`merged`, `release`, `fixed`, `filed`, `waiting`) read by `Note`; its four headings checked |
| the report: "the same", blocked first | `report.md`, composed by `Report` from the same results |
| per-issue notes: "the risk to watch, or 'first publish needed'" | `note` in `lanes`, read by `Work` and `NameRisk` |

## Done when, otherwise, loops

| source | rule or route |
| --- | --- |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `collected`: none twice, none missing of `issues`, each `setAside` with a reason; else `revise` |
| every issue set aside | `nothingToDo` to `Report`, end `nothingToDo` |
| "Done when every lane is running and none of their issues overlap" | `briefed`: one lane per repository, its issues exactly those collected; `Lanes` starts them all |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human`" | `merged` (`recordUrl`, `issueState` closed), or `issueLeft`, `versionLeft` |
| "critical finding is still open after three passes" | `pass` against `maxPasses` (3 review passes in all): `criticalOpen` to `DraftWaiting` |
| the loop `Judge`, `Fix`, `Review` | bounded by `maxPasses`; `reproduce` once per head (`reproducedFor`) |
| (engine) the loop `Landing`, `Hold` | bounded by `maxLooks`, counted in `looks` per pull request (1440 looks, one every twenty seconds: eight hours); then `lowerLate` to `DraftWaiting`, the pull request left open with its steps |
| an open pull request with issues left | `branchBlocked` to `Branch`; the same branch named again is asked again (`reask`, unbounded: the human may decline) |
| an open pull request, no issue left | the release goes on: the version pull request has its own branch |
| the human declines or lets the branch question expire | `noBranch` to `Settle`: the rest of the lane goes into `waiting` ("The lane then stops for that repository"); when an earlier issue merged, so does the release, as `<repo> version packages` with its steps from `releaseNotes` |
| someone else took the claim since step 1 | `taken`: into `setAside`, the next issue |
| the lane is stuck; an agent fails or its output fails the check three times (twice after an outside effect) | `stuck`, `checkFailed`, `failed` to `DraftWaiting`: each issue ends "merged and closed, or waiting on human" |
| the merge is refused (`expectedHeadSha` moved) | `mergeRefused` to `DraftWaiting` |
| the merged issues need no release; nothing merged | `nothingToRelease`; `nothingMerged`: to `Settle` |
| npm does not serve a version for another reason | `publishFailed` to `DraftWaiting` |
| a lane crashes | `childFailed` to `Gather`: the lane is listed as waiting on the human, the other results kept |
| no root ticket (a list of issues) | `noTicket`: no checkpoint, no label; the note and the report stay |
| `Collect`, `Prepare` or `Brief` fails | `failed`, `checkFailed` ends: no issue was claimed yet |

## Two sentences deciding one case differently

| sentences | order chosen |
| --- | --- |
| "Start one background lane per repository, all at once" / "so lower layers merge and release first" | all lanes start and work at once; a lane's first landing waits (`Landing`, `Hold`) until every lane of a lower layer has settled, released or not, for at most `maxLooks` looks; then the human lands it |
| "merge after a fix" / "you run [the gate] for every pull request" | a fix of a non-critical finding is merged without a new review: the source reserves re-verification for a critical fix |
| "closes the issue and starts its next issue" / "The lane then stops for that repository and hands back" | the second when its pull request stays open, until the human names another branch |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run; out of run at `waitingOnHuman`: takes the listed steps) | `Branch`, `Report` | `branchNamed`, `noBranch` |
| coordinator (the session) | `Collect`, `Prepare`, `Brief`, `Lanes`, `Checkpoint`, `Note`, `CommitNote`, `UpdateTicket`, `Claim`, `NameRisk`, `Judge`, `MergeVersion`, `ConfirmPublish`, `DraftWaiting`, `PostWaiting`, `Report` | `collected`, `nothingToDo` (`Collect`), `prepared`, `briefed`, `checkpointed`, `noteWritten`, `noteNotNeeded`, `committed`, `updated`, `claimed`, `taken`, `riskNamed`, `merge`, `mergeAfterFix`, `reverify`, `reproduce`, `needsHuman`, `versionMerged`, `mergeRefused` (`MergeVersion`), `drafted`, `issueLeft` (`PostWaiting`), `versionLeft` (`PostWaiting`) |
| lane | `Work`, `VersionPr`, `Fix`, `Merge` | `handedBack`, `stuck`, `nothingToRelease`, `fixedToMerge`, `fixedToReverify`, `merged`, `mergeRefused` (`Merge`) |
| reviewer | `Review` | `reviewed` |
| (check) | every agent state; `Branch` | `revise`, `checkFailed`, `reask`, `criticalOpen`, `released`, `trustMissing`, `publishFailed` |
| (decision) | `Next`, `Landing`, `Progress`, `Closing`, `HandoffMissed`, `Unposted`, `Settle`, `Report` | `branchBlocked`, `issueTurn`, `releaseTurn`, `nothingMerged`, `brandNew`, `lowerLate`, `notYet`, `issueLands`, `versionLands`, `toTicket`, `noTicket`, `ticketTurn`, `ticketDone`, `missed`, `issueLeft` (`Unposted`), `versionLeft` (`Unposted`), `waiting`, `landed`, `waitingOnHuman`, `nothingToDo` (`Report`) |
| (handler) | `Open`, `Gather` | `opened`, `gathered` |
| (join) | `Lanes` | `settled` |
| (clock) | `Hold` | `lookAgain` |

Outside systems: the trackers and code hosts (`gh`), npm (`npm view`), CI and the publish job; all reached by the agents' `Bash`, always naming the repository.

## Goals

- `FollowUp`'s outcome "every issue is merged and closed, waits on the human with the exact steps to take, or was set aside with a reason": `Collect` (set aside), `Lanes` with `Lane` (merged or waiting). "`report.md` says which, leading with what is blocked on the human": `Gather`, `Progress`, `Report`. At `landed`: nothing waits. At `waitingOnHuman`: something waits, or a handoff step is left to do by hand (`HandoffMissed`). At `nothingToDo`: every named issue was set aside. At `checkFailed` and `failed`: the preparation did not finish, no issue was claimed.
- `Lane`'s outcome "each issue is merged and closed": `Claim`, `Work`, `Gate`, `Landing`, `Merge`; "waits on the human with exact steps": `DraftWaiting`, `PostWaiting`, `Unposted`, `Branch`; "was found claimed by someone else": `Claim`; "the repository is released, or its release waits": `VersionPr`, `Gate`, `MergeVersion`, `ConfirmPublish`. Both ends `landed` and `waiting` write `settled/<id>.json` (`Settle`).
- `Gate`'s outcome "the coordinator's decision": `NameRisk`, `Review`, `Judge`; "every finding asked to fix is fixed": `Fix`.
- Actions: "the session claims": `Claim`, coordinator; "one fresh reviewer": `Review`, reviewer, a new agent call per pass; "problems outside the scope become new issues": `Work`, `VersionPr`, `Fix` (lane), `Judge` (coordinator); "checkpoint the root ticket": `Checkpoint`, coordinator; "comment, label": `UpdateTicket`, coordinator; "commit the note": `CommitNote`, coordinator.
