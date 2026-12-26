# MAPPING

Source: `source.md`, the agent skill "Follow-up". Root process `Followup`; its children `Lane` (one per repository), `Release` (one per version pull request) and `Gate` (one per pull request, spawned by both).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | `Followup/Collect`: `docsRead` names the four documents, checked | agent work |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | parameter `request`; `Followup/Collect` returns `rootTicket` (empty for a list) and `issues` | a start parameter, agent work |
| "it is open; it has no live claim; it is not a duplicate" | `Followup/Collect`: an issue failing one goes to `setAside` with its reason | agent work, checked |
| "Group the issues by repository. Order the repositories by layer" ; "bugs before features", "an issue that another one builds on before", "by issue number" | `Followup/Collect`: `lanes` with `layer` and `position`; the first two orders are checked by its rule, the issue number is the prompt's | agent work, checked |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | the rules `collected` and `nothingCollected` of `Followup/Collect` | a check |
| "the session claims each issue" | `Followup/Claim` | agent work (its effect: claims on the trackers) |
| "attach it with `add_repo` and `access: "push"`, clone it, and register it"; "List its deferred bugs"; "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`" | `Lane/Prepare`: its tools hold `add_repo`, which only a cloud session has; elsewhere the clone alone serves | agent work |
| "Write the lane brief from LANE-BRIEF.md"; "names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed"" | `Lane/Brief`, `lane-brief.md` | agent work, checked |
| "Start one background lane per repository, all at once"; "Done when every lane is running and none of their issues overlap" | `Followup/Lanes`: one `Lane` child per repository; no overlap: the rule of `Followup/Collect` | parallel per-item work, a join |
| "A lane is one subagent working one repository's issues strictly in sequence" | `Lane/Next` takes the next issue only when the last one is merged or held; `Lane/Fix` works it | a decision, agent work |
| "Split a lane of more than about seven issues into sequential batches"; "The last batch owns the release" | `Lane/Next` (`nextBatch`, parameter `batchSize`, 7) back to `Lane/Brief`; `Lane/VersionPr` after the last batch | a decision |
| "`docs/process/prevention.md` requires tests first" | `Lane/Fix`: `failingTest`; `Gate/ApplyFixes` prompt | agent work, checked |
| "A lane restarts that branch from `origin/main` only after its previous pull request has merged"; "`--force-with-lease`"; "merges the previous pull request's squashed head instead" | the order by the chart (`Lane/Next` `branchBlocked` comes first), the commands by the `Lane/Fix` prompt | a decision, agent work |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Fix` `handedBack`: `pr`, `head`, `issue`, `ci` green | a check |
| "Launch one fresh reviewer in the background"; "Name the risk the change carries, and ask the reviewer to try to break it" | `Gate/Review` (a new agent call per pass), `risk` from the issue's notes, `risksTried` | agent work, checked |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Gate/Review`: `reviewedHead`, `records`, set by `Gate/ApplyFixes` `fixedForReview` | agent work |
| "Judge every finding yourself, by the rubric" (class d; the production path; "upgraded to high when it fails open") | `Gate/Judge` | agent work, checked |
| "is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies" | the rule of `Gate/Review`: `reproduction.path` `direct` goes back to the reviewer with that request | a check |
| "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Gate/Judge` (`findings`, `record`, `decision`), read by `Gate/ApplyFixes` and, with every earlier pass's record kept before it, through `gates/<id>.json`, `Lane/ReadVerdict` | data |
| "merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `Gate/Decide`, `Gate/ApplyFixes` | a decision, agent work |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Land`, then `Lane/Next` | agent work (effects) |
| "left open with `Waiting on human` on its issue" | `Lane/Hold`, `Lane/RecordHeld` | agent work, code |
| "A pull request left open blocks the branch"; "never restart the branch over an open pull request" | `Lane/Hold` looks up the pull request open on the branch (`openPr`), whichever step stopped; `Lane/RecordHeld` sets `blocked` from it, and also when nobody could look | agent work, code |
| "Ask the human for another branch name before starting the rest of that lane" | `Lane/AskBranch` | a person's step |
| "A lane's last step hands back its repository's version pull request" | `Lane/VersionPr`, `Lane/Share` | agent work, code |
| "so lower layers merge and release first" | `Followup/Gather`, `Followup/NextLayer`, `Followup/Releases`: one layer after another | code, a decision, per-item children |
| "Run the gate on it like any other pull request" | `Release/Gate`, `Release/ReadVerdict` | a reused process |
| "A brand-new package: a human must publish its first version … Leave the version pull request that would release it open" | `Release/NewPackages` `firstPublish`, before any merge, to `Release/AskHuman` | a decision, agent work |
| "You merge it, then wait for the `publish` job on the merge commit" | `Release/Merge`, `Release/WaitPublish` | agent work |
| "Confirm the new versions with `npm view`" | `Release/Confirm` | agent work, checked |
| "A 404 for a package that already exists …" | `Release/WaitPublish` `trustMissing` to `Release/AskHuman` | agent work, checked |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Summarise`, `Followup/Compose` (`progress.md`), `Followup/Checkpoint` | code, agent work |
| "Write a handoff note … only when the issues can't hold what is left" | `Followup/WriteNote` | agent work, checked |
| "commit it in the session's root pull request" | `Followup/CommitNote` | agent work (effect) |
| "comment one line on the root ticket linking the note"; "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `Followup/TicketLeft`, `Followup/UpdateTicket` | a decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `Followup/Report`, `report.md` | code |
| "Problems outside an issue's scope … become new issues … after a duplicate check" | a reviewer's: `Gate/Judge` `outOfScope`, `Gate/FileIssues`; a lane's: the `Lane` and `Gate` prompts, `filedByLane` | agent work |
| (engine) first values, serving "for each handback" and "Run the gate on it" | `Gate/Begin`, `Release/Begin` | code |
| (engine) a result passed to the parent, serving "hands back" | `Gate/Share`, `Lane/Share`, `Release/Share`, `Lane/ReadVerdict`, `Release/ReadVerdict` | code |
| (engine) an agent that could not finish, serving "Each one ends merged and closed, or waiting on human" | `Gate/Stopped`, `Gate/Unfiled`, `Lane/StopLane`, `Lane/BlockRelease`, `Release/Stopped` | code |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "The gate is the merge gate, which you run for every pull request, because lanes have no Agent tool to launch a reviewer" | the gate is a child of the lane's process, not of the root after a join: each handback is then gated as it comes, without waiting for the other lanes. Its judging states keep the coordinator's role; no lane agent launches a reviewer |
| "Write the lane brief … into the scratchpad" | `lane-brief.md` in the lane's run folder, one per batch, holding what "each lane's prompt names" |
| "Pollers in the foreground hit the 10-minute limit", "Use a background bash until-loop" | `_system.md` of `Lane`, `Gate`, `Release`; long `agent.timeout`s |
| "CI flakes. Re-run only the failed jobs …" | `_system.md` of `Lane`, `Gate`, `Release` |
| "Shared container" (port 0, scratch clones, "stop only processes you started yourself") | `_system.md` of `Lane` and `Gate`, the `Review` and `CommitNote` prompts |
| "subagents return their findings as text in their final message" | replaced by `review.md`, a declared output |
| "This skill repeats none of them" | the prompts name the documents and do not restate them |
| "`disable-model-invocation: true`", the frontmatter | out of scope: the source's own runtime |
| "docs/projects.md", `handoffs.md`, LANE-BRIEF.md, REVIEWER-BRIEF.md, not given with the source | read at the paths in the parameters `hub` and `skillFolder`; a short fake each in `fixtures/` |
| the human's later steps (a first publish, a trusted publisher, a decision) | out of scope: after the end `waitingOnHuman`; the work goes on in a new run on the same root ticket |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "1. bugs before features" and "2. an issue that another one builds on before that other one", for a bug that builds on a feature | the feature first: the bug cannot be fixed on work that has not landed. In the prompt and the rule of `Collect` |
| "so lower layers merge and release first" and "Start one background lane per repository, all at once", "When the decision is merge, the lane … merges" | issue pull requests merge as their gate clears them; releases go strictly layer by layer |
| "Ends … waiting on human" and "Ask the human for another branch name before starting the rest of that lane" | the held issue ends waiting; the run waits on the form `AskBranch` for the rest of that lane only, while the other lanes go on |
| "When the decision is merge, the lane … merges" and "You merge it", for a version pull request | `Release/Merge` is the coordinator's |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| every issue set aside, or claimed by another session meanwhile | `nothingCollected` (`Collect`), `allTaken` (`Claim`) to `Gather`, then the hand-off; end `nothingToDo` |
| a lane cannot fix an issue | `stuck` to `Hold` |
| the gate leaves a pull request to a human, a critical finding is open after three passes, the gate stops | `humanNeeded`, `outOfPasses` (`Decide`), `stopNoted` (`Stopped`): the gate ends `waiting`, the lane goes to `Hold` |
| the repository refuses a merge | `notMerged` to `Hold` (`Lane`), to `AskHuman` (`Release`) |
| a pull request left open with issues left | `branchBlocked` to `AskBranch`: `branchNamed` goes on; `branchRefused` (a decline) leaves the rest waiting, and what merged is still released |
| nothing merged in a lane, or the repository publishes nothing | `nothingMerged`, `noRelease`: no release |
| a release of a lower layer did not happen | `layerHeldBack`: the higher layers' version pull requests stay open, waiting on a human |
| the publish job fails otherwise; npm does not serve a version | `jobFailed`, `notServed` to `AskHuman` |
| no root ticket (the human gave a list) | `noTicket` (`Compose`), `ticketComplete` (`TicketLeft`): no comment, the report only |
| the issues hold what is left | `noteNotNeeded`: no note |
| part of the hand-off fails after the work is done | on to `Report`, which names the part it could not confirm |
| the first collection or the claims fail | ends `checkFailed`, `failed`: no lane has started |
| a crash of a child's own code | end `childFailed` |
| fix and re-verify | `Decide` `fixNeeded`, `ApplyFixes` `fixedForReview`, `Review` (loop, bounded by `passLimit`, 3) |
| file a problem, then decide | `Decide` `problemsToFile`, `FileIssues` `filed`, or `Unfiled` `noted`, `Decide` (loop, once a pass: the list is emptied) |
| the next issue, the next batch | `Next` `nextIssue`, `nextBatch`, `Brief` `briefed` (loop, bounded by the list) |
| the next layer | `NextLayer` `layerDue`, `Releases` `layerEnded` (loop, bounded by the list) |
| a branch name already used, or blank | `AskBranch` `reask` (loop, unbounded: the human may decline) |
| an agent's output failing its check | `revise` back to the same state (loop, bounded: two or three calls), then `checkFailed` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `Followup`; the end `waitingOnHuman` hands to them, out of run) | `AskBranch` | `branchNamed`, `branchRefused` |
| coordinator | `Collect`, `Claim`, `Lanes`, `Gather`, `NextLayer`, `Releases`, `Summarise`, `Compose`, `Checkpoint`, `WriteNote`, `CommitNote`, `TicketLeft`, `UpdateTicket`, `Report`, `Prepare`, `Brief`, `StopLane`, `Hold`, `BlockRelease`, `Begin`, `Gate`, `Judge`, `Decide`, `FileIssues`, `Unfiled`, `Stopped`, `NewPackages`, `Merge`, `WaitPublish`, `Confirm`, `AskHuman` | `collected`, `nothingCollected`, `claimed`, `allTaken`, `checkpointed`, `noteWritten`, `noteNotNeeded`, `committed`, `ticketUpdated`, `prepared`, `briefed`, `held`, `judged`, `filed`, `merged` (`Merge`), `asked` |
| lane | `Next`, `Fix`, `ReadVerdict`, `Land`, `RecordHeld`, `VersionPr`, `ApplyFixes`, `Share` | `handedBack`, `stuck`, `merged` (`Land`), `versionReady`, `noRelease`, `fixedForMerge`, `fixedForReview` |
| reviewer | `Review` | `reviewed` |
| repository host (assumed: the service that refuses a merge and runs the publish job) | `Land`, `Merge`, `WaitPublish` | `notMerged`, `jobGreen`, `trustMissing`, `jobFailed` |
| npm registry | `Confirm` | `versionsServed`, `notServed` |
| (check) | `Collect`, `Claim`, `Checkpoint`, `WriteNote`, `CommitNote`, `UpdateTicket`, `Prepare`, `Brief`, `Fix`, `Land`, `Hold`, `VersionPr`, `Review`, `Judge`, `FileIssues`, `ApplyFixes`, `Merge`, `WaitPublish`, `Confirm`, `AskHuman`, `NewPackages`, `AskBranch` | `revise`, `checkFailed`, `reask`, `firstPublish`, `knownPackages` |
| (decision) | `NextLayer`, `TicketLeft`, `Next`, `Decide`, `ReadVerdict` | `layerHeldBack`, `layerDue`, `noneToRelease`, `ticketDue`, `ticketComplete`, `branchBlocked`, `nextIssue`, `nextBatch`, `releaseDue`, `nothingMerged`, `problemsToFile`, `noFixNeeded`, `outOfPasses`, `fixNeeded`, `humanNeeded`, `cleared` (`ReadVerdict`), `waiting` (`ReadVerdict`) |
| (handler) | `Gather`, `Summarise`, `Compose`, `Report`, `StopLane`, `RecordHeld`, `BlockRelease`, `Begin`, `Unfiled`, `Stopped`, `Share` | `gathered`, `summarised`, `ticketGiven`, `noTicket`, `waitingOnHuman`, `nothingToDo`, `completed`, `mergedLeft`, `laneStopped`, `recorded`, `releaseBlocked`, `laneEnded`, `opened`, `releaseOpened`, `noted`, `stopNoted`, `cleared` (`Share`), `waiting` (`Share`), `published` |
| (join) | `Lanes`, `Releases`, `Gate` | `lanesEnded`, `layerEnded`, `gateEnded` |

## Goals

- `Followup`, "report.md leads with what is blocked on the human" (`waitingOnHuman`, `nothingToDo`, `completed`): `Summarise` (the list), `Report`.
- `Followup`, "every issue as merged and closed with its release" (`completed`; for the merged ones, `waitingOnHuman`): `Lanes` (`Lane/Land`), `Releases` (`Release/Confirm`), `Compose` (the table).
- `Followup`, "as waiting on a human with the exact steps" (`waitingOnHuman`): `Lane/Hold`, `Lane/RecordHeld`, `Lane/StopLane`, `Lane/AskBranch`, `Release/AskHuman`, `NextLayer` (held layers), `Summarise`.
- `Followup`, "as set aside with its reason" (`nothingToDo`, and the ones set aside at the other ends): `Collect`, `Claim`.
- `Followup`, "the root ticket, when there is one, carries the same" (`waitingOnHuman`, `nothingToDo`, `completed`): `Checkpoint`, `WriteNote`, `CommitNote`, `UpdateTicket`.
- `Followup`, nothing holds beyond the claims posted at `checkFailed` and `failed`; at `childFailed` a child's own code crashed and the run's shared data holds what the ended lanes did.
- `Lane`, "lanes/<id>.json names each issue …, and the version pull request to release" (`laneEnded`): `Land`, `RecordHeld`, `StopLane`, `VersionPr`, `BlockRelease`, `Share`.
- `Gate`, "gates/<id>.json names the status, head, record, findings fixed, issues filed and steps" (`cleared`, `waiting`): `Judge`, `ApplyFixes`, `FileIssues`, `Decide`, `Stopped`, `Share`.
- `Release`, "releases/<id>.json says published, with the versions npm serves, or waiting, with the steps" (`published`, `waiting`): `Confirm`, `AskHuman`, `Share`.
- Actions the source assigns: claims (`Claim`, coordinator); lane briefs (`Brief`, coordinator); reviews (`Review`, reviewer); verdicts (`Judge`, coordinator); records, merges and closed issues (`Land`, lane); version merges (`Merge`, coordinator); "problems outside an issue's scope become new issues" (`FileIssues`, coordinator; `Fix`, `ApplyFixes`, lane); "Waiting on human" comments (`Hold`, `AskHuman`, coordinator); the label or the Wayfinder comment (`UpdateTicket`, coordinator).
