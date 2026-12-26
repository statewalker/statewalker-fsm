# MAPPING — Follow-up (s7-followup-skill)

Source: the `followup` agent skill ("Resolve a set of follow-up issues across projects, one by one: claim, fix, gate, merge, release, hand off."). Two processes: `Followup` (the root, the coordinating session) and `Lane` (a child per repository and round: one lane working its issues in sequence, with the shared `Gate` composite inside).

Start parameters of `Followup`: `request` (what the human names: a root ticket `owner/repo#n` or a list of `owner/repo#n` references), `docs` (the folder holding the linked documents the steps work from), `branch` (the session branch).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | `Followup` parameter `request` | start parameter |
| "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | `Followup/Collect` | agent work (coordinator), checklist of one state |
| "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Followup/Collect` | same state's checklist (`collection.lanes[].layer`) |
| "Within a repository, order the issues: 1. bugs before features; 2. an issue that another one builds on before that other one; 3. by issue number." | `Followup/Collect` | same state's order, checked by its trigger |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Followup/Collect` trigger | check (`collected`, `revise`, `checkFailed`) |
| (engine) every issue set aside: nothing to work | `Followup/Collect` event `nothingToDo` | end (assumed name) |
| "the session claims each issue" / "`docs/agents/issue-tracker.md` defines the claims" | `Followup/Claim` | agent work (coordinator), an outside effect with a record |
| "attach it with `add_repo` and `access: "push"`, clone it, and register it" | `Followup/Prepare` | agent work: the local equivalent, a clone of the fake origin into `scratch/` |
| "List its deferred bugs." | `Followup/Prepare` | same state (`preparation.repos[].deferredBugs`) |
| "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | `Followup/Prepare` | same state (`preparation.repos[].release`) |
| "Start one background lane per repository, all at once." | `Followup/Lanes`, child `Lane` | per-item children (one per repository and round), a join on `job:*` |
| "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed"." | `Followup/Lanes` handler → `Lane` parameters `repo`, `issues` (with `notes`), `release` | spawn parameters |
| "Lanes get one branch name per repository: the session branch." | `Followup` parameter `branch` → `Lane` parameter `branch` | parameter |
| "A lane is one subagent working one repository's issues strictly in sequence." | `Lane/Pick`, `Lane/Land` (raises `position`) | per item, one after another (decision `Pick`: `next`, `done`) |
| "A lane restarts that branch from `origin/main` only after its previous pull request has merged ... `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Lane/Fix` | agent work (lane), in its prompt |
| "`docs/process/prevention.md` requires tests first" | `Lane/Fix` | same state: `handback.testSha` (the failing-test commit) checked by its trigger |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Lane/Fix` trigger | check (`handedBack` needs `ci: "green"`, a 40-hex `headSha`, `ticket` = current issue) |
| "Launch one fresh reviewer in the background with REVIEWER-BRIEF.md. Name the risk the change carries, and ask the reviewer to try to break it" | `Lane/Gate/Review` | agent work (reviewer) |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Lane/Gate/Review` inputs `reviewedSha`, `gateRecords` | prompt |
| "Judge every finding yourself, by the rubric" (class d for new authority; a test off the production path is no evidence; a fail-open "below the gate" note is high) | `Lane/Gate/Judge` | agent work (coordinator), checked by its trigger |
| "Ask the reviewer to reproduce the fix through the shipped dependencies." | `Lane/Gate/Judge` event `reproduce` → `Lane/Gate/Review` | loop (counted in passes) |
| "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Lane/Gate/Judge` output `verdict` | variable read by `Land`, `Fix`, `Park` |
| "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Lane/Gate/Judge` events `merge`, `fix`, `waitingOnHuman`, `passesSpent` | decision by the judge, bounded |
| "Run the gate on it like any other pull request." (the version pull request) | `Lane/Gate` entered from `Fix` (`kind: "issue"`) and from `VersionPr` (`kind: "release"`) | a shared chain; exits routed by `kind` in `Lane/MergeRoute`, `Lane/FixRoute` (events `issue`, `release`) |
| "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Land` | agent work (lane), an outside effect with a record; then `Pick` |
| "merge after a fix" / "cheap fail-open fixes ride along in the same pull request" | `Lane/Land` | applies `verdict.fixes` before merging (`landing.fixed`) |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `Lane/Land` trigger (`landed`), `Lane/Park` trigger (`parked`) | checks |
| "A pull request left open blocks the branch ... on `Waiting on human`, or when a critical finding is still open after three passes. The lane then stops for that repository and hands back." | `Lane/Park` → `Lane/Report` | agent work (lane) posting the Waiting on human comment; the lane ends |
| "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/Gather` (event `blocked`), `Followup/NewBranch`, then `Followup/Lanes` again (round 2) | a decision, a person's step re-asked until usable, a later round of children |
| "Order the repositories by layer ... so lower layers merge and release first." with "Start one background lane per repository, all at once." | `Lane/AwaitLower` | a wait on shared facts (see Conflicts) |
| "A lane's last step hands back its repository's version pull request ("version packages")." | `Lane/VersionPr` | agent work (lane), checked |
| "You merge it, then wait for the `publish` job on the merge commit" / "Confirm the new versions with `npm view`." | `Lane/Publish` | agent work (coordinator), an outside effect with a record |
| "A brand-new package: a human must publish its first version ... Leave the version pull request ... open ... Comment `Waiting on human: first publish of <package>`" | `Lane/Publish` event `firstPublishNeeded` | an end of the story, routed to `Report` |
| "A 404 for a package that already exists means npm has no trusted publisher ... Comment the `npm trust github …` commands and "re-run the failed publish job"." | `Lane/Publish` event `trustMissing` | an end of the story, routed to `Report` |
| "A green job is not proof that npm serves the versions." | `Lane/Publish` trigger | `released` needs every `release.versions[].npm: true` |
| (engine) a lane's result for the coordinator | `Lane/Report` | code: shared `lanes/<slug>-r<round>.json` and the release fact |
| (engine) an agent step of the lane that failed, or whose check gave up | `Lane/Stopped` | pass-through recording `stopped`; the lane ends `notDone` (children.md 6: the other lanes' merges survive) |
| (engine) lanes' results gathered | `Followup/Gather` | code: reads the round's results, decides `blocked` / `gathered` |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Compose` (writes `progress.md`), `Followup/Handoff` (posts it) | code, then agent work (coordinator) |
| "report the same to the human, leading with what is blocked on them." | `Followup/Compose` (writes `report.md`) | code: the run's report |
| "Write a handoff note ... only when the issues can't hold what is left ... commit it in the session's root pull request." | `Followup/Handoff` (optional `handoff-note.md`, `handoff.note`) | agent work, its judgment |
| "comment one line on the root ticket linking the note; if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Followup/Handoff` trigger | check of `handoff.noteComment`, `handoff.label`, `handoff.wayfinderComment` |

## Items of required-contents lists

| item | carried by |
| --- | --- |
| handback: a repository | `handback.repo` (Fix), checked equal to `repo` |
| handback: a pull request | `handback.pr` → `pr` |
| handback: a head SHA | `handback.headSha` → `head` |
| handback: a ticket | `handback.ticket`, checked equal to `issue.ref` |
| handback: CI green on that head | `handback.ci` = `green` |
| verdict: each finding with its judged severity and reason | `verdict.findings[]` (`id`, `severity`, `class`, `reason`) |
| verdict: for each fix, the exact record row and the gate line | `verdict.fixes[]` (`row` starting `|`, `gateLine` `<!-- gate: … -->`) |
| verdict: the decision | `verdict.decision` |
| lane prompt: repository, checkout, ordered issues, per-issue notes | `Lane` parameters `repo`, `branch` (the checkout is the agent's clone in `scratch/`), `issues[].notes`, `release.firstPublish` |
| handoff note: a table of issue → pull request → release | `handoff-note.md` table, from `progress.md` (Compose) |
| handoff note: the gate findings that were fixed before merging | `handoff-note.md` "Gate findings fixed", from `laneResults[].merged[].fixed` |
| handoff note: every issue filed along the way | `handoff-note.md` "Issues filed", from `laneResults[].filed` |
| handoff note: the numbered Waiting on human list | `handoff-note.md` numbered list, from `waitingList` |
| Progress comment: the table and `Waiting on human:` lines | `progress.md` (Compose), posted verbatim by `Handoff` |

## Done-when, otherwise, ends, loops

| row | route |
| --- | --- |
| Collect: done when every issue sits in exactly one ordered lane or is set aside with a reason | `Collect` trigger: `collected`; wrong → `revise` back to `Collect` (loop, bounded: `checkFailed` on the third) |
| Collect: no issue left in any lane | `nothingToDo` end |
| Collect / Claim / Prepare / Handoff: the agent fails (a ticket or tracker it cannot read) | root `failed` end |
| Claim: the record misses a laned issue | `revise` once (re-read the tracker, fix the record only), then `checkFailed` with `facts.claimed` naming what the tracker holds (loop, bound 2) |
| Prepare: a repository with no release mechanics noted | `revise` back to `Prepare`, `checkFailed` on the third (loop, bounded) |
| Lanes: a lane crashed | `childFailed` end (untested: every agent failure of a lane is routed to `Stopped`) |
| Gather: a lane left a pull request open with issues still to do | `blocked` → `NewBranch` |
| NewBranch: an answer missing a repository's branch or reusing the old one | `unusable` back to `NewBranch` with a note (loop, unbounded: the human may decline) |
| NewBranch: the human gives branches | `branchesGiven` → `Lanes` (next round, the rest of each blocked lane) (loop) |
| NewBranch: the human declines | `declined` → `Compose`; the rest of those lanes listed as not started (`branchDeclined`) |
| Handoff: a record breaking the label / note / checkpoint rules | `revise` once, then `checkFailed` (loop, bound 2) |
| success | `handedOff` end (every issue merged and closed, or listed Waiting on human, or not done with its reason, reported) |
| Lane Pick: issues left | `next` → `Fix`; none left → `done` → `AwaitLower` (loop per item) |
| Fix: handback not green, no test-first commit, wrong ticket, or head unchanged after a fix | `revise` back to `Fix`, `checkFailed` on the third (loop, bounded) → `Stopped` |
| Fix: the agent fails (CI cannot go green, a repository it cannot work in) | `failed` → `Stopped` |
| Review: findings not about the current head, or malformed | `revise` back to `Review`, `checkFailed` on the third → `Stopped` (loop, bounded) |
| Judge: a verdict breaking the rubric (class d, fail-open high, production path, critical not merged, fixes without row or gate line) | `revise` back to `Judge`, `checkFailed` on the third → `Stopped` (loop, bounded) |
| Judge: re-verify (or reproduce) below three passes | `fix` → `FixRoute` → `Fix` / `VersionPr` → `Gate` again; `reproduce` → `Review` (loop, bounded by `passes`) |
| Judge: re-verify or reproduce at the third pass | `passesSpent` → `Park` (the source's own bound: Waiting on human) |
| Judge: waiting on human | `waitingOnHuman` → `Park` |
| Land: record not matching (not merged, not closed, no record, a fix missing) | `revise` once, then `checkFailed` → `Stopped` with `facts.landing` (loop, bound 2) |
| Park: no `Waiting on human:` comment recorded | `revise` once, then `checkFailed` → `Stopped` (loop, bound 2) |
| AwaitLower: every lower-layer lane released | `lowerReleased` → `VersionPr`; one did not → `lowerNotReleased` → `Report` (Waiting on human: release after the lower layer) |
| VersionPr: not a "version packages" PR with green CI, or unchanged after a fix | `revise`, `checkFailed` on the third → `Stopped` (loop, bounded); `failed` → `Stopped` |
| Publish: versions not confirmed by `npm view`, or a waiting comment missing its words | `revise` once, then `checkFailed` → `Stopped` (loop, bound 2); `failed` → `Stopped` |
| Publish: released | `released` → `Report` |
| Lane end | `reported` (every route ends through `Report`): its status `released`, `waiting` or `notDone` is in the shared result |
| end `handedOff` requires (every route in: `Handoff:handedOff`) | `progress.md` and `report.md` written; the root ticket checkpointed when there is one; labelled `ready-for-human` (or a Wayfinder comment) when the Waiting on human list is not empty |
| end `nothingToDo` requires | every issue set aside with a reason (`setAside`) |

## Conflicts (two sentences deciding one case)

| sentences | case | chosen | checked by |
| --- | --- | --- | --- |
| "1. bugs before features" vs "2. an issue that another one builds on before that other one" | a bug building on a feature | the dependency first (more specific, and the only order that can be built); `Collect` prompt, stand-in and trigger sort by builds-on, then bugs, then number | path `two-lanes` (`acme/base#6` after `acme/base#4`) |
| "Start one background lane per repository, all at once" vs "Order the repositories by layer ... so lower layers merge and release first" | two lanes of different layers | lanes start at once and merge on their own; a higher layer's release (`VersionPr` onwards) waits in `AwaitLower` for every lower layer's release fact | paths `two-lanes` (the wait), `trust-lower` (the lower one not released) |
| "if the list is not empty, label the ticket `ready-for-human`" vs "A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | a Wayfinder root ticket with a non-empty list | the Wayfinder rule (more specific) | path `branch-declined` |
| "the lane posts the record, merges with `expectedHeadSha`" (step 4) vs "You merge it" (step 5, version PR) | who merges | issue PRs: `Land` (lane); the version PR: `Publish` (coordinator) | paths `two-lanes` |

## Sentences moved or left out

| sentence | where / why |
| --- | --- |
| "Read those four before step 1. This skill repeats none of them." | the prompts of the states using each document name it under `docs`; reading is the agent's own work |
| "the gate ... which you run for every pull request, because lanes have no Agent tool to launch a reviewer" | out of scope: a runtime split; the gate is modelled as `Gate` inside `Lane`, its roles kept (reviewer, coordinator) |
| "In the cloud, attach it with `add_repo` ... and register it" | mapped to its local equivalent: clone the fake origin (outside.md) |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad." | out of scope: the lane brief is the lane states' prompts; LANE-BRIEF.md is a linked document under `docs/skill/`, read by `Fix` |
| "Split a lane of more than about seven issues into sequential batches ... The last batch owns the release." | out of scope: input cut to fit a model's context (agents.md); the lane works every issue, its last step owns the release |
| "Done when every lane is running and none of their issues overlap." | `Collect`'s check (each issue in exactly one lane); `Lanes` spawns every lane at once |
| "using a background until-loop" / "Waiting. Use a background bash until-loop ... Pollers in the foreground hit the 10-minute limit." | out of scope: the runtime's way of waiting; the waiting is the agent's own work in `Fix`, `Land`, `Publish` |
| "CI flakes. Re-run only the failed jobs, and file the flake ...; never retry inside a test or push an empty commit. If the same flake fails on main and skips a deploy, raise it on its issue." | `Fix` and `Land` prompts; a filed flake is returned in `handback.filed` / `landing.filed` |
| "Problems outside an issue's scope, found by a lane or a reviewer, become new issues ... after a duplicate check. They never ride along in an unrelated pull request." | lane: `Fix` prompt (`handback.filed`); reviewer: `Review` returns them as findings marked `outOfScope`, `Judge` files them (`verdict.filed`) |
| "Shared container. ... own ports (port 0); reviewers work in their own scratch clones; stop only processes you started; subagents return their findings as text" | out of scope: runtime rules of a shared container; the scratch clone is in the `Review` prompt (outside.md: `scratch/`), findings return as the variable `findings` |
| "Keep it to what the next session needs to continue, and link what the pull requests and issues already say." | `Handoff` prompt |
| "`docs/process/README.md` sets the landing order and the release; `merging.md` defines the gate" | linked documents under `docs/process/`, read by `Collect`, `Judge`, `Land`, `Publish` |

## Outside resources

| resource | parameter / fake | who acts on it |
| --- | --- | --- |
| the tracker (issues, comments, labels, claims) and the git host (pull requests, CI checks, merges, the publish job) | the `gh` CLI on `PATH` (`fixtures/bin/gh` → `$FIXTURES/.server/gh.mjs`, its log `fixtures/.server/log.jsonl`) | agents: `Collect`, `Claim`, `Prepare`, `Fix`, `Review`, `Judge`, `Land`, `Park`, `VersionPr`, `Publish`, `Handoff` |
| the repositories | bare git origins under `$FIXTURES/.server/git/`, found through `gh repo view <repo> --json url` | agents clone into `scratch/` |
| npm | the `npm` CLI on `PATH` (`fixtures/bin/npm` → `$FIXTURES/.server/npm.mjs`) | `Publish` |
| the linked documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md`) | start parameter `docs` = `$FIXTURES/docs` (short fakes from what the source says of them) | every agent prompt names the ones it uses |

## Cast

| role | states | sends |
| --- | --- | --- |
| coordinator (the session) | `Collect`, `Claim`, `Prepare`, `Lanes`, `Gather`, `Compose`, `Handoff`, `Judge`, `Publish` | `collected`, `nothingToDo` (Collect's check), `claimed`, `prepared`, `joined` (the join), `blocked`, `gathered` (the handler's decision), `composed` (the handler), `handedOff`; `merge`, `fix`, `reproduce`, `waitingOnHuman` (the judge's verdict, passed by its check); `released`, `firstPublishNeeded`, `trustMissing` |
| lane | `Fix`, `Land`, `Park`, `VersionPr` | `handedBack`, `landed`, `parked` |
| reviewer | `Review` | `reviewed` |
| human | `NewBranch` | `branchesGiven`, `declined`; out of run for every Waiting on human step (the run ends handing them off: `handedOff`) |
| (check) | the agent states' triggers | `revise`, `checkFailed`, `unusable` (NewBranch's check), `passesSpent` (Judge's bound) |
| (decision, engine) | `Pick`, `MergeRoute`, `FixRoute`, `AwaitLower`, `Stopped`, `Report` | `next`, `done`, `issue`, `release`, `lowerReleased`, `lowerNotReleased`, `stopped`, `reported`; engine: `failed`, `childFailed` |
| npm, CI (outside systems) | read by `Fix`, `Land`, `Publish` | none (their state is read by agents) |

Every event has one sender: `revise`/`checkFailed` of each agent state are its check's; a sender the source does not name (`Gather`'s decision, the `unusable` check) is the coordinator's (assumed), in `RESULT.md`.

## Goals

- `Followup`'s outcome "every collected issue is merged and closed, or listed Waiting on human with the human's exact steps, or set aside or not done with its reason": `Collect` (lanes, set-asides), `Claim` (claims), `Prepare` (release notes per repository), `Lanes` + `Lane` (each issue's end, each release), `Gather` + `NewBranch` (the rest of a blocked lane), `Compose` (`progress.md`, `report.md`), `Handoff` (checkpoint, note, label).
- "the root ticket carries a `Progress:` comment" when there is a root ticket: `Handoff` (coordinator), checked through `handoff.checkpoint`.
- "labelled `ready-for-human`, or a Wayfinder comment, when the list is not empty": `Handoff`.
- "report.md leads with what is blocked on the human": `Compose`.
- `Lane`'s outcome "shared `lanes/<slug>-r<round>.json` holds each issue's PR and end, the release and the Waiting on human lines": `Pick`, `Fix`, `Gate`, `MergeRoute`, `FixRoute`, `Land`, `Park`, `AwaitLower`, `VersionPr`, `Publish`, `Stopped`, `Report`.
- `Gate`'s outcome "a verdict judged by the rubric for the current head": `Review` (reviewer), `Judge` (coordinator).
- actions the source assigns: claims → `Claim` (coordinator); merge + record + close → `Land` (lane); Waiting on human comment on the issue → `Park` (lane); version PR merge, publish wait, `npm view`, first-publish / trust comments → `Publish` (coordinator); new issues for out-of-scope problems → `Fix` (lane), `Judge` (coordinator, for the reviewer's); flakes filed → `Fix`, `Land` (lane); checkpoint, note, link comment, label → `Handoff` (coordinator); report → `Compose`.
