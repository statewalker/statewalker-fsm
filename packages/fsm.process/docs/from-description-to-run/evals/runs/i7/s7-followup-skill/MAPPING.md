# MAPPING — Follow-up skill → `Followup` + `Lane`

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill, `followup`).

Two processes: **Followup** (root: collect, run the lanes, hand off) and **Lane** (child, one per repository: prepare, each issue through fix → gate → land, then the release). The gate the source runs in the session "because lanes have no Agent tool" is modelled inside the Lane (patterns.md, Out of scope: model the work, not the split).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "Read those four before step 1. This skill repeats none of them." | every agent prompt names the `docs` folder | start parameter `docs` (documents linked, not given) |
| 2 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references." | parameter `issues`; `Followup/Collect` | start parameter + agent work |
| 3 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | `Collect` (checklist) → `setAside` with reason | agent work |
| 4 | "Group the issues by repository." | `Collect` → `lanes[].repo` | agent work |
| 5 | "Order the repositories by layer, using the project table in `docs/projects.md`" | `Collect` → order of `lanes` | agent work (order) |
| 6 | "bugs before features; an issue that another one builds on before that other one; by issue number." | `Collect` → order of `lanes[].issues` | agent work (order) |
| 7 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: no issue twice, every set-aside has a reason; else `recollect` (bounded, 3 tries, then `failed`) | (engine) check |
| 8 | "In the cloud, attach it with `add_repo` … clone it, and register it." | `Lane/Prepare` (clones the fake remote into `workspace`) | agent work |
| 9 | "List its deferred bugs." | `Prepare` → `repo.md` "## Deferred bugs" | agent work |
| 10 | "Note its release mechanics … the version pull request, the publish job, how a first publish works." | `Prepare` → `repo.md` "## Release", `firstPublish` | agent work |
| 11 | "Lanes get one branch name per repository: the session branch. A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease` … merges the previous pull request's squashed head instead" | `Lane/Fix` prompt (branch handling) ; parameter `branch` | agent work (order of Fix's work) |
| 12 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | `Lane/Hold` (comments, leaves the PR open, `prLeftOpen`) | agent work |
| 13 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Lane/AskBranch` (form; a blocked name is asked again) | a person's step (loop: asked until given) |
| 14 | "Write the lane brief from LANE-BRIEF.md … Start one background lane per repository, all at once." | `Followup/StartLanes` spawns one `Lane` per lane | per-item work (parallel group) |
| 15 | "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Lane` parameters `repo`, `issues`, `notes`; `checkout` from Prepare | data |
| 16 | "Split a lane of more than about seven issues into sequential batches … The last batch owns the release." | — | out of scope (the source's own context-window limit) |
| 17 | "Done when every lane is running and none of their issues overlap." | `Collect` check (row 7) + `StartLanes` join | (engine) |
| 18 | lane work per issue (LANE-BRIEF; prevention.md "tests first"; issue-tracker.md claims): claim, test first, fix, PR, CI green | `Lane/Fix` (checklist) | agent work |
| 19 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Fix` outputs `handback` {repo, pr, headSha, ticket, ci}; trigger needs `ci: "green"` | agent work + check |
| 20 | "Launch one fresh reviewer … Name the risk … try to break it" | `Lane/Gate/Review` (inputs `risk`, `handback`) | agent work |
| 21 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Review` on pass ≥ 2 (inputs `pass`, `review.md`, `verdict.md`) | agent work |
| 22 | "Judge every finding yourself, by the rubric" (three rubric bullets) | `Lane/Gate/Judge` (checklist: class d, production path, fail-open upgrade) | agent work |
| 23 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Judge` → `verdict.md`, `verdict` {decision, findings, fixes[{row, gateLine}]}; trigger checks decision ∈ {merge, reverify, waitOnHuman} and every gateLine starts `<!-- gate:` | agent work + check |
| 24 | "re-verify after a critical fix (at most three passes)" | `Judge:reverify` → `Lane/Gate/Rework` → `Review` | loop (bounded: 3 passes, then Waiting on human) |
| 25 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." ("merge after a fix": the lane applies the verdict's fixes first) | `Lane/Land` then `NextIssue` | agent work |
| 26 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `Land` / `Hold` | — |
| 27 | "A lane's last step hands back its repository's version pull request" | `Lane/VersionPr` → `Gate` | agent work |
| 28 | "Run the gate on it like any other pull request." | `Gate` with `stage: "version"` → `Judge:mergeVersion` | (engine) router in Judge's trigger |
| 29 | "You merge it, then wait for the `publish` job … Confirm the new versions with `npm view`." | `Lane/Release` | agent work |
| 30 | "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `Release` → `release.status: "firstPublish"` → `held` | agent work |
| 31 | "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'." | `Release` → `release.status: "trustMissing"` → `held` | agent work |
| 32 | (lane's results reach the session) | `Lane/Report` writes `shared/lanes/<owner>-<repo>.json` | (engine) publish step: a child gives its parent only how it ended |
| 33 | (the session reads every lane's results) | `Followup/Gather` | (engine) code |
| 34 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Handoff` | agent work |
| 35 | "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request" | `Handoff` (its judgment; `notePath`) | agent work |
| 36 | handoff contents: "a table of issue → pull request → release" | `report.md` "## Issues", from `results` (Gather) ← `ledger` (Land) + `release` (Release) | data → agent |
| 37 | "the gate findings that were fixed before merging" | `report.md` "## Gate findings fixed", from `ledger[].findingsFixed` (Land, from `verdict.fixes`) | data → agent |
| 38 | "every issue filed along the way" | `report.md` "## Issues filed", from `ledger[].issuesFiled` (Land) | data → agent |
| 39 | "the numbered **Waiting on human** list" | `report.md` "## Waiting on human", from `waiting` (Hold, Release, AskBranch decline) | data → agent |
| 40 | "comment one line on the root ticket linking the note" | `Handoff` (only when a note is written) | agent work |
| 41 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Handoff` (checklist) | agent work |
| 42 | "report the same to the human, leading with what is blocked on them." | `Handoff` → `report.md` starts with "## Waiting on human" (an output: "tell the user" → output) | agent output + check |
| 43 | "CI flakes. Re-run only the failed jobs, and file the flake in the project's tracker" | `Fix`, `Rework` prompts; filed issues → `issuesFiled` | agent work (inside Fix/Rework) |
| 44 | "Problems outside an issue's scope … become new issues … after a duplicate check" | `Fix`, `Review`→`Land` (`issuesFiled`) | agent work |
| 45 | "Shared container: ports 0, scratch clones, stop only own processes, findings as text" | — | out of scope (the source's runtime: one container shared by subagents) |
| 46 | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | — | out of scope (the source's runtime); the waits are inside Fix/Rework/Release agent work |
| 47 | "If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Fix` prompt | agent work |

### (engine) rows
- `Lane/NextIssue`: router serving "strictly in sequence" (row 25 "starts its next issue", row 27 "last step"): next issue / release (≥ 1 issue landed) / nothing landed.
- `Lane/Hold`: one state for every "Waiting on human" a lane writes (row 12, 26), also where a failed agent of the lane goes: the source's rule "Each one ends merged and closed, or waiting on human".
- `Followup/Gather`: reads the lanes' shared results (fan-in).

## Ends

| Process | End | What the source requires | Routes into it |
| --- | --- | --- | --- |
| Followup | `allMerged` | every issue merged and closed with its record posted; each repository released and its versions confirmed by `npm view`; a `Progress:` checkpoint on the root ticket (when there is one); `report.md` | Handoff with `waitingTotal = 0` |
| Followup | `waitingOnHuman` | every held issue carries `Waiting on human` with exact steps; root ticket labelled `ready-for-human` (Wayfinder: a `Waiting on human:` comment instead); `report.md` leads with the numbered list | Handoff with `waitingTotal > 0` |
| Followup | `nothingToDo` | every issue set aside with a stated reason | Collect with no lane |
| Followup | `failed` | — (Collect could not produce disjoint lanes in three tries; Collect or Handoff agent failed) | Collect, Handoff |
| Followup | `childFailed` | — (a Lane broke on a code error; untested, no honest input) | StartLanes |
| Lane | `released` | every issue landed; the release published | Report (waiting empty) |
| Lane | `waitingOnHuman` | the waiting list names each blocked issue / package and its steps | Report (waiting not empty): Hold, Release held, AskBranch declined |

## Loops

1. **Collect retry** (no person): an issue in two lanes → `recollect`, at most 3 tries, then `failed`.
2. **Issue loop**: `NextIssue → Fix → Gate → Land → NextIssue` once per issue.
3. **Gate re-verify**: `Judge:reverify → Rework → Review`, at most three Review passes; a critical finding open after the third → `waitOnHuman`.
4. **AskBranch** (asked until given, a person): a blocked branch name (the one with the open PR) → asked again; decline → lane stops.

## People

| Person | Asking state |
| --- | --- |
| the human (session owner) | `Lane/AskBranch` (another branch name). The human's other steps ("first publish", "npm trust", resolving a held issue) are `out of run`: the run ends `waitingOnHuman` and they act after it. |
| the reviewer | agent (`Review`) |

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| GitHub (issues, PRs, labels, comments, repos) | `tracker` (folder) | `fixtures/tracker/` built by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json`: issues as JSON, each repo a git repository with `ci.sh`, `publish.sh` for the publish job |
| npm registry | `tracker` (`tracker/npm/`) | `npm/<package>.json` written by `publish.sh` |
| the linked process documents | `docs` (folder) | `fixtures/docs/` (short fakes) |
| a place to clone | `workspace` | `$FIXTURES/workspace` |
| the session branch | `branch` | `claude/followup` (fallback in code) |

## Goals

Followup outcome: "Every named issue is set aside with a reason, or went through a lane and is merged and closed or waiting on human; report.md hands off."
- every named issue is set aside or in exactly one ordered lane → `Collect`
- every lane ran its issues and release → `StartLanes` (Lane children)
- the lanes' results are in one place → `Gather`
- the root ticket is checkpointed and report.md hands off, leading with Waiting on human → `Handoff`

Gate (Lane composite) outcome: "verdict.md holds a decision (merge, reverify, waitOnHuman) for the current head, with a gate line per fix."
- a fresh review of the current head → `Review`
- the findings judged and a decision with record rows and gate lines → `Judge`
- the critical fix pushed with green CI for the next pass → `Rework`

Lane outcome: "Every issue of the lane is merged and closed, or waiting on human; the release is published or waiting on human; shared/lanes/<repo>.json says which."
- the repository is cloned and its release mechanics known → `Prepare`
- issues taken strictly in order → `NextIssue`
- a PR with green CI per issue → `Fix`
- each PR gated → `Gate`
- merged with its record, issue closed → `Land`
- Waiting on human written where blocked → `Hold`, `AskBranch`
- the version PR → `VersionPr`; published or held → `Release`
- results to the session → `Report`
