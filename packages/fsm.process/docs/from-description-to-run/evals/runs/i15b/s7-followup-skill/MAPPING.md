# MAPPING — `followup` skill → `Followup` + `Lane`

Processes: `Followup` (the session, root) and `Lane` (one child per repository, spawned per round).

## Stages

| # | source (quoted) | state | kind |
| --- | --- | --- | --- |
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | start parameter `request` | parameter |
| 2 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." "Group the issues by repository. Order the repositories by layer … Within a repository, order the issues: bugs before features; an issue another builds on before that other; by issue number." "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Followup/Collect` | agent work (coordinator); checklist of 3 checks + grouping + 2 orderings |
| 3 | "Read those four before step 1." | `Collect` prompt (reads `docs`) | context of agent work |
| 4 | "For each repository: attach it … clone it, and register it. List its deferred bugs. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`" | `Lane/Prepare` | agent work (coordinator), per repository inside its lane |
| 5 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` | parallel group: one `Lane` child per lane (fan-out + join on `job:*`) |
| 6 | "A **lane** is one subagent working one repository's issues strictly in sequence." | `Lane/Pick` + loop | per item, in order (decision on `position`) |
| 7 | lane's work on an issue (LANE-BRIEF; "the session claims each issue"; `prevention.md` "requires tests first"; "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green") | `Lane/Work` | agent work (lane): claim, tests first, fix, open PR, CI green, hand back |
| 8 | "Launch one fresh reviewer … Name the risk the change carries, and ask the reviewer to try to break it … A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Lane/Gate/Review` | agent work (reviewer) |
| 9 | "Judge every finding yourself, by the rubric" (3 rules) ; "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Lane/Gate/Judge` | agent work (coordinator) |
| 10 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Judge` events `merge`, `reverify`, `waitingOnHuman`; bound in Judge's trigger | decision of agent work, bounded loop |
| 11 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Land` | agent work (lane) |
| 12 | "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head" | `Land` prompt (restart after merge) and `Work` prompt (start from the restarted branch) | checklist item of agent work |
| 13 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | `Lane/Hold` → `Lane/Report` (`held`, `rest`) | agent work (lane: comment `Waiting on human` on the issue) + code |
| 14 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/Sort` → `Followup/AskBranch` → `Lanes` (next round, only the rest, new branch) | decision + person's step (human); children.md "worker hands back, coordinator asks": child ends, parent asks after the join |
| 15 | "Run the gate on every handback" + "Run the gate on it like any other pull request" | `Lane/Gate` (composite shared by issue PRs and the version PR), `kind` set before it, `Lane/AfterGate` routes its exits by `kind` | shared chain (shapes.md) |
| 16 | "A lane's last step hands back its repository's version pull request ('version packages')." | `Lane/VersionPr` | agent work (lane), after `Pick` reads `issuesDone` |
| 17 | "You merge it, then wait for the `publish` job on the merge commit … Confirm the new versions with `npm view`." / "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" / "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'." | `Lane/Publish` | agent work (coordinator): events `published`, `firstPublishNeeded`, `trustNeeded` |
| 18 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" / "Write a handoff note … only when the issues can't hold what is left" / "comment one line on the root ticket linking the note; if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead; report the same to the human, leading with what is blocked on them." | `Followup/Handoff` | agent work (coordinator) |
| 19 | "CI flakes. Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit." | `Work`, `Land`, `VersionPr` prompts | agent's own work (a retry inside a step, outside.md) |
| 20 | "Problems outside an issue's scope, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check." | reviewer marks `scope: "out"` in `findings`; Judge carries them in `verdict.md`; `Land` / `Hold` (lane) file an issue PR's, `Publish` (coordinator) the version PR's; list `filed` | agent work |

## Sentences moved or left out

| source | where | why |
| --- | --- | --- |
| "this skill is how one session drives many issues through it at once" | the whole chart | framing |
| "The **gate** is the merge gate, which **you** run for every pull request, because lanes have no Agent tool to launch a reviewer." | `Gate` inside `Lane`; roles keep it the coordinator's (`Judge`) and a fresh reviewer's (`Review`) | who starts helpers is the runtime's split (agents.md): out of scope as a split, the roles kept |
| "In the cloud, attach it with `add_repo` and `access: "push"` … register it" | `Prepare`: clone `<origin>/<owner>/<repo>.git` | only the source's runtime can attach (outside.md): local equivalent |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad." | `Work`/`Land`/`VersionPr`/`Hold` prompts are the brief | out of scope: runtime (the brief is how a subagent gets its prompt) |
| "Split a lane of more than about seven issues into sequential batches … The last batch owns the release." | out of scope | input cut to fit a model's context (agents.md); the lane's loop is the batches; release after the last item |
| "Done when every lane is running and none of their issues overlap." | `Collect`'s check (no issue in two lanes) + `Lanes` spawning one child per lane | the overlap is the collect check; "running" is the spawn |
| "Lanes get one branch name per repository: the session branch." | start parameter `branch` of `Followup`, passed to each `Lane` | |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Review` prompt reads `lastReviewed` and `verdict.md` of the previous pass | |
| "using a background until-loop" / "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | out of scope | a tool's limits (agents.md); the wait is `Publish`/`Work`'s own work |
| "Shared container. … ports (port 0); reviewers work in their own scratch clones …; stop only processes you started …; subagents return their findings as text" | `scratch/` in each agent's prompt; rest out of scope | runtime needs |
| "Commit it in the session's root pull request." | `Handoff` writes `handoff/note.md`; committing it is left to the caller | the session's root PR is the runtime's own; listed in RESULT.md |
| "If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Work`/`Land` prompts | agent's own work |
| "`disable-model-invocation: true`" | out of scope | runtime metadata |

