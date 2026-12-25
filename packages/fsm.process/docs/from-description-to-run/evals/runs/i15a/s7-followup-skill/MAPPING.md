# MAPPING — Follow-up skill → `Followup` + `Lane`

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). Two processes:

- `Followup` (root): collect the issues into lanes, run every lane at once, hand off.
- `Lane` (child, one per repository): prepare the repository, then per issue fix → gate → land, then the version pull request → gate → merge → publish, then report to the root through shared data.

Outside systems (all reached by a parameter `world`, the fake's root folder):
the tracker and code host (issues, comments, labels, pull requests, CI, publish job) through the fake CLI `forge`
(`fixtures/bin/forge`, every call appended to `host/log.jsonl`), npm (`forge npm view`), the repositories
(`world/repos/<name>`, git), the four process documents and the project table (`world/docs/…`).
**Mode: agents act on the fakes with the CLI** (patterns.md "Outside systems"); stand-ins return what they would have done in variables, the real path checks `host/log.jsonl`.

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | parameter `request` (root `Followup`) | start parameter |
| 2 | "Read those four before step 1" | `Collect` prompt (first thing it does), and every agent prompt names the doc it obeys | agent work (order) |
| 3 | "For each issue, check three things: open; no live claim; not a duplicate" | `Collect` | agent work (checklist) |
| 4 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Collect` (`lanes[].layer`, lanes sorted) | agent work |
| 5 | "Within a repository … 1. bugs before features; 2. an issue that another one builds on before that other one; 3. by issue number" | `Collect` (order of `lanes[].issues`) | agent work (order) |
| 6 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` trigger: no ref twice, each `setAside` has a reason, each lane non-empty, layers non-decreasing, bugs before features | check |
| 7 | "In the cloud, attach it with `add_repo` … clone it, and register it" | `Lane/Prepare`: clone `world/repos/<repo>` into `scratch/` | agent work; `add_repo`/register **out of scope** (runtime-only, local equivalent: clone) |
| 8 | "List its deferred bugs" | `Lane/Prepare` → `deferredBugs` | agent work |
| 9 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works" | `Lane/Prepare` → `release.md` (three headed parts) + `newPackages` | agent work |
| 10 | "Lanes get one branch name per repository: the session branch" | root parameter `branch`, passed to each lane | parameter |
| 11 | "A lane restarts that branch from `origin/main` only after its previous pull request has **merged** … `--force-with-lease`; where refused, merges the previous PR's squashed head" | `Lane/Fix` prompt (how it starts each issue after the first) | agent work |
| 12 | "A pull request left open blocks the branch … Waiting on human, or a critical finding still open after three passes. The lane then stops … hands back" | `Lane/Park` then `Lane/BranchAsk` | agent work + form |
| 13 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `Lane/BranchAsk` (form `branch`, role `human`) | person's step |
| 14 | "Write the lane brief from LANE-BRIEF.md into the scratchpad" | **out of scope**: the brief is how the source's runtime hands a prompt to a subagent; here it is `Lane`'s prompts. LANE-BRIEF.md is a linked document we lack: context (RESULT.md) |
| 15 | "Start one background lane per repository, all at once … prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `RunLanes` handler spawns `Lane` per lane with `repo`, `issues` (with `notes`), `branch`, `world`, `after` | per-item work (fan-out) |
| 16 | "Split a lane of more than about seven issues into sequential batches … The last batch owns the release" | **out of scope**: one agent's context limit; a `Lane` runs one issue per `Fix` visit, so no batch holds them all. The release stays the lane's last step | out of scope |
| 17 | "Done when every lane is running and none of their issues overlap" | `Collect` trigger (no overlap) + `RunLanes` handler spawns every lane in one visit | check (engine) |
| 18 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Fix` (and `Lane/VersionPr`) → `handback` `{repo, pr, headSha, ticket, ci}`; trigger: `ci` = `green`, SHA 40 hex | agent work + check |
| 19 | "Launch one fresh reviewer … REVIEWER-BRIEF.md … Name the risk … ask the reviewer to try to break it" | `Lane/Review` (role `reviewer`, input `risk` from the issue's notes) | agent work |
| 20 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Lane/Review` inputs `reviewedSha`, `records` (set by triggers) | agent work |
| 21 | "Judge every finding yourself, by the rubric" (three rules) | `Lane/Judge` (role `coordinator`), its prompt lists the three rules | agent work (checklist) |
| 22 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Lane/Judge` → `verdict` `{decision, findings[{title, severity, reason}], fixes[{row, gateLine}]}`; trigger checks each part | agent work + check |
| 23 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `Judge` events `merge`, `reverify`, `waitingOnHuman`; pass 3 with `reverify` → `waitingOnHuman` | decision (agent) |
| 24 | re-verify after a critical fix | `Lane/GateFix` (lane fixes the critical finding, CI green) → `Review` again | agent work, loop ≤3 passes |
| 25 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Land` (applies the verdict's non-critical fixes first: "merge after a fix") then `Pick` | agent work |
| 26 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `Land` trigger (`landed.merged`, `landed.recordPosted`, `landed.closed`); `Park` trigger (`parked.comment` starts `Waiting on human`) | check |
| 27 | "A lane's last step hands back its repository's version pull request ('version packages'). Run the gate on it like any other" | `Lane/VersionPr` → `Gate` (variable `kind = release`) | agent work, shared composite |
| 28 | "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop" | `Lane/Release` (role `coordinator`) | agent work; "background until-loop" **out of scope** (runtime: foreground 10-minute limit) |
| 29 | "Confirm the new versions with `npm view`. A green job is not proof" | `Release` → `release` `{merged, job, versions}`; trigger requires `versions` for `released` | agent work + check |
| 30 | "A brand-new package: a human must publish its first version … Leave the version PR open … Comment `Waiting on human: first publish of <package>` with the repository's own steps" | `AfterGate` decision `newPackage` (from `newPackages` of `Prepare`) → `Park` (kind release) | decision + agent work |
| 31 | "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'" | `Release` event `trustMissing` (it posts that comment) | agent work |
| 32 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Handoff` (role `coordinator`), output `progress.md` (the comment's text, starts `Progress:`) | agent work |
| 33 | "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request" | `Handoff` optional output `handoff.md` (+ `forge note commit`) | agent work (its own judgment) |
| 34 | "The note holds: a table …; the gate findings fixed before merging; every issue filed along the way; the numbered Waiting on human list" | `handoff.md` headings `## Issues`, `## Fixed before merging`, `## Filed`, `## Waiting on human`; data from `results.json` (`Gather`) | agent work |
| 35 | "comment one line on the root ticket linking the note" | `Handoff` (only when a note was written) | agent work |
| 36 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` instead" | `Handoff` → `handoff.label` = `ready-for-human` / `wayfinder-comment` / `none` | agent work (two-way capability, routed by the fake's ticket type) |
| 37 | "report the same to the human, leading with what is blocked on them" | `Handoff` output `report.md` (first line `Blocked on you:` when the list is not empty) | output (tell the user) |
| 38 | "CI flakes. Re-run only the failed jobs, and file the flake … never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue" | `Fix`, `GateFix`, `VersionPr`, `Release` prompts (agent's own retry: patterns "retrying a flaky job is the agent's own work"); filed flakes in `filed` | agent work |
| 39 | "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check. They never ride along" | `Fix`, `GateFix`, `Review`→`Judge` (`verdict.outOfScope`) → `Land` files them; `filed` list in `landed` | agent work |
| 40 | "Shared container … own ports (port 0); reviewers in their own scratch clones; stop only processes you started; subagents return findings as text" | prompts of `Fix`, `GateFix`, `Review` (port 0, `scratch/` clone); "return as text" **out of scope** (runtime: here outputs are variables) | agent work / out of scope |
| 41 | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit" | **out of scope** (runtime limit); the waits are inside `Fix` (CI), `Release` (publish) | out of scope |
| 42 | "Two leading words … the gate, which **you** run … because lanes have no Agent tool" | **out of scope** (who starts helpers is a runtime split); the `Gate` composite sits inside `Lane`, its roles `reviewer` and `coordinator` keep the source's split of who does what | out of scope |
| 43 | Description: "Each one ends merged and closed, or waiting on human with the exact steps" | root outcome; `Lane/Report` writes per-issue status | (engine) |

Rows only the engine needs:

| State | Serves |
|---|---|
| `Lane/Pick` (engine) | "starts its next issue" — per item one after another |
| `Lane/AfterGate` (engine) | "Run the gate on it like any other pull request" — shared Gate, exits routed by `kind` |
| `Lane/AfterPark` (engine) | after a hold: an issue asks for a branch, the version PR ends the lane |
| `Lane/WaitLower` (engine) | "so lower layers merge and release first" — order between children |
| `Lane/GoOn` | an earlier (lower-layer) lane did not release: a person chooses go on or stop (patterns "An order between children") |
| `Lane/Report` (engine) | "A child gives its parent only how it ended": result to `shared/lanes/<repo>.json`, `shared/done/<repo>.json` |
| `Gather` (engine) | the lanes' shared results into `results.json` for `Handoff` |
| `Close` (engine) | the root's end by the results |

## Required contents

| Item | Carried by → writer |
|---|---|
| handback: repository, pull request, head SHA, ticket | `handback` (Fix / VersionPr / GateFix → `prInfo` by trigger) |
| verdict: each finding with severity and reason | `verdict.findings[]` (Judge) |
| verdict: for each fix, the record row and the `<!-- gate: ... -->` line | `verdict.fixes[] {row, gateLine}` (Judge) → Land posts them |
| verdict: the decision | `verdict.decision` (Judge) |
| release mechanics: version PR, publish job, first publish | `release.md` `## Version pull request`, `## Publish job`, `## First publish` (Prepare) |
| progress comment: the table, Waiting on human lines | `progress.md` (Handoff) |
| note: table issue → PR → release | `handoff.md ## Issues` (from `results.json`) |
| note: gate findings fixed before merging | `handoff.md ## Fixed before merging` (from `landed.fixed`) |
| note: every issue filed along the way | `handoff.md ## Filed` (from `landed.filed`) |
| note: numbered Waiting on human list | `handoff.md ## Waiting on human` (from `parked`, `release`) |

## Done when

| Kind of item | Check |
|---|---|
| Collect: issue in exactly one lane or set aside with a reason | `Collect` trigger |
| Lanes: every lane running, none overlap | `Collect` trigger (overlap) + `RunLanes` handler (all spawned in one visit) |
| A pull request: merged with record posted | `Land` trigger |
| A pull request: left open with `Waiting on human` on its issue | `Park` trigger (`parked.comment` starts `Waiting on human`) |

## Otherwise / if not

| Sentence | Route |
|---|---|
| issue not open / claimed / duplicate | `setAside` with reason (no route; data) |
| no issue left in any lane | `Collect:nothingToDo` → `Gather` → `Handoff` → end `nothingToDo` |
| "where that push is refused, the lane merges the previous PR's squashed head" | inside `Fix` (agent's own) |
| critical finding open after three passes | `Judge:waitingOnHuman` (trigger forces at pass 3) |
| brand-new package | `AfterGate:newPackage` → `Park` |
| a 404 for an existing package | `Release:trustMissing` → `Report` |
| "if the list is not empty, label …; A Wayfinder ticket …" | inside `Handoff` (two ways, fake ticket type switches) |
| "Write a handoff note only when the issues can't hold what is left" | `handoff.md` optional; a path with many waits writes it |
| "If the same flake fails on main and skips a deploy" | inside the agents (prompt only, untested) |

## Ends

| End (root) | Required | Routes in |
|---|---|---|
| `resolved` | every collected issue merged and closed, every lane released; Progress comment posted | `Close` |
| `waitingOnHuman` | the Progress comment lists each waiting item with exact steps; `report.md` leads with it; ticket labelled (or Wayfinder comment) | `Close` |
| `nothingToDo` | every issue set aside with its reason, reported | `Close` (from `Collect:nothingToDo`) |
| `failed` / `timedOut` | engine: `Collect` or `Handoff` failed | `Collect`, `Handoff` |
| `childFailed` | engine: a lane failed (an agent in it could not work) | `RunLanes` |

Lane ends: `laneDone` (every issue merged, released), `laneWaiting` (something waits on a human, or the rest was set aside); `failed`/`timedOut` → the root's `childFailed`.

## Loops

| Loop | Bound |
|---|---|
| Per issue (`Pick` → … → `Land` → `Pick`) | list length |
| Re-verify (`Judge:reverify` → `GateFix` → `Review`) | three passes (source), pass counted in `pass` |
| Fix/VersionPr/GateFix handback check (CI not green, bad SHA) | `tries` 3 → `checkFailed` → `Park` (PR left open, Waiting on human) |
| Judge verdict check (merge with an open critical, missing parts) | `tries` 3 → `checkFailed` → `Park` |
| BranchAsk: empty / same branch name | asked until given (`unusable`) |
| Lanes in order by layer | `WaitLower` waits on `shared:/done/*` |

## Cast

| Role | Kind |
|---|---|
| `human` | the person who named the issues; answers `BranchAsk`, `GoOn`; `out of run` for every `Waiting on human` item (end `waitingOnHuman`) |
| `coordinator` | the session ("you"): `Collect`, `Judge`, `Release`, `Handoff`, `RunLanes`, `Gather` |
| `lane` | one subagent per repository: `Prepare`, `Fix`, `GateFix`, `VersionPr`, `Land`, `Park` |
| `reviewer` | one fresh reviewer per pass: `Review` |
| `ci` | the code host's checks (`out of run`: read through `forge`) |
| `publisher` | the publish job and npm (`out of run`: read through `forge`) |

Per event its initiator: `collected`/`nothingToDo` coordinator; `prepared` lane; `handedBack` lane (CI green per `ci`); `reviewed` reviewer; `merge`/`reverify`/`waitingOnHuman` coordinator; `fixed` lane; `landed` lane; `parked` lane; `released`/`trustMissing` coordinator (`trustMissing` reported by publisher: assumed); `branchGiven`/`setAsideRest` human; `goOn`/`stop` human; `handedOff` coordinator; `newPackage`/`landIssue`/`landRelease`/`next`/`allDone`/`lowerDone`/`lowerMissing`/`issueHeld`/`releaseHeld`/`laneDone`/`laneWaiting`/`gathered`/`resolved`/`waitingOnHuman`(root)/`nothingToDo`(root) data decisions.

## Goals

Root outcome: "Every collected issue is merged and closed, or waits on a human with the exact steps; the root ticket has the Progress comment; report.md says the same, blocked items first."

- Issues collected, checked, ordered into lanes → `Collect` (`lanes`, `setAside`).
- Each issue merged with record posted and closed → `Lane/Land` (via `Gate` approval).
- Each issue waiting on a human with its exact steps → `Lane/Park`.
- Each repository released and versions confirmed on npm → `Lane/Release`; first publish → `Park`; trust missing → `Release:trustMissing`.
- Lane results handed to the root → `Lane/Report` → `Gather`.
- Progress comment, handoff note, label, report → `Handoff`.
- The end chosen from the facts → `Close`.

Actions and their roles:

- "the session claims each issue" → `Lane/Fix` (lane) claims through `forge issue claim` (per issue-tracker.md); the source assigns claiming to the session, the lane does it at the start of its work (note).
- "findings become new issues" (out-of-scope problems) → `Lane/Land` (lane) files `verdict.outOfScope` after a duplicate check.
- "file the flake in the project's tracker" → the agent meeting it (`Fix`, `GateFix`, `VersionPr`, `Release`).
- "You merge it" (version PR) → `Lane/Release` (coordinator).
- "Comment `Waiting on human: first publish`" → `Lane/Park` (lane, kind release) (note: the source does not say who; the lane, which posts every other hold).
