# Contracts

Cells as `$K show` prints them (`logs/21-show-refined.txt` has every part, `contracts.json` the frozen form).

## Level 1 (FollowUp)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `FollowUp/Collect` | "Collect the issues" | `param:request`, `param:docs` | `var:rootTicket`, `var:lanes`, `var:setAside`, `var:message` | `collected`, `nothingToDo`, `failed`, `checkFailed` | coordinator |
| `FollowUp/Prepare` | "Prepare the repositories" | `param:docs`, `var:lanes` | `var:repositories` | `prepared`, `failed`, `checkFailed` | coordinator |
| `FollowUp/Brief` | "Write the lane brief … any per-issue notes" | `param:docs`, `param:briefs`, `var:lanes`, `var:repositories` | `file:/lane-brief.md`, `var:laneNotes` | `briefed`, `failed`, `checkFailed` | coordinator |
| `FollowUp/Lanes` | "Start one background lane per repository, all at once" | `file:/lane-brief.md`, `var:lanes`, `var:repositories`, `var:laneNotes` | – | `handedBack`, `childFailed`; spawns `Lane` | coordinator |
| `FollowUp/Gather` | (engine) the lanes' handbacks | `shared:lanes/*.json`, `var:lanes` | `var:laneResults`, `var:releases`, `var:waiting`, `var:filed`, `var:fixed` | `gathered` | coordinator |
| `FollowUp/Release` | "Release each repository" | `shared:gates/*-release.json`, `var:releases`, `var:lanes` | `var:released`, `var:waiting`, `var:filed`, `var:fixed` | `allReleased`; spawns `Gate` | coordinator |
| `FollowUp/Summary` | "a table of issue → pull request → release" and the lists | `var:rootTicket`, `var:setAside`, `var:laneResults`, `var:released`, `var:waiting`, `var:filed`, `var:fixed` | `file:/summary.md`, `var:message` | `summarised` | coordinator |
| `FollowUp/HandOff` | "Hand off" | `file:/summary.md`, `param:docs`, `param:sessionBranch`, `var:rootTicket`, `var:waiting` | `var:message` | `resolved`, `waitingOnHuman`, `failed`, `checkFailed` | coordinator, human |

## Child processes

| process | source | parameters | ends | exports | imports |
| --- | --- | --- | --- | --- | --- |
| `Lane` | "A lane is one subagent working one repository's issues strictly in sequence" | `id`, `repo`, `layer`, `issues`, `checkout`, `branch`, `release`, `notes`, `brief`, `docs`, `briefs` | `handedBack` | `lanes/*.json` | `gates/*.json` |
| `Gate` | "Run the gate on every handback" | `key`, `repo`, `pr`, `headSha`, `ticket`, `risk`, `checkout`, `branch`, `docs`, `briefs` | `passed`, `held`, `failed` | `gates/*.json` | – |