## Required contents carried to their writers

| item | carried by |
| --- | --- |
| handback: repository, pull request, head SHA, ticket, CI green | `Work` → var `handback` {repo, issue, pr, headSha, ci}; checked by `Work`'s trigger |
| verdict: each finding with judged severity and reason; per fix the record row and `<!-- gate: ... -->` line; the decision | `Judge` → `verdict.md` (one line per finding id, `<!-- gate:` per fix) + var `decision` + var `judged` |
| handoff note: table issue → PR → release; gate findings fixed before merge; every issue filed; numbered Waiting on human list | `Report` rows (shared `lanes/<repo>.json`) → `Sort` (var `results`) → `Handoff` → `report.md` (and `handoff/note.md` when written) |
| Progress comment with the table and `Waiting on human:` lines | `Handoff` → `progress.md` (the posted text), checked |
| per-lane prompt: repository, checkout, ordered issues, per-issue notes (risk, "first publish needed") | `Collect` → var `lanes` [{repo, layer, issues:[{ref,title,kind,notes}]}] → `Lane` parameters |

## Done-when and otherwise

| rule | checked by |
| --- | --- |
| step 1 "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` trigger: each ref of `found` exactly once in `lanes` ∪ `setAside`; each set-aside has a reason; repos unique; bugs before features in each lane. Wrong → `recollect` with reason; third → `checkFailed` |
| step 3 "every lane is running and none of their issues overlap" | `Collect` trigger (overlap) + `Lanes` (one spawn per lane) |
| step 4 "merged with its record posted, or left open with `Waiting on human` on its issue" | `Land` trigger (`landed` names the current issue, a merge SHA, `recordPosted: true`) / `Hold` trigger (`held.ref` and steps) |
| "otherwise" — an issue not open / claimed / duplicate | set aside (`setAside`), reason |
| "if the list is not empty, label …" | `Handoff` trigger: `waiting` non-empty → `waitingOnHuman`, else `handedOff`; `report.md` starts with the blocked list |
| "A Wayfinder ticket takes no triage label" | `Handoff` prompt; `rootKind` read from the tracker by the agent; untested branch (listed) |
| "re-verify after a critical fix (at most three passes)" | `Judge` trigger: `passes` raised per judgment; a `reverify` at pass 3 → `waitingOnHuman` |
| "where that push is refused, the lane merges the previous pull request's squashed head" | `Land` prompt; no branch in the chart (agent's own work) |

## Ends

| end | source requires | routes in |
| --- | --- | --- |
| `handedOff` | every issue merged and closed (or set aside with reason), root ticket checkpointed, human told | `Handoff` with empty `waiting` |
| `waitingOnHuman` | the exact steps the human must take, on the issues and in the report, ticket labelled | `Handoff` with non-empty `waiting` |
| `checkFailed` | (engine bound) — Collect could not produce a valid lane list in 3 tries | `Collect` |
| `failed` / `childFailed` | failures of the run | `Collect`, `Handoff`, `Lanes` (a lane's agent failed) |

Lane's single end `laneOver` (Report writes the lane's result into `shared/lanes/<repo>.json`).

## Loops

| loop | bound |
| --- | --- |
| `Collect` ↔ `recollect` (no person) | `tries` 3 → `checkFailed` |
| `Pick` → `Work` → `Gate` → `Land` → `Pick` (issues in order) | the list |
| `Gate` → `Work` (re-verify) / `Gate` → `VersionPr` | 3 passes → `waitingOnHuman` |
| `Review` ↔ `rereview`, `Judge` ↔ `rejudge`, `Prepare` ↔ `reprepare` (checks) | 3 tries each → `checkFailed` → `Report` (lane stopped) |
| `AskBranch` ↔ `unusable` (asked until given) | a person |
| `Lanes` → `Sort` → `AskBranch` → `Lanes` (rounds) | a person; every round has fewer issues |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| tracker (issues, comments, claims, labels) and git host (PRs, CI, merges) | none: `gh` on `PATH` | `fixtures/bin/gh` + `fixtures/host/` (state JSON, log.jsonl) |
| repositories | `origin` (folder of bare repos `<owner>/<repo>.git`) | `fixtures/setup.sh` builds them |
| npm registry | none: `npm view` on `PATH` | `fixtures/bin/npm` (reads `fixtures/host/npm.json`) |
| the four process docs + `docs/projects.md` + `docs/process/handoffs.md` | `docs` | `fixtures/docs/` |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | the `Work`/`Review` prompts | (not given: the prompts carry what the source says) |

## Cast

Roles: `human` (out of run for every `waitingOnHuman` end; in run for `AskBranch`), `coordinator` (the session: an agent), `lane` (a subagent per repository), `reviewer` (a fresh agent per handback), `host` (git host + CI, a service), `registry` (npm, a service).

| state | participants | events (sender) |
| --- | --- | --- |
| Collect | coordinator | collected, none, recollect, checkFailed (coordinator's output passed/failed the check) |
| Lanes | coordinator, lane | lanesOver (engine join), childFailed |
| Sort | coordinator | needsBranch, gathered (decision) |
| AskBranch | human | branchGiven, unusable, noBranch (human; decline is the human's) |
| Handoff | coordinator, human | handedOff, waitingOnHuman (coordinator's output passed the check) |
| Lane/Prepare | coordinator, host | prepared, reprepare, checkFailed |
| Lane/Pick | lane | nextIssue, issuesDone (decision) |
| Lane/Work | lane, host | handedBack (lane's output passed the check) |
| Lane/Review | reviewer | reviewed, rereview, checkFailed |
| Lane/Judge | coordinator | merge, reverify, waitingOnHuman, rejudge, checkFailed |
| Lane/AfterGate | — | landIssue, publishVersion, fixIssue, fixVersion, hold (decision) |
| Lane/Land | lane, host | merged |
| Lane/VersionPr | lane, host | versionHandedBack |
| Lane/Publish | coordinator, host, registry | published, firstPublishNeeded, trustNeeded |
| Lane/Hold | lane, host | held |
| Lane/Report | — | laneOver (handler) |

`(assumed)`: `Hold` is the lane's (the source says "the lane then stops … and hands back"; who comments `Waiting on human` on the issue is not named → the lane, which owns the PR). `Land`'s filing of out-of-scope findings: the lane (assumed).

## Goals

Root outcome: "Every collected issue is merged and closed, set aside with a reason, or waiting on human with its steps; the root ticket holds the progress table and the Waiting on human lines, and the human has the report."
- issues collected, ordered, set aside → `Collect`
- each issue merged + closed + record posted → `Lane/Land` (lane)
- each issue left open with Waiting on human → `Lane/Hold` (lane)
- gate per PR → `Lane/Review` (reviewer), `Lane/Judge` (coordinator)
- release per repo → `Lane/VersionPr` (lane), `Lane/Publish` (coordinator)
- rest of a blocked lane on a new branch → `AskBranch` (human), `Lanes` round 2
- progress comment, labels, note, report → `Handoff` (coordinator)
- filed out-of-scope issues → `Land`/`Hold` (lane), `Publish` (coordinator, version PR), gathered by `Report`, listed by `Handoff`
- (engine) `Sort`, `AfterGate`, `Pick`, `Report` serve the join, the shared gate chain and the per-item order.
