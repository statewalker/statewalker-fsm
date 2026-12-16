# MAPPING: `followup` skill → processes `Followup` (root) and `Lane` (child per repository)

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | start parameter `request` | parameter (a skill started with words) |
| 0 | "`docs/process/README.md` … `merging.md` … `prevention.md` … `docs/agents/issue-tracker.md` … Read those four before step 1" | start parameter `docs` (a folder; fake in `fixtures/docs/`), named in every prompt that works from them | outside resource (documents linked, not given: short fakes written from what the source says) |
| 0 | the issue tracker (issues, comments, labels, claims) | start parameter `tracker` (fake: `fixtures/tracker/`, a script `tracker.sh` and a log `log.jsonl`) | outside resource |
| 0 | the repositories ("attach it with `add_repo` … clone it") | start parameter `repos` (a folder holding one fake origin per repository) | outside resource; `add_repo` maps to cloning the fake origin |
| 1 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | `Followup/Collect` checklist | agent work |
| 1 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Followup/Collect` checklist (output `lanes`, ordered) | agent work |
| 1 | "bugs before features; an issue that another one builds on before that other one; by issue number" | the order of each lane in `lanes` (each issue carries `kind`, `buildsOn`) | order of Collect's work |
| 1 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: no ref twice, every set-aside has a reason, `buildsOn` before the issue in its lane, layers non-decreasing | check (sends back, bounded) |
| 1 | (engine) "an issue that another one builds on before that other one" implies an order with no cycle | `Collect` trigger: `buildsOn` inside a lane must point earlier (a cycle cannot be ordered) | check (engine) |
| 1 | (engine) no lane at all (every issue set aside) | `Followup/AnyLanes` | decision (engine) |
| 2 | "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | `Lane/Prepare` checklist: clone `<repos>/<repo>` (local equivalent of `add_repo`) | agent work |
| 2 | "List its deferred bugs." | `Lane/Prepare` → `prepare.md` "## Deferred bugs" | agent work |
| 2 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | `Lane/Prepare` → `prepare.md` "## Release mechanics" | agent work |
| 2 | "Lanes get one branch name per repository: the session branch. A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Lane/Fix` checklist (parameter `branch`) | agent work |
| 2 | "A pull request left open blocks the branch. That happens on `Waiting on human`, or when a critical finding is still open after three passes. The lane then stops for that repository and hands back." | `Lane/Hold` → lane ends `blocked` | agent work + end of child |
| 2 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/AskBranch` (form, coordinator asks after the join, as the source has the lane hand back), then `Lanes` round 2 for the rest | person's step (loop: asked until usable or declined) |
| 3 | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | `Lane` prompts (the brief is the lane's prompts; LANE-BRIEF.md not given: context, listed in RESULT.md) | out of scope (the source's runtime) |
| 3 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` spawns one `Lane` per repository (parameters `repo`, `issues`, `notes`, `branch`) | per-item work (fan-out) |
| 3 | "Split a lane of more than about seven issues into sequential batches … The last batch owns the release." | — | out of scope (context window of the source's runtime) |
| 3 | "Done when every lane is running and none of their issues overlap." | `Lanes` handler spawns from `lanes` (overlap already refused by `Collect`'s trigger) | check |
| 4 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Lane/Fix` output `handback` {repo, pr, headSha, ticket, ci}; trigger checks `ci: "green"`, a 40-hex SHA, a PR number | agent work + check (bounded) |
| 4 | "prevention.md requires tests first" | `Lane/Fix` checklist (tests first, named in `handback.tests`) | agent work |
| 4 | "the session claims each issue" (issue-tracker.md defines the claims) | `Lane/Fix` checklist (claim before work) | agent work |
| 4 | "Launch one fresh reviewer in the background with REVIEWER-BRIEF.md. Name the risk … ask the reviewer to try to break it" | `Lane/Gate/Review` (fresh agent per pass) | agent work |
| 4 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Review` inputs `lastReviewed`, `findings` (earlier record) on pass ≥ 2 | agent work |
| 4 | "Judge every finding yourself, by the rubric" (class d rule; production-path tests; "below the gate" fail-open upgraded to high) | `Lane/Gate/Judge` checklist | agent work |
| 4 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Judge` output `verdict` (findings, rows, gate lines, decision) | agent work |
| 4 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Judge` events `merge`, `fix`, `hold`; `Lane/Gate/Amend` (the lane's fix), `Lane/Gate/AfterFix` (reverify or merge); bound: a critical still open on pass 3 → `hold` | decision + loop (bounded, no person) |
| 4 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Land` (agent), then `Lane/Pick` | agent work + per-item loop |
| 4 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `Land` trigger checks `landed` {merged, recordPosted, closed, sha = headSha}; `Hold` trigger checks the comment starts `Waiting on human:` | check |
| 4 | (engine) work the issues of a lane in order | `Lane/Pick` (data: `next`, `release`, `idle`) | decision (engine) |
| 4 | (engine) one gate for issue and release PRs ("Run the gate on it like any other pull request") | `Lane/Gate` composite, variable `kind`, then `Lane/AfterGate` | decision (engine) |
| 5 | "A lane's last step hands back its repository's version pull request ("version packages")." | `Lane/VersionPr` (agent) | agent work |
| 5 | "Run the gate on it like any other pull request." | `Lane/Gate` with `kind: "release"` | shared composite |
| 5 | "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop." | `Lane/Publish` checklist | agent work |
| 5 | "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions." | `Publish` output `release.versions` (from `npm view`); trigger checks it on `published` | agent work + check |
| 5 | "A brand-new package: … Leave the version pull request that would release it open … Comment `Waiting on human: first publish of <package>`" | `Publish` event `firstPublish` (PR left open, comment) | agent work → lane `waiting` |
| 5 | "A 404 for a package that already exists means npm has no trusted publisher … Comment the `npm trust github …` commands and "re-run the failed publish job"." | `Publish` event `untrusted` | agent work → lane `waiting` |
| 5 | (engine) the lane's result reaches the coordinator | `Lane/Report` (code: `shared/lanes/<repo>.json`), then `Followup/Gather` (code) | publish step (engine) |
| 6 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/HandOff` checklist | agent work (outside action: tracker) |
| 6 | "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request." | `HandOff` output `handoff.md` (optional) + `noteWritten`; the commit to a root PR maps to the output file (no root repository in the run) | agent work |
| 6 | note holds: "a table of issue → pull request → release" | `handoff.md` "## Issues" (from `laneResults[].merged`, `.release`) | item |
| 6 | note holds: "the gate findings that were fixed before merging" | `handoff.md` "## Gate findings fixed" (from `laneResults[].fixed`, written by `Amend`) | item |
| 6 | note holds: "every issue filed along the way" | `handoff.md` "## Issues filed" (from `laneResults[].filed`, written by `Fix`, `Review`) | item |
| 6 | note holds: "the numbered Waiting on human list" | `handoff.md` "## Waiting on human" (from `laneResults[].waiting`, written by `Hold`, `Publish`, plus `remaining`) | item |
| 6 | "comment one line on the root ticket linking the note" | `HandOff` checklist (when `noteWritten`) | agent work |
| 6 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `HandOff` checklist; recorded in `posted.md` | agent work |
| 6 | "report the same to the human, leading with what is blocked on them." | `HandOff` output `report.md` (first section "## Blocked on you" when anything waits) | output (tell the user) |
| A | "CI flakes. Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Fix`, `Amend`, `VersionPr` checklists (flakes → `filed`) | agent work |
| A | "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check." | `Fix`, `Review` output `filed` | agent work |
| A | "Shared container … own ports … scratch clones … stop only processes you started … return findings as text" | `Review` prompt (scratch clone, own ports); the rest | out of scope (the source's runtime) |
| A | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | `Publish`, `Fix` prompts (wait on checks); leaf `timeout` | out of scope (runtime), kept as prompt hints |

## Done-when checks

| Done when | Applies to | Trigger |
| --- | --- | --- |
| every issue in exactly one ordered lane, or set aside with a reason | Collect | `Collect`: refs unique, reasons non-empty, layer order, `buildsOn` earlier in the lane, every lane has a repo and issues |
| every lane running, none overlapping | Lanes | `Lanes` handler spawns one key per lane; overlap refused upstream by `Collect` |
| hand back once CI on that head is green | issue PR (`Fix`), fixed PR (`Amend`), version PR (`VersionPr`) | `Fix`, `Amend`, `VersionPr`: `ci === "green"`, 40-hex `headSha`, `pr` a number |
| merged with record posted | issue PR (`Land`) | `Land`: `landed.merged && landed.recordPosted && landed.closed && sha === handback.headSha` |
| left open with `Waiting on human` on its issue | issue PR, version PR (`Hold`) | `Hold`: `held.comment` starts `Waiting on human:` and `held.prOpen` matches `holdKind` |
| versions confirmed with `npm view` | version PR (`Publish`) | `Publish` on `published`: `release.versions` non-empty |
| first publish / untrusted left with a comment | version PR (`Publish`) | `Publish`: comment starts `Waiting on human:` (first publish), names `npm trust github` (untrusted) |
| handoff reported, root ticket checkpointed | HandOff | `HandOff`: `report.md` exists and leads with "## Blocked on you" when anything waits; `posted.md` names `Progress:`; label or Wayfinder comment when waiting |

## Ends

| End (root event) | Required by the source | Checked on every route into it |
| --- | --- | --- |
| `resolved` | every issue merged and closed (or set aside with a reason); Progress comment on the root ticket; report | HandOff trigger (no waiting → `resolved`); paths `happy`, `all-set-aside`, `ci-red-once`, `collect-wrong-once` |
| `waitingOnHuman` | a numbered Waiting on human list; ticket labelled `ready-for-human` (Wayfinder: comment instead); report leading with what is blocked | HandOff trigger; paths `critical-hold-new-branch`, `branch-declined`, `branch-unusable-twice`, `fix-bound`, `fix-failed`, `first-publish`, `untrusted`, `prepare-missing`, `collect-bound` |
| `failed` / `childFailed` (engine) | not named by the source | HandOff `failed`; Lanes `childFailed` → Gather/HandOff |

Lane (child) ends: `finished` (all merged, released or nothing to release), `waiting` (something waits on a human, branch free), `blocked` (an open PR blocks the branch).

## Loops

| Loop | Driver | Bound | Path |
| --- | --- | --- | --- |
| Collect sent back by its check | none | 3 tries → `checkFailed` → HandOff (waiting) | `collect-wrong-once`, `collect-bound` |
| Fix sent back (CI not green) | none | 3 tries → `checkFailed` → Hold | `ci-red-once`, `fix-bound` |
| Gate: Review → Judge → Amend → Review (re-verify) | none | 3 passes → `hold` | `critical-hold-new-branch` (3 passes), `happy` (fix then merge, 1 pass) |
| Amend sent back (CI not green) | none | 3 tries → `checkFailed` → Hold | listed untested (same check as Fix) |
| Pick → issue → Pick (per issue) | data | list length | `happy` (core lane: 2 issues) |
| AskBranch asked until usable | person | person declines | `branch-unusable-twice` |
| Lanes round 2 after AskBranch | person | person | `critical-hold-new-branch` |

## People

| Person | Asking state |
| --- | --- |
| the human (coordinator's user) — names the issues | start parameter `request` |
| the human — gives another branch name | `Followup/AskBranch` |
| the human — first publish, trusted publisher, anything "Waiting on human" | `out of run`: the run ends `waitingOnHuman`, the steps in `report.md` and the issue comments; the next run starts after they act |
| the reviewer | `Lane/Gate/Review` (an agent: "one fresh reviewer") |

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| process docs (README, merging, prevention, issue-tracker, projects table) | `docs` | `fixtures/docs/` |
| issue tracker | `tracker` | `fixtures/tracker/` (`tracker.sh`, `issues.json` written by `setup.sh` from `processes/Followup/scripted/tracker.json`, `log.jsonl`) |
| repositories (origin, CI, PRs, publish job, npm) | `repos` | named only; lanes run with stand-ins (RESULT.md) |

## Goals

Followup (root) outcome: "Every follow-up issue is merged and closed, set aside with a reason, or waiting on human with steps; the root ticket is checkpointed and the human has the report."
- issues collected, ordered, set aside with reasons → `Collect`
- each lane's issues merged and closed, or waiting → `Lanes` (children `Lane`), `AskBranch` (more branches)
- results gathered for the hand-off → `Gather`
- root ticket checkpointed, note if needed, label/comment, report → `HandOff`
- `AnyLanes` (engine) serves "set aside" with no lane to run.

Lane outcome: "Each issue of the lane is merged and closed or waiting on human; the repository is released or its release waits on a human; shared/lanes/<repo>.json holds the result."
- repository cloned, deferred bugs, release mechanics → `Prepare`
- next issue chosen in order → `Pick`
- PR with tests first and green CI → `Fix`
- gate passed or held → `Gate` (`Review`, `Judge`, `Amend`, `AfterFix`, `Approved`)
- merged with record, issue closed → `Land`
- held: Waiting on human comment → `Hold`
- version PR → `VersionPr`; released or waiting → `Publish`
- route after the gate → `AfterGate` (engine)
- result published to the coordinator → `Report`

Gate outcome: "The PR is approved to merge (findings fixed) or held for a human." → `Review` (findings), `Judge` (verdict), `Amend` (fixes), `AfterFix` (re-verify or merge), `Approved` (exit).
