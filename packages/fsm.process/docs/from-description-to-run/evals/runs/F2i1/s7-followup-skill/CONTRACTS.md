# Contracts

Cells as `contract.mjs show` prints them at convergence. Engine outcomes (`failed`, `checkFailed`) stand as "+ engine". `Lane`'s parameters (`repo`, `checkout`, `brief`, …) and `processDocs` are reads too.

## Level 0

| part | source | parameters | ends | shared |
| --- | --- | --- | --- | --- |
| `Followup` | "You resolve a set of follow-up issues" | `request`, `processDocs`, `laneBriefTemplate`, `reviewerBrief`, `maxPasses` | `resolved`, `waitingOnHuman`, `failed`, `checkFailed`, `childFailed` | imports `lanes/*.json` |
| `Lane` | "A lane is one subagent working one repository's issues strictly in sequence" | `key`, `repo`, `checkout`, `branch`, `issues`, `notes`, `mechanics`, `lowerRepos`, `rootTicket`, `brief`, `reviewerBrief`, `processDocs`, `maxPasses` | `finished`, `stopped` | exports `lanes/*.json` |

## Level 1 (Followup)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Followup/Collect` | "1. Collect the issues" | `var:processDocs` | `var:lanes`, `var:aside`, `var:rootTicket` | `collected`, `allAside`, + engine | session |
| `Followup/Prepare` | "2. Prepare the repositories" | `var:lanes`, `var:processDocs` | `var:repos` | `prepared`, + engine | session |
| `Followup/Brief` | "Write the lane brief from LANE-BRIEF.md" | `var:lanes`, `var:repos`, `var:processDocs`, `file:/lane-brief.md` | `file:/lane-brief.md`, `var:laneOrders` | `briefed`, + engine | session |
| `Followup/Lanes` | "Start one background lane per repository, all at once" | `file:/lane-brief.md`, `var:laneOrders`, `var:rootTicket` | – (spawns `Lane`) | `settled`, `childFailed` | session, lane |
| `Followup/HandOff` (group) | "6. Hand off" | `shared:lanes/*.json`, `var:aside`, `var:laneOrders`, `var:rootTicket`, `var:processDocs` | – | `resolved`, `waitingOnHuman` | session |

## Level 2 (Followup/HandOff, in the root)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Followup/Gather` | "a table of issue → pull request → release; …" | `shared:lanes/*.json`, `var:laneOrders`, `var:aside` | `file:/results.md` | `gathered` | session |
| `Followup/Checkpoint` | "Checkpoint the root ticket first" | `file:/results.md`, `var:rootTicket`, `var:processDocs` | `var:commentUrl`, `var:leftOver` | `issuesHold`, `noteNeeded`, + engine | session |
| `Followup/Note` | "Write a handoff note … only when the issues can't hold what is left" | `file:/results.md`, `var:leftOver`, `var:rootTicket`, `var:processDocs` | `var:noteUrl` | `noted`, + engine | session |
| `Followup/TicketLeft` | "if the list is not empty" | `file:/results.md`, `var:rootTicket`, `var:noteUrl` | – | `ticketOpen`, `nothingToMark` | session |
| `Followup/MarkTicket` | "comment one line on the root ticket …; label the ticket `ready-for-human`" | `file:/results.md`, `var:rootTicket`, `var:noteUrl`, `var:processDocs` | – | `marked`, + engine | session |
| `Followup/Report` | "report the same to the human" | `file:/results.md`, `var:rootTicket`, `var:commentUrl`, `var:leftOver`, `var:noteUrl` | – | `resolved`, `waitingOnHuman` | session, human |

