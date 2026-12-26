# MAPPING: the `followup` skill

Four processes: `Followup` (the session), which spawns one `Lane` per repository and one `Release` at a time; both spawn `Gate`, the merge gate every pull request passes.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1." | `Followup/Collect` (its prompt's first item; `docs` is an input of the root, so every agent has it) | agent work |
| "Start from what the human names … For each issue, check three things … Group the issues by repository. Order the repositories by layer" | `Followup/Collect` → `lanes`, `setAside` | agent work, bounded (`rounds`) |
| "For each repository: attach it with `add_repo` …, clone it, and register it. List its deferred bugs. Note its release mechanics" | `Followup/Prepare` → `repos` | agent work |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad." | `Followup/Brief` → `lane-brief.md` (the instance's folder is the scratchpad) | agent work |
| "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` spawns `Lane` per entry of `lanes`; the parameters carry those names | parallel group |
| "Split a lane of more than about seven issues into sequential batches" | `Lane/Next` stops at `batchSize`; `Followup/Gather` and `Followup/Dispatch` (`nextBatch`) start the rest in a next round | loop |
| (engine) line up a lane's issues, serves "strictly in sequence" | `Lane/Start` | decision |
| "one subagent working one repository's issues strictly in sequence"; "the session claims each issue"; "requires tests first" | `Lane/Next` (`issueDue`, `batchDone`), `Lane/Work` | per-item loop, agent work |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Lane/Work.handedBack`, `Release/VersionPull.handedBack` | agent work, checked by the table |
| "Launch one fresh reviewer … Name the risk the change carries, and ask the reviewer to try to break it" | `Lane/Gate`, `Release/GateVersion` spawn `Gate`; `Gate/Review` | reused process, agent work |
| "Judge every finding yourself, by the rubric" | `Gate/Judge` | agent work (session) |
| "Ask the reviewer to reproduce the fix through the shipped dependencies." | `Gate/Judge.needsEvidence` → `Gate/Review` | loop |
| "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the gate line; and the decision" | `judged`, `records`, `gateLine` to `Gate/Fix`; `gates/<id>.json` by `Gate/Settle`, taken over by `Lane/Verdict` and `Release/Verdict` | data, composed file |
| "merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `Gate/Judge` (`cleared`, `fixRequested`, `criticalFound`, `criticalRemains`, `waitingOnHuman`), `Gate/Fix` (`fixed`, `criticalFixed`, `cannotFix`) | decision, bounded loop |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Merge` → `Lane/Next` | agent work |
| "left open with `Waiting on human` on its issue" | `Gate/LeaveOpen` (`commented`) | agent work |
| "The lane then stops for that repository and hands back." | `Lane/Verdict.pullLeftOpen` → `Lane/Hand` (`blocked`; `finished` for a batch done) | composed file |
| "Ask the human for another branch name before starting the rest of that lane" | `Followup/AskBranch` (`branchNamed`, `noBranch`), after `Followup/Dispatch.branchNeeded` | a person's step |
| "A lane's last step hands back its repository's version pull request" | `Release/VersionPull`, once per repository after its last batch | agent work |
| "Release each repository", lower layers first | `Followup/ReleaseRepo`, `Followup/RecordRelease` (`nextRelease`, `allReleased`) | one after another |
| "You merge it, then wait for the `publish` job on the merge commit" | `Release/MergeVersion`, `Release/AwaitPublish` | agent work, wait inside it |
| "Confirm the new versions with `npm view`." | `Release/AwaitPublish.served` compares `served` with `packages` | check |
| "A brand-new package: … Leave the version pull request open … Comment `Waiting on human: first publish of <package>`" | `Release/Verdict.firstPublish` → `Release/TellHuman` | decision, agent work |
| "A 404 for a package that already exists … Comment the `npm trust github …` commands" | `Release/AwaitPublish.noTrustedPublisher` → `Release/TellHuman` | agent work |
| (engine) publish a release's result | `Release/Settle` | composed file |
| "Problems outside an issue's scope … become new issues … after a duplicate check"; "file the flake in the project's tracker" | collected by `Lane/Work` and `Gate/Review`, `Followup/Problems` (`problemsFound`, `noProblems`), `Followup/FileProblems` (`problemsFiled`) | decision, agent work |
| "Hand off" | `Followup/Handoff` (composite: its states share `progress.md`, `waiting.md`, `handoff.md`) | phase |
| "a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Compose` (`ticketed`, `noTicket`) writes it, `Followup/Checkpoint` posts it | composed file, agent work |
| "Write a handoff note … only when the issues can't hold what is left …, and commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `Followup/WriteNote` (`noteWritten`, `noNoteNeeded`), `Followup/CommitNote` (`noteLinked`) | agent work |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `Followup/HumanNeeded` (`flagDue`, `nothingWaits`), `Followup/Flag` (`flagged`) | decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `Followup/Report` writes `report.md` | composed file |

## Sentences moved, narrowed or left out

