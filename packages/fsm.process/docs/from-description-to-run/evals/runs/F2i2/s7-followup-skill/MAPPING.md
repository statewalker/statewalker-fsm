# MAPPING: the follow-up skill

Three processes: `FollowUp` (the session), `Lane` (one per repository, all at once), `Gate` (one per pull request).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | every prompt (`_system.md` names them; each step reads those it needs) | agent work, in each prompt |
| "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | parameter `request` | start parameter |
| "check three things: it is open; it has no live claim; it is not a duplicate" | `FollowUp/Collect` | agent work; the failing check is the reason in `setAside` |
| "Group the issues by repository. Order the repositories by layer … bugs before features; an issue that another one builds on …; by issue number" | `FollowUp/Collect` (`lanes`: `layer`, `dependsOn`, `issues`) | agent work; the order is the prompt's (no rule can judge it) |
| "For each repository: attach it …, list its deferred bugs, note its release mechanics" | `FollowUp/Prepare` | agent work, one call for all repositories, one checked entry per lane |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad" | `FollowUp/Brief` (`lane-brief.md`) | agent work |
| "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `FollowUp/Lanes` (the parameters of `Lane`; `laneNotes` from `Brief`) | spawn |
| "Start one background lane per repository, all at once" | `FollowUp/Lanes`, child `Lane` | per-item children, a join |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all" | `Lane/PickIssue`, `Lane/Resolve` | met by the structure: each issue is an agent call of its own (a batch of one); the release is after the last one |
| "one repository's issues strictly in sequence" | `Lane/PickIssue` | a decision from data |
| "the session claims each issue"; "`prevention.md` requires tests first"; "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease` …" | `Lane/Resolve` | agent work (`testFirst`, `ci`, `headSha` checked; the claim and the branch rule in its prompt) |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Resolve` `readyForGate`, `Lane/GateIssue` (the parameters of `Gate`) | check, spawn |
| "Run the gate on every handback … which you run for every pull request, because lanes have no Agent tool" | child `Gate`, spawned by `Lane/GateIssue` and `FollowUp/GateRelease` | a reused step. It hangs under the lane so that a handback is gated at once, not when every lane has handed back; its `Judge` is the coordinator's and its `Review` a fresh agent, never the lane's |
| "Launch one fresh reviewer … Name the risk the change carries, and ask the reviewer to try to break it"; "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Gate/Review` (`risk`, `reviewedSha`, `head`, `records`) | agent work |
| "Judge every finding yourself, by the rubric" | `Gate/Judge` | agent work, checked |
| "newly grants authority … is class d" | `Gate/Judge` (`newAuthority` needs `riskClass` d) | check |
| "A test that exercises the code without the production path … is not evidence for the fix. Ask the reviewer to reproduce the fix" | `Gate/Judge` (`reproduced` false: no `merge`, no `fixThenMerge`; `askAgain`) | check, loop |
| "A reviewer's 'below the gate' note is upgraded to high when it fails open; cheap fail-open fixes ride along" | `Gate/Judge` (`failsOpen` needs high or critical) | check |
| "Send the verdict to the lane: each finding with its judged severity and reason; … the exact record row and the `<!-- gate: ... -->` line; and the decision" | `verdicts`, `gateLine`, `decision` → `Gate/Fix`; `Gate/Record` (`gates/<key>.json`) → `Lane/ReadGate` | data |
| "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `Gate/Judge` `fixThenMerge`, `reverify`, `toHuman`; `Gate/AfterFix` | decision |
| (implied) the fix | `Gate/Fix` | agent work by the lane |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Merge`, then `Lane/PickIssue` | agent work |
| "left open with `Waiting on human` on its issue" | `Lane/HoldIssue` | agent work |
| "A pull request left open blocks the branch … The lane then stops for that repository" | `Lane/Remaining` | decision |
| "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `Lane/AskBranch` | a person's step |
| "A lane's last step hands back its repository's version pull request" | `Lane/Version`, `Lane/Report` | agent work, code |
| (engine) the lanes' results read back | `FollowUp/Gather` | code |
| "so lower layers merge and release first" | `FollowUp/PickRelease` (layer order; a release whose lower layer is stuck is held back) | decision |
| "Run the gate on it like any other pull request" | `FollowUp/GateRelease`, `FollowUp/ReadRelease` | spawn, code |
| "You merge it" | `FollowUp/MergeVersion` | agent work |
| "wait for the `publish` job on the merge commit … Confirm the new versions with `npm view`. A green job is not proof" | `FollowUp/ConfirmPublish` | agent work, checked per version |
| "A brand-new package: … Leave the version pull request that would release it open … Comment `Waiting on human: first publish of <package>`" | `FollowUp/ReadRelease` `firstPublish`, `FollowUp/HoldRelease` | decision, agent work |
| "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'" | `FollowUp/ConfirmPublish` `notTrusted`, `FollowUp/HoldRelease` | agent work |
| (engine) the table the hand-off needs | `FollowUp/Summary` (`summary.md`) | code |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `FollowUp/HandOff`, its state `Checkpoint` | agent work |
| "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `FollowUp/Note` (`handoff.md`) | agent work |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment instead" | `FollowUp/ListLeft`, `FollowUp/Label` | decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `FollowUp/Report` (`message`) | an output |
| "CI flakes. Re-run only the failed jobs, and file the flake … never retry inside a test or push an empty commit" | `_system.md` of `FollowUp` and `Lane`; `Fix.md` | prompts |
| "If the same flake fails on `main` and skips a deploy, raise it on its issue" | `ConfirmPublish.md` | prompt |
| "Problems outside an issue's scope … become new issues … after a duplicate check" | `Lane/Resolve` (`resolveFiled`), `Gate/Judge` (`filedIssues`), `Gate/Fix` (`fixFiled`) | agent work |
| "Shared container": ports, scratch clones, "stop only processes you started yourself" | `_system.md`, `Review.md` | prompts |
| "subagents return their findings as text in their final message" | – | out of scope: the engine takes an agent's outputs |
| "Waiting. Use a background bash until-loop …" | `_system.md`, `ConfirmPublish.md`; each agent's `timeout` | prompts |

## Required contents

| item | carried by |
| --- | --- |
| handback: repository, pull request, head SHA, ticket | the parameters `repo`, `pr`, `headSha`, `ticket` of `Gate` |
| note: table issue → pull request → release | `summary.md`, "Issues" → `Checkpoint`, `Note` |
| note: "the gate findings that were fixed before merging" | `fixed` ← `fixedLog` of each gate |
| note: "every issue filed along the way" | `filed` ← `Resolve`, `Judge`, `Fix` |
| note: "the numbered Waiting on human list" | `waiting`; numbered by `Note.md` |

## Done when

| source | check |
| --- | --- |
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` `collected`: each issue once in a lane, else in `setAside` with a reason |
| "every lane is running and none of their issues overlap" | the same rule (one lane per issue), then `Lanes` spawns them all |
| "Done for a pull request when it is merged with its record posted" | `Merge` `merged`: `mergeSha`, `recordUrl`, `issueClosed` |
| "or left open with `Waiting on human` on its issue" | `HoldIssue` `issueHeld`: `holdUrl`, `issueSteps` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| every issue set aside | `nothingToDo` end; path `nothing-to-do`, its `route` |
| lanes that overlap, an issue left out | `revise` back to `Collect`; `checkFailed` on the third; paths `issue-left-out`, `lanes-unusable`, their `visits` |
| `Prepare`, `Brief` unusable at their bound; failing | `checkFailed`, `failed` ends: nothing outside has changed yet |
| only the human can unblock an issue | `Resolve` `blocked` → `HoldIssue`; without a pull request the branch is free: `branchFree` → `PickIssue`; path `blocked-then-held`, its `visits` |
| the fix is not reproduced | `askAgain` → `Review` (loop, counted as a pass) |
| a critical finding | `reverify` → `Fix` → `toReverify` → `Review` (loop, three passes), then `toHuman` → `held`; path `critical-held`, its `files` |
| any other fix | `fixThenMerge` → `Fix` → `toRecord` → `passed` |
| nothing to fix | `merge` → `passed` |
| a gate that fails | `Unjudged` `failed` → `childFailed` → `HoldIssue` (no pass: owner's answer 3); path `failures-listed`, its `files` |
| a pull request left open with issues left | `branchBlocked` → `AskBranch`: `branchGiven` → `PickIssue` |
| the same or a blank branch name | `reask` (loop, unbounded: the human may decline); path `critical-held`, its `visits` |
| no branch name (declined, or no answer in 4 hours) | `noBranch` → `Version`: the rest of the lane goes on the waiting list (owner's answer 2); path `branch-declined`, its `files` |
| a lane that fails | `Stopped` `stopped` → `Version`: the stop on the waiting list, the other lanes go on; path `failures-listed` |
| no version pull request due | `noVersion` → `Report`; not found: `Unversioned` `noted` → `Report` |
| a lower layer's release waits | `heldBack` → `PickRelease` (loop over the releases); path `releases-held`, its `files` |
| the gate holds the version pull request | `gateHeld` → `HoldRelease`; path `blocked-then-held`, its `route` |
| the job or npm shows something else | `unconfirmed` → `HoldRelease` (owner's answer 4) |
| the release's comment cannot be posted | `NoteRelease` `noted` → `PickRelease` |
| the hand-off fails | `failed`, `checkFailed` ends, `message` already holding the summary |
| a lane process that crashes | `childFailed` end |
| nothing waits | `resolved` end; path `two-lanes`, its `files` |
| something waits | `waitingOnHuman` end |

Two sentences on one case: "Start one background lane per repository, all at once" and "so lower layers merge and release first". The lanes run and merge at once; the releases follow the layers (owner's answer 1).

## Outside resources

| resource | carried by |
| --- | --- |
| the trackers, the pull requests, CI (`gh`) | `owner/repo#n` in `request`, `lanes`; `-R` in every command |
| npm | `ConfirmPublish`, `Version` |
| `docs/process/*.md`, `docs/agents/issue-tracker.md`, `docs/projects.md` | parameter `docs` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | parameter `briefs` |
| the session branch | parameter `sessionBranch` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run) | `AskBranch` | `branchGiven`, `noBranch` |
| coordinator | `Collect`, `Prepare`, `Brief`, `Judge`, `MergeVersion`, `HoldRelease`, `Checkpoint`, `Note`, `Label` | `collected`, `nothingToDo`, `prepared`, `briefed`, `merge`, `fixThenMerge`, `reverify`, `askAgain`, `toHuman`, `versionMerged`, `releaseHeld`, `checkpointed`, `noteNeeded`, `noteWritten`, `labelled` |
| lane | `Resolve`, `Fix`, `Merge`, `HoldIssue`, `Version`, `Report` | `readyForGate`, `blocked`, `fixed`, `merged`, `issueHeld`, `versioned`, `noVersion`, `handedBack` (`Report`) |
| reviewer | `Review` | `reviewed` |
| (check) | `ConfirmPublish`, `Collect`, `Prepare`, `Brief`, `Judge`, `MergeVersion`, `HoldRelease`, `Checkpoint`, `Note`, `Label`, `Resolve`, `Fix`, `Merge`, `HoldIssue`, `Version`, `Review`, `AskBranch` | `published`, `notTrusted`, `unconfirmed`, `revise`, `checkFailed`, `reask`, `failed` |
| (decision) | `PickIssue`, `Remaining`, `Stopped`, `Unversioned`, `ReadGate`, `AfterFix`, `Record`, `Unjudged`, `PickRelease`, `ReadRelease`, `NoteRelease`, `ListLeft`, `Report` | `next`, `done`, `noneLeft`, `branchFree`, `branchBlocked`, `stopped`, `noted`, `passed`, `gateHeld`, `toReverify`, `toRecord`, `held`, `heldBack`, `allReleased`, `firstPublish`, `toLabel`, `noLabel`, `resolved`, `waitingOnHuman` |
| (join) | `Lanes`, `GateIssue`, `GateRelease`, `Gather`, `Summary` | `handedBack` (`Lanes`), `gated`, `childFailed`, `gathered`, `summarised` |

## Goals

- `FollowUp`'s outcome "every issue is merged and closed" (`resolved`): `Lanes` (each `Lane`'s `Merge`), its releases served: `Release`; "waiting on human with the exact steps" (`waitingOnHuman`): `HoldIssue`, `HoldRelease`, `AskBranch`, `Stopped`, gathered by `Gather` and `Release`; "set aside with a reason" (`resolved`, `waitingOnHuman`, `nothingToDo`): `Collect`; "message says which" (`resolved`, `waitingOnHuman`, `nothingToDo`): `Report`, `Summary`, `Collect`. The run stopped before a lane started, or in the hand-off with `message` holding the summary: `failed`, `checkFailed`; a lane process crashed: `childFailed`.
- `Release`'s outcome "merged with its versions served by npm": `MergeVersion`, `ConfirmPublish`; "or named in waiting": `HoldRelease`, `NoteRelease`, `PickRelease`.
- `HandOff`'s outcome "the Progress comment and the Waiting on human lines": `Checkpoint`, `Label`; "message reports the same": `Report`; the note: `Note`.
- `Lane`'s outcome "names each issue's pull request and state": `Merge`, `HoldIssue`, `Stopped`; "the version pull request": `Version`; "what waits on the human": `HoldIssue`, `AskBranch`, `Stopped`, `Unversioned`; the file: `Report`.
- `Gate`'s outcome "passed, for the head it names, with the record": `Review`, `Judge`, `Fix`, `Record`; "or held, with the steps": `Judge`, `Record`.
- Actions: "findings outside the scope become new issues": lane (`Resolve`, `Fix`), coordinator (`Judge`).