## Level 1 (Lane; the group `Lane/Resolve`)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Lane/Start` | (engine) | `issues`, `branch` | every count and list of the lane | `begun` | lane |
| `Lane/NextStep` | "strictly in sequence" | `var:queue`, `var:position`, `var:unreleased`, `var:outside` | `var:current` | `issueReady`, `releaseDue`, `outsideToFile`, `laneDone` | lane |
| `Lane/WorkIssue` | "A lane hands back …" | `var:current`, `var:workBranch`, `var:waiting`, `var:filed` | `var:kind`, `var:pr`, `var:headSha`, `var:riskNote`, `var:passes`, `var:records`, `var:fixes`, `var:filed`, `var:waitFor`, `var:waitSteps` | `handedBack`, `waitingOnHuman`, + engine | lane |
| `Lane/Gate` (group) | "4. Run the gate on every handback" | `var:pr`, `var:headSha`, `var:kind`, `var:riskNote`, `var:passes`, `var:records`, `var:outside` | `var:verdict`, `var:fixes`, `var:records`, `var:outside`, `var:waitFor`, `var:waitSteps` | `accepted`, `fixThenMerge`, `fixThenVerify`, `waitingOnHuman`, + engine | reviewer, session |
| `Lane/Fix` | "merge after a fix, re-verify after a critical fix" | `var:fixes`, `var:verdict`, `var:pr`, `var:headSha`, `var:kind`, `var:workBranch`, `var:passes`, `var:fixed` | `var:headSha`, `var:passes`, `var:fixed` | `fixedForMerge`, `fixedForVerify`, + engine | lane |
| `Lane/Land` (group) | "the lane posts the record, merges … closes the issue" | `var:kind`, `var:newPackages`, `var:pr`, `var:headSha`, `var:records`, `var:current`, `var:position`, `var:results`, `var:handled` | `var:results`, `var:handled`, `var:position`, `var:unreleased`, `var:waitFor`, `var:waitSteps` | `merged`, `firstPublish`, `versionAccepted`, + engine | session, lane |
| `Lane/HandVersion` | "A lane's last step hands back its repository's version pull request" | – | `var:kind`, `var:pr`, `var:headSha`, `var:riskNote`, `var:passes`, `var:records`, `var:fixes`, `var:releasing`, `var:newPackages`, `var:waitsFor`, `var:unreleased`, `var:release` | `versionReady`, `noVersion`, + engine | lane |
| `Lane/Release` (group) | "5. Release each repository" | `var:waitsFor`, `var:pr`, `var:headSha`, `var:records`, `var:releasing`, `var:queue`, `var:filed` | `var:release`, `var:queue`, `var:filed`, `var:waitFor`, `var:waitSteps` | `served`, `defectFiled`, `lowerStuck`, `trustMissing`, `jobFailed`, `notServed`, + engine | session |
| `Lane/Wait` (group) | "Ask the human for another branch name"; "Waiting on human" | `var:kind`, `var:pr`, `var:current`, `var:waitFor`, `var:waitSteps`, `var:queue`, `var:position`, `var:results`, `var:handled`, `var:waiting`, `var:workBranch` | `var:waiting`, `var:results`, `var:handled`, `var:position`, `var:release`, `var:workBranch` | `branchFree`, `named`, `noBranch`, `versionParked`, + engine | session, human |
| `Lane/FileOutside` | "Problems outside an issue's scope" | `var:outside`, `var:filed` | `var:filed`, `var:outside` | `outsideFiled`, + engine | session |
| `Lane/LaneStopped` | (engine) | `var:queue`, `var:handled`, `var:results`, `var:waiting`, `var:release`, `var:pr` | `var:stopped`, `var:waiting`, `var:results`, `var:release` | `brokenOff` | lane |
| `Lane/LaneResult` | (engine) | `var:results`, `var:waiting`, `var:fixed`, `var:filed`, `var:outside`, `var:release`, `var:stopped` | `shared:lanes/*.json` | `finished`, `stopped` | lane |

## Level 2 (Lane)

| part | group | reads beyond the group's | writes inside the group | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Lane/Review` | `Gate` | `var:evidenceFor`, `var:evidenceRequest` | `var:findings`, `var:evidence` | `reviewed`, + engine | reviewer |
| `Lane/Judge` | `Gate` | `var:findings`, `var:evidence`, `var:evidenceFor` | `var:evidenceFor`, `var:evidenceRequest` | `accepted`, `fixThenMerge`, `fixThenVerify`, `evidenceNeeded`, `waitingOnHuman`, + engine | session |
| `Lane/Accepted` | `Land` | – | – | `issueAccepted`, `firstPublish`, `versionAccepted` | session |
| `Lane/Merge` | `Land` | – | – | `merged`, + engine | lane |
| `Lane/LowerLayers` | `Release` | – | – | `lowerFirst`, `independent` | session |
| `Lane/AwaitLower` | `Release` | – | – | `lowerServed`, `lowerStuck`, + engine | session |
| `Lane/MergeVersion` | `Release` | – | `var:versionMergeSha` | `versionMerged`, + engine | session |
| `Lane/WatchPublish` | `Release` | `var:versionMergeSha` | – | `jobGreen`, `trustMissing`, `defectFiled`, `jobFailed`, + engine | session |
| `Lane/ConfirmNpm` | `Release` | – | – | `served`, `notServed`, + engine | session |
| `Lane/Park` | `Wait` | – | – | `issueParked`, `versionParked`, + engine | session |
| `Lane/BranchLeft` | `Wait` | – | – | `branchBlocked`, `branchFree` | lane |
| `Lane/AskBranch` | `Wait` | – | – | `named`, `noBranch` | human |

## Owner's answers taken into the contracts before the first freeze

| answer | change |
| --- | --- |
| 1 (releases follow the layers where there is a dependency) | `Lane` + parameter `lowerRepos` |
| 4 (without a root ticket each waiting issue is marked) | `Lane` + parameter `rootTicket`; `Lanes` + read `var:rootTicket` |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Followup/Collect`, `Prepare`, `Brief` | + outcomes `failed`, `checkFailed`; + read `var:processDocs`; `Followup` + the two ends | agent work can fail, which a stub cannot show; "Read those four before step 1" | `Followup`, level 1 |
| 1 | `Followup/HandOff` | inlined as a group of six (D5) | six acts under "6. Hand off" | `Followup`, level 1 |
| 2 | every agent part of `Lane` | + outcomes `failed`, `checkFailed`; + the parameters its agent reads | as in round 1 | `Lane`, level 1 |
| 2 | `Lane/Release` | - `releaseHeld`; + `lowerStuck`, `trustMissing`, `jobFailed`, `notServed` | "A 404 for a package that already exists", "A green job is not proof": one event per fact | `Lane`, level 1 |
| 2 | `Lane/Wait` | - `goOn`; + `branchFree`, `named`, `noBranch`, `versionParked` | "Ask the human for another branch name" | `Lane`, level 1 |
| 2 | `Lane/Start`, `Lane/LaneStopped` | + writes `current`, `releasing`, `newPackages`, `waitsFor`; `LaneStopped` + read `pr`, + write `release` | cells read on routes that had not written them | `Lane`, level 1 |
| 3 | `Lane/Land`, `Wait`, `LaneStopped`, `Start` | + cell `var:handled` | "before starting the rest of that lane": what the rest is, computed from a plain list | `Lane`, level 1 |