| source | where, why |
| --- | --- |
| "which **you** run for every pull request, because lanes have no Agent tool" | the gate is the session's role inside the child `Gate`, spawned by the lane, not by the parent after a join: a gate runs "on every handback", and a join in the parent would hold each finished pull request until the slowest lane handed back. `Gate/Judge` is the session's, never the lane's |
| "Pollers in the foreground hit the 10-minute limit"; "Use a background bash until-loop" | order of work in the prompts of `Work`, `Fix`, `VersionPull`, `AwaitPublish`: a wait only the agent's runtime needs |
| "so one agent's context does not have to hold them all" | also met by construction: each issue is an agent call of its own |
| "The last batch owns the release." | the release starts after every round of lanes (`Followup/Dispatch.releasesDue`) |
| "In the cloud, attach it with `add_repo`" | `Prepare`'s prompt, when the tool exists; otherwise a clone |
| "register it" | out of scope: only the source's runtime keeps a register of repositories; the clone's path is kept in `repos` |
| "Lanes get one branch name per repository: the session branch … `--force-with-lease` … merges the previous pull request's squashed head instead" | `branch` parameter; the order in `Work`'s prompt |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Review`'s prompt; `reviewedSha`, `judged`, `records` are its inputs |
| "If the same flake fails on `main` and skips a deploy, raise it on its issue." | `FileProblems`'s prompt |
| "give each its own ports", "reviewers work in their own scratch clones", "stop only processes you started", "return their findings as text" | `lane-brief.md` (`## Shared container`), the prompts of `Work` and `Review` |
| "Keep it to what the next session needs to continue, and link what the pull requests and issues already say." | `WriteNote`'s prompt |

## Required contents

| list | carried by |
| --- | --- |
| the note: table; gate findings fixed; issues filed; numbered Waiting on human list | `WriteNote`'s inputs `progress.md`, `reports` (`fixes`), `filed`, `waiting.md`; its rule checks the four parts |
| the handback: repository, pull request, head SHA, ticket | `handback`, and the parameters of `Gate` |
| the verdict: severity, reason, record row, gate line, decision | `judged`, `records`, `gateLine`, the event |

## Done when

