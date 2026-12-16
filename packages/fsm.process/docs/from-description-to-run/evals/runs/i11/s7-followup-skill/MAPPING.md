# MAPPING: `followup` skill → `Followup` + `Lane`

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). Library: `processes/Followup` (root, the session) and `processes/Lane` (one child per repository).

Start parameters of `Followup`: `request` (what the human names), `tracker` (the issue tracker: a fake folder), `repos` (the git host: a folder of bare origins), `checkouts` (where clones go), `docs` (folder holding `docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`, `docs/process/handoffs.md`, `docs/projects.md`), `laneBrief`, `reviewerBrief` (the two linked briefs), `bin` (folder of the fake host/tracker/npm command lines).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | start parameter `request` (a skill started with words) | parameter |
| 2 | "Read those four before step 1" | every agent prompt names `docs`; `Collect` reads them first | agent checklist |
| 3 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate" | `Followup/Collect` checklist; failing issues go to `setAside` with a reason | agent work |
| 4 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Collect` → `lanes` (ordered by `layer`); checked by `Collect` trigger (layers non-decreasing) | agent work + check |
| 5 | "bugs before features; an issue that another one builds on before that other one; by issue number" | `Collect` order; trigger checks bug-before-feature and every `buildsOn` before its dependant (needs an order with no cycle: (engine) check) | agent work + check |
| 6 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` trigger: every `found` ref in exactly one lane or in `setAside` with a non-empty reason; else send back (bounded, 3 tries → `checkFailed`) | check, loop |
| 7 | "In the cloud, attach it with `add_repo` … clone it, and register it" | `Followup/Prepare`: clone the fake origin `repos/<repo>.git` into `checkouts/<repo>` (local equivalent of add_repo) | agent work |
| 8 | "List its deferred bugs" | `Prepare` → `prepared[].deferredBugs` | agent work |
| 9 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works" | `Prepare` → `prepared[].release` | agent work |
| 10 | "Lanes get one branch name per repository: the session branch" | `Lanes` handler passes `branch` (parameter `branch`, default `claude/followup`) | code |
| 11 | "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head" | `Lane/Fix` prompt checklist | agent checklist |
| 12 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back" | `Lane/Park` (comment `Waiting on human`, PR left open) then `Lane/AskBranch` | agent work |
| 13 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `Lane/AskBranch` form (addressee `human`); a branch equal to a blocked one is unusable → asked again (asked-until-given loop); declined → lane stops, the rest `notStarted` | person, loop |
| 14 | "Write the lane brief from LANE-BRIEF.md into the scratchpad" | `out of scope` as a step (scratchpad is the source's runtime); the brief is parameter `laneBrief`, read by every lane agent prompt | parameter |
| 15 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` spawns one `Lane` per lane, key `lane-<repo>`, parameters `repo, checkout, branch, issues, release, …` | parallel group |
| 16 | "Split a lane of more than about seven issues into sequential batches … The last batch owns the release" | `out of scope`: exists only for an agent's context window | – |
| 17 | "Done when every lane is running and none of their issues overlap" | `Collect` trigger (no ref in two lanes) + `Lanes` spawning every lane | check |
| 18 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Fix` (claim, tests first, fix, PR, CI green) → `pr`, `headSha`, `ci`, `ref`; trigger: `ci` green → `handedBack`, red → `ciRed` (→ `Park`: no retry, the PR exists: an outside effect), wrong ref → `failed` | agent work |
| 19 | "`docs/process/prevention.md` requires tests first" | `Fix` prompt checklist | agent checklist |
| 20 | "Launch one fresh reviewer … with REVIEWER-BRIEF.md. Name the risk the change carries, and ask the reviewer to try to break it" | `Lane/Gate/Review` (agent, parameter `reviewerBrief`, input `current.risk`) → `review.md`, `findings`, `reviewedSha` | agent work |
| 21 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Review` inputs `lastReviewedSha`, `earlierFindings` | agent checklist |
| 22 | "Judge every finding yourself, by the rubric" (class d rule; production-path rule; fail-open rule) | `Lane/Gate/Judge` (agent) → `judged` (severity, reason per finding), `decision`; trigger checks: every finding judged; class d not below critical; failOpen not below high; a critical never with `merge`/`fixThenMerge`; else send back (bounded 3 → `checkFailed` → `Park`) | agent work, check, loop |
| 23 | "Ask the reviewer to reproduce the fix through the shipped dependencies" | `Judge` decision `reproduce` → `Review` again (counts as a pass) | loop |
| 24 | "cheap fail-open fixes ride along in the same pull request" | `Judge` prompt; its fix list | agent checklist |
| 25 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Judge` → `verdict.md` (file), carried to `FixFindings`/`MergeIssue` | agent work |
| 26 | "merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `Judge` events `merge`, `fixThenMerge`, `reverify`, `waitOnHuman`; `FixFindings` (agent) → `fixedMerge` / `fixedReverify`; a `reverify`/`reproduce` at pass 3 becomes `waitOnHuman` (trigger) | decision, loop (bound 3 passes) |
| 27 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/MergeIssue` (agent) → `posted.md`, `mergedRef`, `mergeSha`; trigger raises `position` | agent work |
| 28 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `MergeIssue` trigger (mergedRef = current ref, posted.md names the record); `Park` trigger (parkedRef = current ref, posted.md has `Waiting on human`) | check |
| 29 | "A lane's last step hands back its repository's version pull request ('version packages')" | `Lane/VersionPr` (agent), entered from `Pick` when the lane merged ≥ 1 PR (`release`), skipped otherwise (`noRelease`) (engine: no changes, no version PR) | agent work |
| 30 | "Run the gate on it like any other pull request" | the same `Gate` composite, `kind: "release"`; `RouteApproved` (engine) routes by `kind` | shared composite |
| 31 | "You merge it, then wait for the `publish` job on the merge commit" | `Followup/Publish` (agent), one repository after another in layer order (`PickRelease`) | per-item sequence |
| 32 | "Confirm the new versions with `npm view`" | `Publish` → `versions`; trigger: `published` needs every package version listed | check |
| 33 | "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `Publish` → `releaseStatus: firstPublish` → event `firstPublishNeeded` | agent work |
| 34 | "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'" | `Publish` → `releaseStatus: trustMissing` → event `trustMissing` | agent work |
| 35 | "Checkpoint the root ticket first: a `Progress:` comment with the table … and `Waiting on human:` lines" | `Followup/DraftHandoff` drafts `progress.md` (checked: a row per issue, a `Waiting on human:` line per waiting item; check fails at once), `Followup/PostHandoff` posts it | agent work |
| 36 | "Write a handoff note … only when the issues can't hold what is left" | `DraftHandoff` → optional `handoff.md`, `noteNeeded` | agent work |
| 37 | "commit it in the session's root pull request" / "comment one line on the root ticket linking the note" | `PostHandoff` checklist | agent work |
| 38 | Note contents: "a table of issue → pull request → release" | `handoff.md` / `progress.md` table, from `laneResults` (per issue `pr`) and `releases` | file |
| 39 | "the gate findings that were fixed before merging" | `laneResults[].issues[].fixed` (from `Judge` `judged` with `fix`), carried by `MergeIssue` trigger into `results` | variable |
| 40 | "every issue filed along the way" | `Fix`/`Review` output `filed` → `results[ref].filed` | variable |
| 41 | "the numbered Waiting on human list" | `laneResults` waiting items + `releases` waiting items → `waiting` (built by `Gather`/`DraftHandoff` trigger) | variable |
| 42 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `PostHandoff` → `labelled` (`ready-for-human` / `wayfinder-comment` / `none`); trigger checks it against `waiting` and `rootWayfinder` | agent work, check |
| 43 | "report the same to the human, leading with what is blocked on them" | `Followup/Tell` (code) → `report.md`, ends `done` or `waitingOnHuman` | code |
| 44 | "CI flakes. Re-run only the failed jobs, and file the flake" | `Fix` prompt checklist (→ `filed`) | agent checklist |
| 45 | "If the same flake fails on `main` and skips a deploy, raise it on its issue" | `Fix` prompt checklist | agent checklist |
| 46 | "Problems outside an issue's scope … become new issues … after a duplicate check" | `Fix`/`Review` prompts → `filed` | agent checklist |
| 47 | "Shared container … own ports (port 0); reviewers work in their own scratch clones; stop only processes you started" | `Fix`, `Review` prompt checklists | agent checklist |
| 48 | "subagents return their findings as text in their final message" | `out of scope`: the agents return outputs through the engine | – |
| 49 | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit" | `Fix`, `Publish` prompt checklist (how to wait); the 10-minute limit is the source's runtime: `out of scope` | agent checklist |
| 50 | (engine) collected list empty after the checks | `Collect` event `nothingToDo` → `DraftHandoff` | decision |
| 51 | (engine) join of all lanes | `Lanes` trigger on `job:*`; `Gather` (code) reads `shared/lanes/<repo>.json` | join |
| 52 | (engine) no root ticket (a list was named) | `HasRoot` decision: `noRoot` → `Tell` | decision |
| 53 | (engine) a lane's result | `Lane/Report` (code) writes `shared/lanes/<repo>.json` | code |

The coordinator / lane split (sentences "which **you** run … because lanes have no Agent tool", "You merge it") is the source's runtime: the gate runs inside each lane child (`out of scope` as a split; the work is modelled). The merge+publish of version PRs stays at the root so lower layers release first.

## Outside resources

| Resource | Parameter | Fake |
|---|---|---|
| Issue tracker (issues, comments, claims, labels) | `tracker` | `fixtures/tracker/issues.json` + `fixtures/bin/tracker` (appends `log.jsonl`) |
| Git host (origins, PRs, CI, merge, publish job) | `repos`, `bin` | `fixtures/repos/<repo>.git` (bare, built by `setup.sh`) + `fixtures/bin/host` (appends `fixtures/host/log.jsonl`) |
| npm registry | `bin` | `fixtures/bin/npm-view` reading `fixtures/.server/registry.json` |
| Process docs (four + projects + handoffs) | `docs` | `fixtures/docs/…` |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `laneBrief`, `reviewerBrief` | `fixtures/docs/LANE-BRIEF.md`, `fixtures/docs/REVIEWER-BRIEF.md` |

## Done-when checks

| Done when | Item | Trigger |
|---|---|---|
| every issue in exactly one ordered lane, or set aside with a reason | collect | `Collect` |
| every lane is running and none of their issues overlap | lanes | `Collect` (overlap), `Lanes` (spawned keys) |
| a PR merged with its record posted | issue PR | `MergeIssue` |
| a PR left open with `Waiting on human` on its issue | issue PR / version PR | `Park` |
| hand back once CI on that head is green | issue PR | `Fix` (`ci`), `FixFindings` (`ci`) |
| release: npm serves the versions | version PR | `Publish` (`versions` lists every package) |

## Ends

| End (root event) | Requires | Routes in |
|---|---|---|
| `done` | every issue merged and closed (or set aside), releases published, nothing waiting; report written | `Tell` |
| `waitingOnHuman` | the numbered list posted (`Progress:` comment) and, with a root ticket, `ready-for-human` label or Wayfinder comment; report leads with it | `Tell` |
| `failed` | engine: an agent could not do the work (tracker missing, …) | `Collect`, `Prepare`, `Publish`, `DraftHandoff`, `PostHandoff` |
| `checkFailed` | `Collect` could not order the lanes in 3 tries | `Collect` |
| `childFailed` | a lane failed (an agent could not work an issue) | `Lanes` |

## Loops

1. `Collect` send-back (no person, bound 3 tries → `checkFailed`).
2. Gate passes `Review → Judge → (FixFindings) → Review` on `reverify`/`reproduce`, bound 3 passes → `waitOnHuman`.
3. `Judge` send-back (no person, bound 3 tries → `checkFailed` → `Park`).
4. `Pick` over the lane's issues (per-item sequence).
5. `AskBranch` asked until a usable (new) branch name is given, or declined.
6. `PickRelease` over approved version PRs (per-item sequence).

## People

| Person | Asking state |
|---|---|
| the human (names the issues) | start parameter `request` |
| the human (another branch name) | `Lane/AskBranch` (the lane's join waits for it) |
| the human (Waiting on human steps: first publish, trusted publisher, open criticals) | `out of run`: the run ends `waitingOnHuman` with the list posted |

## Goals

Root `Followup` outcome: "Every follow-up issue is merged and closed or waiting on human with exact steps; each repository with merged work is released or waiting on human; the root ticket carries the progress checkpoint; report.md leads with what is blocked."
- issues collected, ordered, set aside → `Collect`
- repositories cloned, release mechanics noted → `Prepare`
- every issue merged/closed or waiting → `Lanes` (children `Lane`)
- lane results gathered → `Gather`
- each approved version PR merged and published, or waiting → `PickRelease`, `Publish`
- progress checkpoint and note drafted → `DraftHandoff`; posted and labelled → `HasRoot`, `PostHandoff`
- report → `Tell`

Child `Lane` outcome: "shared/lanes/<repo>.json lists each issue merged, waiting or not started, and the version PR approved, blocked or none."
- next issue or end of lane → `Pick`
- PR with green CI → `Fix`
- PR gated → `Gate`
- issue merged and closed → `RouteApproved`, `MergeIssue`
- issue / version PR left open with Waiting on human → `Park`
- branch for the rest → `AskBranch`
- version PR gated → `VersionPr`, `Gate`, `RouteApproved`
- result → `Report`

Composite `Gate` outcome: "The PR's findings are judged; the PR is approved to merge or blocked waiting on human."
- review.md + findings → `Review`
- verdict.md + decision → `Judge`
- fixes pushed with green CI → `FixFindings`
- approved → `Approved`; blocked → `Blocked`
