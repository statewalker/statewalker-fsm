# MAPPING: `followup` skill → `Followup` + `Lane`

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). Library: `processes/Followup` (root, the
coordinator) and `processes/Lane` (one child per repository, spawned by `Followup/Lanes`).

Outside resources are one start parameter, `workspace`: a folder holding the documents the source links
(`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`,
`docs/projects.md`, `skill/LANE-BRIEF.md`, `skill/REVIEWER-BRIEF.md`), the issue tracker (`tracker/`, driven by
`bin/tracker`), the forge (pull requests, CI, merges, publish jobs: `bin/forge`), the npm registry (`bin/npm-view`)
and the repositories' origins (`origins/<owner>__<repo>.git`). The runs use a fake of all of it (`fixtures/ws`).
The human's words are the start parameter `request` (root ticket and/or `owner/repo#n` list); the session branch
is the start parameter `branch`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | start parameter `request` | parameter |
| 2 | "Read those four before step 1. This skill repeats none of them." | prompts of `Collect`, `Implement`, `Review`, `Judge`, `Land`, `Handoff`, `Post` name the four documents in `workspace/docs` | agent work (context) |
| 3 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | `Followup/Collect` checklist; failures go to `setAside` with a reason | agent work |
| 4 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Collect` → `lanes[]` ordered by `layer` (trigger checks non-decreasing layers) | agent work |
| 5 | "Within a repository, order the issues: 1. bugs before features; 2. an issue that another one builds on before that other one; 3. by issue number." | `Collect` → `lanes[].issues` order (trigger checks: no issue before one it builds on; else bug before feature; else by number) | agent work (+ trigger check) |
| 6 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: each ref once across `lanes` and `setAside`; every set-aside has a reason; else sent back (`retry`, at most 3 tries, then `failed`) | (engine) check |
| 7 | "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | `Followup/Prepare`: clone `workspace/origins/<repo>.git` into `workspace/checkouts/<repo>` (local equivalent of `add_repo`) | agent work |
| 8 | "List its deferred bugs." | `Prepare` → `repos[].deferredBugs` | agent work |
| 9 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | `Prepare` → `repos[].release`, `repos[].newPackages` (packages never published) | agent work |
| 10 | "Lanes get one branch name per repository: the session branch." | start parameter `branch`, passed to every `Lane` | parameter |
| 11 | "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Lane/Implement` prompt (branch rule) | agent work (order) |
| 12 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | `Lane/Hold` (code: records the waiting item) → `blockedWithRest` / `blockedLast` | code + decision |
| 13 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Lane/AskBranch` (form `branch`, role `human`); an answer equal to the blocked branch or blank is asked again (`unusable`, loop); a decline stops the lane (`stopped`) | person's step |
| 14 | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | out of scope: runtime of the source (the scratchpad); the lane prompts name `workspace/skill/LANE-BRIEF.md` directly | out of scope |
| 15 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed"." | `Followup/Lanes` spawns one `Lane` per `lanes[]` entry (key `lane-<owner>-<repo>`), parameters `repo, layer, checkout, issues, branch, workspace, deferredBugs, newPackages` | per-item work (parallel) |
| 16 | "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release." | out of scope: context-window limit of the source's runtime; a Lane works its issues one by one anyway | out of scope |
| 17 | "Done when every lane is running and none of their issues overlap." | `Collect` trigger (each ref once) + `Lanes` handler (one spawn per lane) | (engine) |
| 18 | "the gate … which **you** run for every pull request, because lanes have no Agent tool to launch a reviewer" | out of scope (the split); the gate runs inside each Lane: composite `Lane/Gate` | out of scope (split) |
| 19 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Lane/Implement` → `pr`, `headSha`, `ci`; trigger: `handedBack` only with `ci: "green"` and a 40-hex SHA; `ciRed` → `Hold` | agent work |
| 20 | "Launch one fresh reviewer … with REVIEWER-BRIEF.md. Name the risk … ask the reviewer to try to break it … A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Lane/Gate/Review` (agent; input `current.notes` = the risk; `reviewedSha`, `review.md`); later passes get the previous `verdict` | agent work |
| 21 | "Judge every finding yourself, by the rubric: … newly grants authority … is class d … A test that exercises the code without the production path … is not evidence … Ask the reviewer to reproduce … A reviewer's "below the gate" note is upgraded to high when it fails open" | `Lane/Gate/Judge` (agent, `verdict.md`, `verdict`); `reproduce` → `Review` (loop); trigger sends back a judgment that leaves a fail-open finding below high or a class-d finding below critical (`rejudge`, at most 3 tries, then `failed`) | agent work + check |
| 22 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Judge` → `verdict.findings[]`, `verdict.fixes[].row`, `verdict.fixes[].gateLine`, `verdict.decision`; trigger checks each | agent work + check |
| 23 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Gate` leaves on `merge` / `fix` / `fixCritical` / `waitingOnHuman`; `Lane/Fix` → `reverify` (back to `Gate`, pass + 1) or `fixedForMerge`; `Judge` trigger turns a critical still open at pass 3 into `waitingOnHuman` | loop (bounded) |
| 24 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Land` (agent) → `landed`; `Land` trigger raises `position` → `Lane/Pick` | agent work |
| 25 | "work … strictly in sequence" (lane) | `Lane/Pick` (data decision on `position`, `issues`) | decision (loop per item) |
| 26 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `Land` trigger (merged + closed + record) / `Hold` → the `Waiting on human` comment is posted by `Followup/Post` | (engine) |
| 27 | "A lane's last step hands back its repository's version pull request ("version packages"). Run the gate on it like any other pull request." | `Lane/VersionPR` (agent) → `Gate` with `kind: "release"`; `nothingToRelease` when no issue merged | agent work |
| 28 | "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop." | `Followup/Release` (agent; one repository at a time, by layer: `Followup/PickRepo`); posts the version PR's gate record (its verdict, shared by the lane) before merging: "Done for a pull request when it is merged with its record posted" (`releaseResult.recordPosted`) | agent work (loop per item) |
| 29 | "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions." | `Release` → `releaseResult.versions` (trigger: `released` needs versions) | agent work + check |
| 30 | "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `Release` → `firstPublish` (comment checked) | agent work |
| 31 | "A 404 for a package that already exists means npm has no trusted publisher … Comment the `npm trust github …` commands and "re-run the failed publish job"." | `Release` → `trustMissing` (comment checked) | agent work |
| 32 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Handoff` drafts `progress.md`; `Followup/Post` posts it | agent work (draft, then post) |
| 33 | "Write a handoff note … only when the issues can't hold what is left … and commit it in the session's root pull request." | `Handoff` → optional `handoff.md`, `noteNeeded`; `Post` commits it | agent work |
| 34 | "a table of issue → pull request → release" | `progress.md` table; data: `results[].ref, pr, status`, `releases[]` (from `Gather`, `Release`) | required content |
| 35 | "the gate findings that were fixed before merging" | `progress.md` section; data: `results[].findingsFixed` (from `Judge` → `Lane/Report`) | required content |
| 36 | "every issue filed along the way" | `progress.md` section; data: `results[].filed` (from `Implement`, `Review` → `Report`) | required content |
| 37 | "the numbered **Waiting on human** list" | `progress.md` + `report.md` numbered list; data: `waiting[]` (from `Hold`, `AskBranch` decline, `Release`) | required content |
| 38 | "comment one line on the root ticket linking the note" | `Post` (only when `handoff.md` was written) | agent work |
| 39 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Handoff` → `labelAction` (trigger checks it against `rootKind` and the list); `Post` applies it | agent work + check |
| 40 | "report the same to the human, leading with what is blocked on them." | `Handoff` → `report.md` (an output: "tell the user"); trigger: first line names the blocked items when the list is not empty | output |
| 41 | "CI flakes. Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Implement` and `Fix` prompts (checklist); filed issues → `filed` | agent work (order) |
| 42 | "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check. They never ride along in an unrelated pull request." | `Implement`, `Review` → `filed` | agent work |
| 43 | "Shared container … own ports (port 0); reviewers work in their own scratch clones …; stop only processes you started …; subagents return their findings as text" | `Implement`, `Review` prompts (the scratch-clone rule for Review) | agent work (order) |
| 44 | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | out of scope: the source runtime's foreground limit; `Implement`/`Release` prompts say "wait for the job" | out of scope |
| 45 | (engine) the coordinator needs every lane's result | `Followup/Gather` (code: reads `shared:lanes/<repo>.json`) | (engine) join + read |
| 46 | (engine) "lower layers merge and release first" | `PickRepo` releases in `lanes` order (by layer) after the join | (engine) order |

