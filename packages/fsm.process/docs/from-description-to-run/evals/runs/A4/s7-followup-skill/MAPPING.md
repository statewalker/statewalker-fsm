# MAPPING: follow-up skill → `Followup`, `Lane`, `Gate`

Three processes. `Followup` is the session (collect, prepare, lanes, release, hand off); it spawns one `Lane` per repository; `Lane` and `Followup` both spawn `Gate`, the merge gate every pull request passes, the version pull requests included.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | `Followup/Collect` | first instruction of its prompt; the four documents are read from the parameter `homeRepository` |
| "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | start parameter `request`, read in `Collect` | parameter |
| "it is open; it has no live claim; it is not a duplicate" | `Collect` | agent work: `issues`, or `setAside` with the reason |
| "Group the issues by repository. Order the repositories by layer … Within a repository, order the issues" (1 to 3) | `Collect` (`layer`, `order` per issue), checked by its rule; `Prepare`'s rule builds `lanes` sorted by layer | agent work and check |
| "In the cloud, attach it with `add_repo` … clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `Prepare` | agent work, one entry per repository (one state's checklist) |
| "Lanes get one branch name per repository: the session branch. A lane restarts that branch … only after … merged"; "`--force-with-lease`; where that push is refused …" | parameter `sessionBranch`; `lane-brief.md` (`Brief`), `Lane/FixIssue` prompt | order of a step's work |
| "A pull request left open blocks the branch … The lane then stops" | `Lane/RecordWaiting` | decision (`branchBlocked`) |
| "Ask the human for another branch name before starting the rest of that lane" | `Lane/AskBranch` | a person's form; a loop through a person |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad" | `Brief` | composed file `lane-brief.md`, from the parameter `laneBrief` |
| "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Lanes` | per-item work, parallel: spawns `Lane` with `repository`, `checkout`, `issues` (with `note`) |
| (engine) one issue at a time, "strictly in sequence" | `Lane/OpenLane`, `Lane/PickIssue` | start of the record; decision |
| "claim, fix"; "requires tests first"; "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/FixIssue` | agent work (lane), its rule checking hash, checks, tests |
| "Run the gate on every handback" | `Lane/RunGate`, `Release/GateVersion` | spawn of `Gate` |
| (engine) the gate's record starts at pass 1 | `Gate/OpenGate` | handler |
| "Launch one fresh reviewer … Name the risk … ask the reviewer to try to break it"; "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Gate/Review` | agent work (reviewer); `reviewedSha` and `records` are its inputs |
| "Judge every finding yourself, by the rubric" (three rules) | `Gate/Judge` | agent work (coordinator); its rules check class d, fail-open severity and the reproduction |
| "Ask the reviewer to reproduce the fix through the shipped dependencies" | `Gate/Judge` `reproduce` back to `Gate/Review` | loop, once per pass |
| "Send the verdict to the lane: each finding with its judged severity and reason; … the exact record row and the `<!-- gate: ... -->` line; and the decision" | `verdicts`, `gateLine` and the event of `Gate/Judge`, read by `Gate/FixFindings`, then `gate.json` | data |
| "merge after a fix, re-verify after a critical fix" | `Gate/FixFindings` | agent work (lane): `fixed`, `criticalFixed` |
| (engine) the gate's record handed back | `Gate/PublishGate`, `Lane/Verdict`, `Release/VersionVerdict` | composed file and decision |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/MergePr`, then `PickIssue` | agent work (lane) |
| "left open with `Waiting on human` on its issue" | `Lane/MarkWaiting`, `Lane/RecordWaiting` | agent work (lane), decision |
| "A lane's last step hands back its repository's version pull request" | `Lane/FindVersionPr`, `Lane/PublishLane` | agent work (lane), composed file |
| (engine) the lanes' records joined, in layer order | `Gather` | composed file `lanes.json` |
| "so lower layers merge and release first" | composite `Release`, `Release/PickRelease` | one release after another, by layer |
| "You merge it" | `Release/MergeVersion` | agent work (coordinator) |
| "wait for the `publish` job on the merge commit, using a background until-loop"; "Confirm the new versions with `npm view`. A green job is not proof" | `Release/ConfirmVersions` | agent work; the rule compares `served` with the packages |
| "A brand-new package … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `VersionVerdict` (`firstPublishDue`), `Release/CommentWaiting` | decision, agent work |
| "A 404 for a package that already exists … Comment the `npm trust github …` commands and "re-run the failed publish job"" | `ConfirmVersions` (`trustMissing`), `CommentWaiting` | agent work, its rule checking both texts |
| (engine) the release's result | `Release/RecordRelease` | handler |
| "become new issues in the project's own tracker, after a duplicate check"; "file the flake in the project's tracker" | composite `HandOff`: `HandOff/Tally`, `HandOff/FileIssues` | decision, agent work |
| "a table of issue → pull request → release; the gate findings …; every issue filed …; the numbered Waiting on human list" | `HandOff/Summarize` | composed files `progress.md`, `handoff.md` |
| "Checkpoint the root ticket first: a `Progress:` comment … and `Waiting on human:` lines" | `HandOff/Checkpoint` | agent work |
| "Write a handoff note … only when the issues can't hold what is left … and commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `HandOff/WriteNote` | agent work |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket … comment … instead" | `HandOff/CloseOut`, `HandOff/FlagTicket` | decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `HandOff/Report` | composed file `report.md` |

