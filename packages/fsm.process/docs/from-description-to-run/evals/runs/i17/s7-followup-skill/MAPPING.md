# MAPPING — Follow-up (source: `evals/scenarios/s7-followup-skill/source.md`)

The source is an agent skill: one coordinating session ("you") drives many follow-up issues through lanes (one
subagent per repository) and a gate it runs itself. Root process `Followup`; one child `Lane` per repository.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | start parameter `request` | (out of run) the human starting the run |
| "Read those four before step 1. This skill repeats none of them." | start parameter `docsDir` (fake `fixtures/docs/`), read by every prompt that applies them | context |
| "For each issue, check three things: it is open; it has no live claim; it is not a duplicate. Group the issues by repository. Order the repositories by layer … Within a repository, order the issues: bugs before features; an issue that another one builds on before that other one; by issue number." | `Followup/Collect` | agent work, checked (one checklist), bounded |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: every named issue in one lane or in `setAside` with a reason; order checked | (check) |
| (assumed) every issue set aside | `Collect` `nothingToDo` → end `nothingToDo` | end |
| "For each repository: attach it … clone it, and register it. List its deferred bugs. Note its release mechanics …" | `Followup/Prepare` | agent work, checked |
| "Write the lane brief from LANE-BRIEF.md … Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` (spawns `Lane`, joins on `job:*`) | per-item children at once, a join |
| "Done when every lane is running and none of their issues overlap." | `Collect` check (no issue in two lanes); `Lanes` spawns one child per lane | (check) |
| (engine) the parent reads the lanes' results | `Followup/Gather` | code |
| "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/BranchAsk` | a person's step (human), then `Lanes` again (round 2) |
| a lane working its issues "strictly in sequence" | `Lane/Pick` | a decision from data (`position`) |
| "the session claims each issue" + "`prevention.md` requires tests first" + branch rules of step 2 + "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Fix` | agent work (lane), checked, bounded |
| "Run the gate on every handback" | `Lane/Gate` (composite: `Review`, `Judge`), entered from `Fix` and `VersionPr` (`kind`) | shared chain |
| "Launch one fresh reviewer … Name the risk … try to break it … A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Gate/Review` | agent work (reviewer), checked |
| "Judge every finding yourself, by the rubric" (class d, production path, fail-open) + "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the gate line; and the decision" | `Gate/Judge` (writes `verdict.md`) | agent work (coordinator), checked against the rubric |
| "Ask the reviewer to reproduce the fix through the shipped dependencies." | `Judge` `reproduce` → `Review` | loop (counted in the passes) |
| "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Judge` events `merge`, `reverify`, `waitingOnHuman`; `passesExhausted` at the third pass | decision in the agent's output |
| (engine) route the gate's exits by `kind` | `Lane/MergeRoute`, `Lane/FixRoute` | decisions from data |
| "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." (the fix of "merge after a fix" applied first) | `Lane/Land` | agent work (lane) changing the system; record checked, one re-read |
| "A pull request left open blocks the branch … The lane then stops for that repository and hands back." / "left open with `Waiting on human` on its issue" | `Lane/Hold` | agent work (lane): the comment; then the lane ends `blocked` |
| "A lane's last step hands back its repository's version pull request ("version packages"). Run the gate on it like any other pull request." | `Lane/VersionPr`, then `Gate` with `kind` `version` | agent work (lane), checked |
| "so lower layers merge and release first" | `Lane/AwaitLower` (waits on `shared/released/*` of the lower layers) | code, a wait on other children |
| "You merge it, then wait for the publish job … Confirm the new versions with `npm view` … A brand-new package … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>` … A 404 for a package that already exists … Comment the `npm trust github …` commands" | `Lane/Release` | agent work (coordinator) changing the system; events `released`, `firstPublishNeeded`, `trustMissing` |
| (engine) a lane's failure must leave the other lanes' work standing | `Lane/Stopped` | code |
| (engine) the lane's result to the run's shared data, every exit | `Lane/Record` (`shared/lanes/<repo>.json`, `shared/released/<repo>--ok|failed.json`) | code, final decision |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" + "Write a handoff note … only when the issues can't hold what is left" + "report the same to the human, leading with what is blocked on them" | `Followup/Draft` (writes `progress.md`, `report.md`, `handoff.md` when needed) | agent work (coordinator), checked |
| (engine) checkpoint only when there is a root ticket | `Followup/HasTicket` | decision from data |
| "comment one line on the root ticket linking the note; if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Followup/Checkpoint` | agent work (coordinator) changing the tracker; record checked, one re-read |
| (engine) a hand-off that failed after the lanes finished | `Followup/HandoffMissed` | code |
| (engine) the run's end from the waiting-on-human list | `Followup/Outcome` | decision from data |

## Sentences moved or left out