## Ends

| End (root event) | What the source requires | Routes into it |
| --- | --- | --- |
| `allDone` | every issue merged and closed (record posted), every version PR merged and its versions served by npm; root ticket carries the `Progress:` comment; no `ready-for-human` label | `Post` when `waiting` is empty |
| `waitingOnHuman` | each waiting issue/PR has a `Waiting on human:` comment with exact steps; root ticket carries `Progress:` + numbered `Waiting on human:` lines and `ready-for-human` (Wayfinder: a `Waiting on human:` comment instead); `report.md` leads with what is blocked | `Post` when `waiting` is not empty |
| `failed` | nothing posted; the run cannot collect or prepare | `Collect` failed / bound, `Prepare` failed, `Handoff` bound, `Post` failed |

Per-issue ends (inside `Lane`, recorded in `shared:lanes/<repo>.json`): `merged` (record + merge + close: `Land`), `waiting`
(`Hold`: PR left open, steps), `notStarted` (lane stopped: `AskBranch` declined). Per-repository release ends
(`Release`): `released`, `firstPublish`, `trustMissing`, `stuck` (`ReleaseStuck`), `held` (version PR gate said
Waiting on human), `none` (nothing merged).

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `Lane/Pick` → … → `Land` → `Pick` (issues in order) | data | list length |
| `Followup/PickRepo` → `Release` → `PickRepo` (repositories by layer) | data | list length |
| `Lane/Gate` → `Fix` → `Gate` (re-verify after a critical fix) | agent | 3 passes (source) → `waitingOnHuman` |
| `Lane/Gate/Judge` → `Review` (`reproduce` through the production path) | agent | the same 3 passes |
| `Lane/Gate/Judge` → `Judge` (`rejudge`: rubric broken) | check, no person | 3 tries → `failed` → `Hold` |
| `Followup/Collect` → `Collect` (`retry`: order or coverage broken) | check, no person | 3 tries → `failed` |
| `Followup/Handoff` → `Handoff` (`redraft`: table, list or label action wrong) | check, no person | 3 tries → `failed` |
| `Lane/AskBranch` → `AskBranch` (`unusable`: blank or the blocked branch) | person | none (person's loop); decline leaves |

## People

| Person | Asking state |
| --- | --- |
| the human (names the issues) | start parameters `request`, `branch` (the skill is started with words) |
| the human (another branch name) | `Lane/AskBranch` (role `human`) |
| the human (first publish, trusted publisher, open findings) | out of run: `Waiting on human:` comments; the run ends `waitingOnHuman` and the human's action starts the next run |
| the reviewer (fresh subagent) | agent state `Lane/Gate/Review` |

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| the four process documents + `docs/projects.md` + `docs/process/handoffs.md` | `workspace` (`docs/…`) | `fixtures/ws/docs/` (short fakes written from what the source says of them) |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `workspace` (`skill/…`) | `fixtures/ws/skill/` |
| issue tracker (claims, comments, labels, close, create) | `workspace` (`bin/tracker`, `tracker/`) | `fixtures/ws/bin/tracker` (shell, JSON files, `tracker/log.jsonl`) |
| GitHub (PRs, CI, merge with expected head SHA, publish job) | `workspace` (`bin/forge`) | `fixtures/ws/bin/forge` (shell over local git; CI = the repo's `test.sh`) |
| npm registry | `workspace` (`bin/npm-view`) | `fixtures/ws/bin/npm-view`; which packages exist / trust live in `fixtures/ws/.server/` |
| repositories | `workspace` (`origins/…`) | built by `fixtures/setup.sh` from `scripted/tracker.json` |

## Goals

Root `Followup` outcome: "Every follow-up issue is merged and closed or waiting on human with exact steps; each
repository with merged work is released or waiting on human; the root ticket carries the progress checkpoint and
the human has the report."
- issues collected, checked, grouped, ordered → `Collect`
- repositories cloned, deferred bugs and release mechanics known → `Prepare`
- every issue worked to merged/waiting → `Lanes` (children `Lane`)
- lane results available to the coordinator → `Gather`
- repositories released in layer order or waiting → `PickRepo`, `Release`, `ReleaseStuck`
- checkpoint, note, label, report drafted and checked → `Handoff`
- checkpoint, note, label posted → `Post`

`Lane/Gate` outcome: "verdict.md gives each finding a judged severity and reason, each fix its record row and gate
line, and one decision."
- the change attacked by a fresh reviewer → `Review`
- every finding judged by the rubric, decision made → `Judge`

`Lane` outcome: "Each issue of the lane is merged and closed, waiting on human, or not started (lane stopped); the
version PR is gated; the lane's result is in `shared:lanes/<repo>.json`."
- next issue chosen → `Pick`; change made, PR with green CI → `Implement`; gate → `Gate`; fixes → `Fix`;
  route by kind → `AfterGate`; merged/closed/recorded → `Land`; waiting recorded → `Hold`; new branch → `AskBranch`;
  version PR → `VersionPR`; result shared → `Report`.