## Moved, narrowed or left out

| source | where, and why |
| --- | --- |
| "The gate is the merge gate, which **you** run for every pull request, because lanes have no Agent tool" | the gate is `Gate`, spawned inside the lane's process and not after a join in the root: a join would hold every lane until the slowest hands back. The separation the source wants stays: `Review` is a fresh reviewer, `Judge` the coordinator's call, neither the lane's |
| "Ask the human for another branch name" | in the lane's process for the same reason: the other lanes go on meanwhile |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release" | held by the shape: every issue is its own agent call with a fresh context (a batch of one), and the release belongs to the lane's last step, after its last issue. No threshold is left to check |
| "Launch … in the background", "Pollers in the foreground hit the 10-minute limit" | the engine runs lanes and calls side by side; the poller rule is in the prompts that wait (`FixIssue`, `FixFindings`, `FindVersionPr`, `ConfirmVersions`) and in `lane-brief.md` |
| "CI flakes" | `lane-brief.md`, `FixIssue`, `FixFindings`, `ConfirmVersions` prompts; the filing in `FileIssues` |
| "Shared container" (ports, scratch clones, own processes, findings as text) | `lane-brief.md`, `Review` prompt; findings are outputs |
| "attach it with `add_repo`" | `Prepare` prompt uses it where the tool exists, else `gh repo clone` |
| "The procedure is the standard one; this skill is how …" | context of the root's description |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| "bugs before features" and "an issue that another one builds on before that other one", for a bug building on a feature | the source numbers them: 1 before 2. A bug goes first even then (`cases.json`, `Collect`) |
| "Order the repositories by layer … so lower layers merge and release first" and "Start one background lane per repository, all at once" | lanes run at once (the more specific), releases go one after another by layer |
| "Run the gate on it like any other pull request. Then: You merge it" and "A brand-new package: … Leave the version pull request … open" | the gate runs, then a new package keeps it open (`cases.json`, `VersionVerdict`) |

## Done when, otherwise, loops