| source | where | why |
| --- | --- | --- |
| "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | every lane/coordinator agent clones with `gh repo clone <repo> scratch/<name>` (fake: `fixtures/bin/gh`) | a step only the source's runtime takes maps to its local equivalent (outside.md); the agent's folder is empty per visit, so each agent clones into its own `scratch/` |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release." | out of scope | exists for its runtime (one agent's context); `Lane/Pick` works the issues one per `Fix` visit already |
| "Write the lane brief … into the scratchpad." | the brief is `Lane`'s parameters plus the `Fix` prompt (fake `fixtures/docs/skill/LANE-BRIEF.md`, read by `Fix`) | the scratchpad file only serves the runtime's subagent launch |
| "because lanes have no Agent tool to launch a reviewer" | out of scope | runtime reason; the chart gives `Review` its own role anyway |
| "using a background until-loop" / "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | out of scope | runtime advice; the wait is inside `Fix`, `VersionPr`, `Release` (their prompts say to wait for the check runs or the publish job) |
| "Shared container. … give each its own ports … stop only processes you started … subagents return their findings as text" | out of scope, except "reviewers work in their own scratch clones" (in `Review`'s prompt) | runtime rules of one container; each agent here works in its own folder and returns outputs |
| "so lower layers merge and release first" (merge part) | narrowed: kept for the release (`AwaitLower`), not for merges | step 3 starts every lane "all at once"; merges of different repositories do not depend on each other here; in `RESULT.md` |
| "commit it in the session's root pull request" (the hand-off note) | narrowed: the note is the run's `handoff.md`; `Checkpoint` comments the line naming it | the session's root pull request is the runtime's own; in `RESULT.md` |
| "CI flakes. Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Fix`, `VersionPr` prompts | retrying a flaky job inside the step is the agent's own work (outside.md) |
| "Problems outside an issue's scope, found by a lane or a reviewer, become new issues … after a duplicate check." | `Fix` and `Review` prompts; their `filed` outputs reach `Draft` through the lane result | action assigned to the finder |
| "The restarted branch may then be pushed with `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Fix` prompt | how the lane works, no decision the chart sees |
| "Note its release mechanics …: the version pull request, the publish job, how a first publish works." | `Prepare` → `prep` → `Lane` parameter `release` → `VersionPr`, `Release` | per-lane note ("first publish needed") |

## Required contents

| item | carried by |
| --- | --- |
| handback: repository, pull request, head SHA, ticket, CI green | `Fix` / `VersionPr` output `handback`, checked by their triggers |
| verdict: each finding with judged severity and reason | `Judge` output `judged` and `verdict.md`, checked: every finding id judged |
| verdict: for each fix, the exact record row and the `<!-- gate: ... -->` line | `verdict.md`, checked: one `<!-- gate:` line per fix when `fixes` is not empty |
| verdict: the decision | `Judge` output `decision` |
| `Progress:` comment with the table issue → pull request → release | `Draft` `progress.md`, checked: a row per issue |
| `Waiting on human:` lines | `Draft` `progress.md` and `waiting`, checked against the lanes' results |
| note: table, gate findings fixed, issues filed, numbered Waiting on human list | `Draft` `handoff.md`, checked: four headings, numbered list |
| report: leads with what is blocked | `Draft` `report.md`, checked: first line |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| two sentences deciding one case: "bugs before features" and "an issue that another one builds on before that other one" (a bug building on a feature) | the dependency wins (more specific); `Collect` prompt, `orderProblems` in its trigger, the stand-in; path `trust-missing`, its `vars`; in `RESULT.md` |
| the real agent's main chain (one repository, two issues, a claimed issue set aside, release) | path `real-main`, its `files` `fixtures/.server/log.jsonl` |
| an issue closed, claimed or a duplicate | `Collect`'s `setAside` with the reason; path `nothing`, its `vars` |
| `Collect`'s list breaks the order rules or misses an issue | `revise` back to `Collect` (bounded, shared helper: `checkFailed` on the third); path `trust-missing`, its `visits` |
| the request names nothing the tracker has | `Collect` stand-in fails: `failed` end; path `collect-missing` |
| CI not green on a handback | `Fix` `revise`; path `three-passes` (once), path `stopped` (to the bound: `checkFailed` → `Stopped`) |
| a finding judged against the rubric (fail-open below high, authority not class d, critical with merge) | `Judge` `revise` back to `Judge`; path `main`, its `visits` |
| a test without the production path | `Judge` `reproduce` → `Review`; path `main` |
| a critical finding | `Judge` `reverify` → `FixRoute` → `Fix` → `Gate` (loop); path `main` (app lane) |
| critical still open after three passes | `Judge` `passesExhausted` → `Hold` → lane `blocked`; path `three-passes`, its `route` |
| Waiting on human decided by the judge | `Judge` `waitingOnHuman` → `Hold` → lane `blocked`; path `branch-declined` |
| a lane blocked with issues left | `Gather` `branchNeeded` → `BranchAsk`: `branchesGiven` → `Lanes` round 2 (loop, person-driven); path `three-passes`, its `children` |
| a branch line naming no blocked repository | `BranchAsk` `unusable` back to `BranchAsk` with a note |
| the human declines the branch form | `BranchAsk` `declined` → `Draft`, the rest of the lane left waiting on human; path `branch-declined` |
| a lower layer did not release | `AwaitLower` `lowerHeld` → `Hold` (version pull request left open); path `branch-declined`, its `route` |
| a brand-new package | `Release` `firstPublishNeeded` (version PR left open, `Waiting on human` comment); path `first-publish`, its `files` |
| a 404 for an existing package | `Release` `trustMissing` (trust commands comment); path `trust-missing` |
| a merge refused (record shows not merged) | `Land` `reread` once, then `checkFailed` → `Stopped`; path `stopped` |
| an agent of a lane fails | `failed` → `Stopped` → `Record` `notDone` (other lanes go on) |
| no root ticket (a list of references) | `HasTicket` `noTicket` → `Outcome`; path `trust-missing`, its `route` |
| a Wayfinder root ticket | `Checkpoint` comments `Waiting on human:` instead of the label; path `first-publish` |
| hand-off fails after the lanes ended | `Draft`/`Checkpoint` `failed`/`checkFailed` → `HandoffMissed` → `Outcome` (`handoffMissed`) |
| every issue merged and released | end `allMerged`; path `main`, its `files` |
| anything left for the human | end `waitingOnHuman` |
| a lane's ends | `finished`, `blocked` (issues left, branch held), `notDone` (a failure) |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (out of run: starts the run with `request`; in run: `BranchAsk`) | `BranchAsk` | `branchesGiven`, `unusable` (check), `declined` |
| coordinator ("you", the session) | `Collect`, `Prepare`, `Lanes`, `Judge`, `Release`, `Draft`, `Checkpoint` | `collected`, `nothingToDo`, `prepared`, `merge`, `reverify`, `waitingOnHuman`, `reproduce`, `released`, `firstPublishNeeded`, `trustMissing`, `drafted`, `checkpointed` |
| lane (one subagent per repository) | `Fix`, `Land`, `Hold`, `VersionPr` | `handedBack`, `landed`, `held` |
| reviewer (one fresh subagent per pass) | `Review` | `reviewed` |
| (check) | `Collect`, `Prepare`, `Fix`, `Review`, `Judge`, `Land`, `Hold`, `VersionPr`, `Release`, `Draft`, `Checkpoint`, `BranchAsk` | `revise`, `reread`, `checkFailed`, `passesExhausted`, `unusable` |
| (decision) | `Pick`, `MergeRoute`, `FixRoute`, `HasTicket`, `Outcome`, `Gather`, `AwaitLower`, `Record` | `next`, `done`, `toLand`, `toRelease`, `toFix`, `toVersionPr`, `hasTicket`, `noTicket`, `allMerged`, `waitingOnHuman`, `branchNeeded`, `gathered`, `clear`, `lowerHeld`, `finished`, `blocked`, `notDone` |
| (handler, join) | `Lanes`, `Stopped`, `HandoffMissed` | `lanesDone`, `stopped`, `missed` |

## Goals

- `Followup`'s outcome "every issue merged and closed, or waiting on human with the exact steps; the root ticket checkpointed; the human told": `Collect` (the lanes), `Prepare` (release mechanics), `Lanes` + `Lane` (each issue merged or held), `Gather` (results), `BranchAsk` (the rest of a blocked lane), `Draft` (progress, note, report), `Checkpoint` (ticket comments, label), `Outcome` (the end).
- `Lane`'s outcome "each issue merged and closed or held, the release done or held; the result in `shared/lanes/<repo>.json`": `Pick`, `Fix`, `Gate`, `Land`, `Hold`, `VersionPr`, `AwaitLower`, `Release`, `Record`; `Stopped` for failures.
- `Gate`'s outcome "a verdict with a decision": `Review` (findings), `Judge` (verdict).
- Actions the source assigns: "the session claims each issue" → `Fix` (lane, for the session's branch, per issue-tracker.md); "you run [the gate]" → `Judge` (coordinator); "the lane posts the record, merges, closes" → `Land` (lane); "You merge it [the version PR]" → `Release` (coordinator); "Comment `Waiting on human` …" → `Hold` (lane, on its issue) and `Release` (coordinator, on the version PR); "Checkpoint the root ticket" → `Checkpoint` (coordinator); "label the ticket" → `Checkpoint`; "report the same to the human" → `Draft` (`report.md`); "Problems outside an issue's scope … become new issues" → `Fix` (lane), `Review` (reviewer).