| source | rule |
| --- | --- |
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect.collected` counts each reference of `named` in `queue` and `setAside`: exactly one |
| "every lane is running and none of their issues overlap" | the same count; one lane per repository; all are spawned on one entry |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `Merge.merged` (the merge commit), `LeaveOpen.commented` (the comment's text) |
| "A green job is not proof that npm serves the versions" | `AwaitPublish.served` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the request names no issue | end `nothingNamed` (assumed) |
| every issue is set aside | `allSetAside` → `Handoff`, no lane |
| a lane's branch is blocked by an open pull request and issues are left | `branchNeeded` → `AskBranch`; another name: next round; declined: those issues wait on the human |
| only a human can go on with an issue and it has no pull request | `Lane/Work.needsHuman` → next issue: the branch is free |
| nothing was merged | `nothingMerged`: no release |
| the repository refuses a merge | `mergeRefused`: the pull request stays open and the lane stops; for a version pull request, `TellHuman` |
| no version pull request | `noVersionPull` → `nothingToRelease` |
| the publish job fails without a 404 | `publishFailed` → `TellHuman` (assumed) |
| a check still fails after its rounds, or an agent fails | `revise`, then `checkFailed` / `failed`. Before a lane starts: the root ends so, nothing outside has changed. In a gate, lane or release: the item is left open for the human and the run goes on. In `Handoff`: on to `Report`, which names what is missing |
| a child crashes | `childFailed`: in `Lane` and `Release`, to their result; in `Followup`, an end |
| loop: re-verification | `Review` → `Judge` → `Fix` → `Review`, bounded by `maxPasses` (3 reviews in all) |
| loop: evidence | `Judge.needsEvidence` → `Review`, within the same bound |
| loop: another branch name | `AskBranch` asks again (`reask`) for a name that is the blocked one, or no branch name |
| loop: rounds of lanes; issues of a lane; releases | each shortens a list |
| ends of `Followup` | `resolved` (nothing waits), `waitingOnHuman`, `nothingNamed`; engine: `checkFailed`, `failed`, `childFailed` |
| ends of the children | `Lane`: `finished`, `blocked`; `Gate`: `cleared`, `leftOpen`; `Release`: `released`, `nothingToRelease`, `waitingOnHuman`. (engine) their parents gather them with `returned`, `gathered`, `releaseEnded` |

## Sentences deciding one case differently

| sentences | order chosen |
| --- | --- |
| "Order the repositories by layer …, so lower layers merge and release first" and "Start one background lane per repository, all at once" | the owner's answer: lanes start and merge at once, only releases follow the layers. `queue` is checked to be in layer order, `RecordRelease` takes the next one; cases on `Collect` |
| "bugs before features" and "an issue that another one builds on before that other one" | the owner's answer: a dependency wins. `Collect`'s prompt; no table can judge it (a departure) |
| "Leave the version pull request that would release it open" and "You merge it" | the first publish wins, more specific: `Release/Verdict` tests `isNew` before `mergeable`; a case on `Release/Verdict` |
| "A reviewer's below the gate note is upgraded to high when it fails open" and "is class d" for newly granted authority | critical when it grants authority, else high: `Judge`'s rules refuse a fail-open finding judged lower; cases on `Judge` |

## Outside resources

| resource | parameter, fake |
| --- | --- |
| the trackers and repositories (`gh`, `git`) | named by the references in `request`; `fixtures/bin/gh`, bare repositories built by `fixtures/setup.sh` |
| npm | `fixtures/bin/npm` |
| `docs/projects.md`, `docs/process/*.md`, `docs/agents/issue-tracker.md` | `docs`; short fakes in the fake workspace |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `laneBriefTemplate`, `reviewerBrief`; short fakes |
| the checkouts, the session's root pull request | `checkouts`, `rootCheckout` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `Followup`) | `AskBranch` | `branchNamed`, `noBranch` |
| session | `Collect`, `Judge`, `WriteNote` | `allSetAside`, `nothingNamed`, `needsEvidence`, `waitingOnHuman` (`Judge`), `criticalFound`, `criticalRemains`, `fixRequested`, `cleared` (`Judge`), `noNoteNeeded` |
| lane | `Work`, `Fix`, `VersionPull` | `needsHuman`, `cannotFix`, `noVersionPull` |
| reviewer | `Review` | |
| maintainer (out of run: does the steps of the end `waitingOnHuman`) | | |
| (check) | `Collect`, `Prepare`, `Brief`, `FileProblems`, `Checkpoint`, `WriteNote`, `CommitNote`, `Flag`, `Work`, `Merge`, `Review`, `Fix`, `LeaveOpen`, `VersionPull`, `MergeVersion`, `AwaitPublish`, `TellHuman` | `collected`, `prepared`, `briefed`, `problemsFiled`, `checkpointed`, `noteWritten`, `noteLinked`, `flagged`, `handedBack`, `merged`, `mergeRefused`, `reviewed`, `fixed`, `criticalFixed`, `commented`, `served`, `noTrustedPublisher`, `publishFailed`, `revise`, `checkFailed` |
| (decision) | `Start`, `Next`, `Verdict`, `Dispatch`, `RecordRelease`, `Problems`, `Compose`, `HumanNeeded`, `Report`, `Settle`, `Hand` | `started`, `issueDue`, `batchDone`, `mergeable`, `pullLeftOpen`, `firstPublish`, `branchNeeded`, `nextBatch`, `releasesDue`, `nothingMerged`, `nextRelease`, `allReleased`, `problemsFound`, `noProblems`, `ticketed`, `noTicket`, `flagDue`, `nothingWaits`, `waitingOnHuman` (`Report`, `Settle`), `resolved`, `cleared` (`Settle`), `leftOpen` (`Settle`), `released`, `nothingToRelease`, `blocked`, `finished` |
| (handler) | `Gather` | `gathered` |
| (join) | `Lanes`, `ReleaseRepo`, `Gate`, `GateVersion` | `returned`, `releaseEnded`, `cleared` (`Gate`, `GateVersion`), `leftOpen` (`Gate`, `GateVersion`) |

## Goals

- `Followup`: "merged and closed with its release" (`resolved`, `waitingOnHuman`): `Lanes`, `ReleaseRepo`; "waiting on human with the exact steps" (`waitingOnHuman`): `Lanes`, `ReleaseRepo`, `AskBranch`; "set aside with a reason" (`resolved`, `waitingOnHuman`): `Collect`; "`report.md` says how" (`resolved`, `waitingOnHuman`): `Handoff`, from what `Gather` and `RecordRelease` keep; "the root ticket carries the same checkpoint" (`resolved`, `waitingOnHuman`, when there is one): `Handoff`.
- `Followup`, without a report: the request names no issue (`nothingNamed`); a check never passed before the lanes started (`checkFailed`); an agent could not work before the lanes started (`failed`); a child crashed (`childFailed`).
- `Handoff`: "`report.md` tells the human": `Report`; "carries the Progress comment": `Compose`, `Checkpoint`; "the label or comment": `HumanNeeded`, `Flag`; the note: `WriteNote`, `CommitNote`.
- `Lane`: "each issue handled": `Work`, `Gate`, `Verdict`, `Merge`; "the issues that remain", "why it is blocked": `Next`, `Hand`; the list: `Start`.
- `Gate`: "cleared with its record rows and gate line": `Review`, `Judge`, `Fix`; "left open with Waiting on human": `LeaveOpen`; the file: `Settle`.
- `Release`: "npm serves the new versions": `VersionPull`, `GateVersion`, `Verdict`, `MergeVersion`, `AwaitPublish`; "the exact steps are commented": `TellHuman`; the file: `Settle`.
- Actions the source assigns: "claims each issue": `Work` (lane, as the prevention of double work happens where the issue starts); "file the flake", "become new issues": `FileProblems` (session); "posts the record, merges, closes the issue": `Merge` (lane); "You merge it": `MergeVersion` (session); "comment one line on the root ticket": `CommitNote` (session); "label the ticket": `Flag` (session).