| source or row | rule or route |
| --- | --- |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` `collected`: each of `found` once in `issues` or `setAside`, reasons given, order checked |
| "Done when every lane is running and none of their issues overlap" | `lanes` is built by repository from issues that occur once |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `MergePr` `merged`; `MarkWaiting` `marked` |
| every issue set aside | `nothingOpen`, straight to `HandOff` |
| an agent's output fails its check | `revise`, then `checkFailed` after its rounds; `failed` when it could not work |
| `Collect` or `Prepare` fails | ends `checkFailed`, `failed`: nothing was changed outside |
| any later step fails | the issue or release is left waiting on the human with what is known; the hand-off goes on |
| an unusable branch name | `reask` of `AskBranch` |
| no other branch given | `branchRefused`: the rest of the lane waits on the human |
| a repository that cannot be prepared | `problem`, listed under Waiting on human |
| critical fix | `criticalFixed` back to `Review`, at most `maxPasses` (3) passes, then `passesSpent` |

## Outside resources

| resource | carried by |
| --- | --- |
| the session's root repository with the process documents | parameter `homeRepository`; fake `fixtures/repos/plan` |
| the trackers, pull requests and checks | `gh`; fake `fixtures/bin/gh` |
| npm | `npm view`; fake `fixtures/bin/npm` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | parameters `laneBrief`, `reviewerBrief`, short versions from what the source says of them |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `Followup`) | `AskBranch`, `Report` | `branchNamed`, `branchRefused` |
| coordinator | `Collect`, `Prepare`, `Brief`, `Lanes`, `RunGate`, `Verdict`, `Gather`, `Judge`, `GateVersion`, `VersionVerdict`, `MergeVersion`, `ConfirmVersions`, `CommentWaiting`, `FileIssues`, `Summarize`, `Checkpoint`, `WriteNote`, `FlagTicket` | `collected`, `reproduce`, `criticalFound`, `fixesNeeded`, `noFixNeeded`, `needsHuman`, `versionMerged`, `humanTold`, `problemsFiled`, `checkpointed`, `noteLinked`, `noteNotNeeded`, `flagged` |
| lane | `FixIssue`, `FixFindings`, `MergePr`, `MarkWaiting`, `FindVersionPr` | `handedBack`, `blocked`, `merged`, `marked`, `versionFound`, `nothingToRelease` |
| reviewer | `Review` | `reviewed` |
| next session (out of run: `waitingOnHuman`) | | |
| (check) | `Collect`, `Prepare`, `Judge`, `FixFindings`, `ConfirmVersions` | `nothingOpen`, `prepared`, `passesSpent`, `criticalFixed`, `fixed`, `versionsServed`, `trustMissing`, `notServed`, `revise`, `reask`, `checkFailed` |
| (decision) | `PickIssue`, `Verdict`, `RecordWaiting`, `PublishGate`, `PickRelease`, `VersionVerdict`, `Tally`, `Summarize`, `CloseOut`, `Report` | `picked`, `laneDone`, `mergeDue`, `leftOpen`, `branchBlocked`, `branchUsable`, `lastIssue`, `cleared`, `waiting`, `notCleared`, `releasePicked`, `allHandled`, `firstPublishDue`, `versionMergeDue`, `versionLeftOpen`, `problemsFound`, `noProblems`, `ticketKnown`, `noTicket`, `flagDue`, `noFlagDue`, `resolved`, `waitingOnHuman` |
| (handler) | `Brief`, `Gather`, `OpenLane`, `OpenGate`, `PublishLane`, `RecordRelease` | `briefed`, `gathered`, `opened`, `handedOver`, `releaseRecorded` |
| (join) | `Lanes`, `RunGate`, `GateVersion` | `lanesEnded`, `gated`, `versionGated` |

## Goals

- `Followup`: "every issue is merged and closed" (`resolved`, `waitingOnHuman`): `Lanes` (each `Lane`: `FixIssue`, `MergePr`); "or waits on a human with the exact steps" (`waitingOnHuman`): `MarkWaiting`, `CommentWaiting`, `Prepare`; "or was set aside with its reason" (`resolved`, `waitingOnHuman`): `Collect`; "report.md tells the human" (`resolved`, `waitingOnHuman`): `Report`. Nothing was changed outside: `checkFailed`, `failed` (`Collect`, `Prepare`).
- `Release`: "whether npm serves its versions or what the human must do": `ConfirmVersions`, `CommentWaiting`, `RecordRelease`.
- `HandOff`: "the progress table and the Waiting on human lines" on the root ticket: `Summarize`, `Checkpoint`, `FlagTicket`; "report.md": `Report`.
- `Lane`: "for every issue … merged and closed or waits on a human": `MergePr`, `RecordWaiting`, `AskBranch`; "the problems found": `FixIssue`; "the version pull request": `FindVersionPr`; published by `PublishLane`.
- `Gate`: "the status, the head commit, a record row per judged finding, the gate line, the steps": `Judge`, `FixFindings`, `PublishGate`.
- Actions: claim the issue (`FixIssue`, lane); post the record (`MergePr`, lane; `MergeVersion`, coordinator); findings outside the scope become new issues (`FileIssues`, coordinator); checkpoint the root ticket (`Checkpoint`, coordinator); label it (`FlagTicket`, coordinator); commit the note (`WriteNote`, coordinator).