## Level 1 (Lane): the stub `Lane/Work`, kept as a group of the root's states

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Lane/PickIssue` | "strictly in sequence" | (its own running totals) | `var:issue`, `var:taken`, `var:workBranch`, `var:rows`, `var:waiting`, `var:filed`, `var:fixed` | `next`, `done` | lane |
| `Lane/Resolve` | "claim, fix … once CI on that head is green" | `param:repo`, `param:checkout`, `param:brief`, `param:notes`, `param:docs`, `var:issue`, `var:workBranch`, `var:rows` | `var:pr`, `var:headSha`, `var:risk`, `var:gateKey`, `var:holdWhy`, `var:filed` | `readyForGate`, `blocked`, `failed`, `checkFailed` | lane |
| `Lane/GateIssue` | "Run the gate on every handback" | `var:gateKey`, `var:pr`, `var:headSha`, `var:risk`, `var:issue`, `var:workBranch` | – | `gated`, `childFailed`; spawns `Gate` | coordinator |
| `Lane/ReadGate` | "Send the verdict to the lane" | `shared:gates/*.json`, `var:gateKey` | `var:gateHead`, `var:gateRecord`, `var:holdWhy`, `var:filed`, `var:fixed` | `passed`, `gateHeld` | lane |
| `Lane/Merge` | "posts the record, merges with `expectedHeadSha`, closes the issue" | `param:repo`, `var:issue`, `var:pr`, `var:gateHead`, `var:gateRecord` | `var:rows` | `merged`, `failed`, `checkFailed` | lane |
| `Lane/HoldIssue` | "left open with `Waiting on human` on its issue" | `param:repo`, `var:issue`, `var:pr`, `var:holdWhy` | `var:rows`, `var:waiting` | `issueHeld`, `failed`, `checkFailed` | lane |
| `Lane/Remaining` | "A pull request left open blocks the branch" | `var:issue`, `var:pr` | – | `noneLeft`, `branchFree`, `branchBlocked` | lane |
| `Lane/AskBranch` | "Ask the human for another branch name" | `var:issue`, `var:pr`, `var:taken` | `var:workBranch`, `var:waiting` | `branchGiven`, `noBranch` | human |
| `Lane/Stopped` | (engine) a failure in the lane | `var:issue`, `var:workBranch` | `var:rows`, `var:waiting` | `stopped` | lane |
| `Lane/Version` | "A lane's last step hands back its repository's version pull request" | `param:repo`, `param:checkout`, `param:release`, `var:rows` | `var:versionPr`, `var:versionSha`, `var:newPackages` | `versioned`, `noVersion`, `failed`, `checkFailed` | lane |
| `Lane/Unversioned` | (engine) that step failed | – | `var:versionPr`, `var:versionSha`, `var:newPackages`, `var:waiting` | `noted` | lane |
| `Lane/Report` | "hands back" | `var:rows`, `var:waiting`, `var:filed`, `var:fixed`, `var:versionPr`, `var:versionSha`, `var:newPackages` | `shared:lanes/*.json` | `handedBack` | lane |

## Level 1 (Gate)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Gate/Review` | "Launch one fresh reviewer" | the parameters, `var:head`, `var:question`, `var:records` | `var:findings`, `var:reviewedSha`, `var:reproduced`, `var:pass` | `reviewed`, `failed`, `checkFailed` | reviewer |
| `Gate/Judge` | "Judge every finding yourself, by the rubric" | the parameters, `var:findings`, `var:reviewedSha`, `var:reproduced`, `var:pass` | `var:verdicts`, `var:decision`, `var:records`, `var:steps`, `var:question`, `var:filedLog` | `merge`, `fixThenMerge`, `reverify`, `askAgain`, `toHuman`, `failed`, `checkFailed` | coordinator |
| `Gate/Fix` | "for each fix …" | the parameters, `var:findings`, `var:verdicts`, `var:reviewedSha`, `var:decision` | `var:head`, `var:fixedLog`, `var:filedLog` | `fixed`, `failed`, `checkFailed` | lane |
| `Gate/AfterFix` | "merge after a fix, re-verify after a critical fix" | `var:decision` | – | `toRecord`, `toReverify` | coordinator |
| `Gate/Record` | "the exact record row and the `<!-- gate: ... -->` line; and the decision" | `var:decision`, `var:records`, `var:head`, `var:steps`, `var:fixedLog`, `var:filedLog` | `shared:gates/*.json` | `passed`, `held` | coordinator |
| `Gate/Unjudged` | (engine) no verdict is no pass | – | – | `failed` | coordinator |

## Level 2 (FollowUp/Release)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `PickRelease` | "lower layers merge and release first" | `var:releases`, `var:lanes` | `var:relId`, `var:relRepo`, `var:relCheckout`, `var:relPr`, `var:relSha`, `var:relNew`, `var:holdWhy`, `var:stuck`, `var:released`, `var:waiting` | `next`, `allReleased` | coordinator |
| `GateRelease` | "Run the gate on it like any other pull request" | `var:relId`, `var:relRepo`, `var:relCheckout`, `var:relPr`, `var:relSha` | – | `gated`, `childFailed`; spawns `Gate` | coordinator |
| `ReadRelease` | "A brand-new package …" | `shared:gates/*-release.json`, the `rel…` cells | `var:releaseHead`, `var:releaseRecord`, `var:holdWhy`, `var:filed`, `var:fixed` | `passed`, `firstPublish`, `gateHeld` | coordinator |
| `MergeVersion` | "You merge it" | the `rel…` cells, `var:releaseHead`, `var:releaseRecord` | `var:versionMergeSha` | `versionMerged`, `failed`, `checkFailed` | coordinator |
| `ConfirmPublish` | "wait for the `publish` job … Confirm the new versions with `npm view`" | the `rel…` cells, `var:versionMergeSha` | `var:released`, `var:holdWhy` | `published`, `notTrusted`, `unconfirmed`, `failed`, `checkFailed` | coordinator |
| `HoldRelease` | "Comment `Waiting on human: …`" | the `rel…` cells, `var:holdWhy` | `var:waiting`, `var:stuck` | `releaseHeld`, `failed`, `checkFailed` | coordinator |
| `NoteRelease` | (engine) the comment failed | the `rel…` cells, `var:holdWhy` | `var:waiting`, `var:stuck` | `noted` | coordinator |

## Level 2 (FollowUp/HandOff)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Checkpoint` | "Checkpoint the root ticket first" | `file:/summary.md`, `var:rootTicket`, `param:docs` | `var:progressUrl`, `var:leftOver` | `checkpointed`, `noteNeeded`, `failed`, `checkFailed` | coordinator |
| `Note` | "Write a handoff note … only when" | `file:/summary.md`, `var:leftOver`, `var:rootTicket`, `param:docs`, `param:sessionBranch` | `var:noteUrl` | `noteWritten`, `failed`, `checkFailed` | coordinator |
| `ListLeft` | "if the list is not empty" | `var:waiting`, `var:rootTicket` | – | `toLabel`, `noLabel` | coordinator |
| `Label` | "label the ticket `ready-for-human`" | `var:rootTicket`, `var:waiting`, `param:docs` | – | `labelled`, `failed`, `checkFailed` | coordinator |
| `Report` | "report the same to the human" | `file:/summary.md`, `var:waiting`, `var:progressUrl`, `var:noteUrl` | `var:message` | `resolved`, `waitingOnHuman` | coordinator, human |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Lane`, `Lane/Work` | − end `notDone` | owner's answer 3: a failed lane still hands back, its failure on the waiting list | `FollowUp`, level 1 |
| 2 | `FollowUp/HandOff` | + `file:/summary.md`, − `var:setAside`, `var:laneResults`, `var:released`, `var:filed`, `var:fixed`; new sibling `FollowUp/Summary` | `validate` D5: `HandOff` hid no data; the source gives the table to the ticket, the note and the report alike | `FollowUp`, level 1 |
| 2 | `FollowUp/Release`, `Lane/Work` | + spawns `Gate`, + `shared:gates/*.json` | "Run the gate on it like any other pull request": one process for both | `FollowUp`, level 1 |
| 2 | `Collect`, `Prepare`, `Brief`, `HandOff`, `Lane/Work` | + the parameters their agents read | the stubs declared none (stub.md: "needs no declaration") | `FollowUp`, level 1 |
| 3 | `FollowUp/Release` | + `var:lanes` | "lower layers … release first": which lower layer is stuck is read where it is decided | `FollowUp`, level 1 |
