# MAPPING: the `followup` skill → processes `Followup` (root) and `Lane` (one per repository)

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill).
Library: `processes/Followup`, `processes/Lane`. Fakes: `fixtures/` (tracker, git origins, a host CLI, npm, the workspace docs).

## Outside resources

| The source assumes | Here | Fake |
| --- | --- | --- |
| the issue tracker (issues, claims, comments, labels, "the project's own tracker") | `<workspace>/bin/tracker` | `fixtures/bin/fake.mjs` over `tracker/issues.json`, every call in `tracker/log.jsonl` |
| the repositories ("attach it with `add_repo` … clone it, and register it") | clone of `<workspace>/origins/<owner>/<name>.git` (local equivalent of `add_repo`) | bare repos built by `fixtures/setup.sh` |
| GitHub pull requests, CI, merge with `expectedHeadSha`, the `publish` job | `<workspace>/bin/host` | `fake.mjs`, state in `host/state.json`, log in `host/log.jsonl` |
| npm (`npm view`) | `<workspace>/bin/npm` | `fake.mjs` over `host/npm.json` |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `docs/process/handoffs.md` | `<workspace>/docs/...` | short fakes written from what the source says of them |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked, not given) | `<workspace>/briefs/...` | short fakes; a step works from each, so they are reached through the start parameter `workspace` |
| the root repository holding `handoffs/` and the session's root pull request | origin `acme/meta` | bare repo |

Start parameters (root): `request` (the words the human starts with: a root ticket or a list of `owner/repo#n`), `workspace` (the folder holding the docs, the tools and the origins), `branch` (the session branch, default `claude/followup`).

## Stages

| Source (quoted) | State | Kind |
| --- | --- | --- |
| "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | start parameter `request`; `Followup/Collect` reads it | parameter |
| "Read those four before step 1" | `Collect` prompt (and every lane prompt names the doc it needs) | agent checklist |
| "check three things: it is open; it has no live claim; it is not a duplicate" | `Collect` checklist; a failing issue goes to `setAside` with that reason | agent work |
| "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Collect` → `lanes` (ordered, each with `layer`) | agent work |
| "Within a repository … 1. bugs before features; 2. an issue that another one builds on before that other one; 3. by issue number" | `Collect` → each lane's `issues` in that order; checked by `Collect`'s trigger | agent work + check |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` trigger: every ref of `found` in exactly one lane or in `setAside` with a reason, each lane in the order above, lanes by layer; else `recollect` (bounded 3 tries → `checkFailed`) | check, loop |
| (engine) no lane left after collecting | `Collect` → `nothingToDo` (root end) | decision |
| "For each repository: In the cloud, attach it with `add_repo` … clone it, and register it" | `Lane/Prepare`: clone `<workspace>/origins/<repo>.git` (local equivalent) | agent work |
| "List its deferred bugs" | `Prepare` → `prep.md` `## Deferred bugs` | agent work |
| "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works" | `Prepare` → `prep.md` `## Release` (version PR, publish job, first publish) | agent work |
| "Lanes get one branch name per repository: the session branch" | Lane parameter `branch` (root `branch`) | parameter |
| "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Lane/Fix` prompt (first step of each issue after a merge) | agent checklist |
| "A pull request left open blocks the branch … The lane then stops for that repository and hands back. Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `Lane/Park` (leave it open), then `Lane/NewBranch` (form) when issues remain; the same branch name again is re-asked | person's step, loop |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad" | out of scope: how the source's runtime briefs a subagent; the lane prompts name `<workspace>/briefs/LANE-BRIEF.md` | out of scope |
| "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or 'first publish needed'" | `Followup/Lanes` spawns one `Lane` per lane at once, parameters `repo`, `slug`, `issues` (with `risk`), `waitFor`, `workspace`, `branch` | per-item work (parallel) |
| "Done when every lane is running and none of their issues overlap" | `Collect`'s check (each ref in exactly one lane); spawning is the handler's | check |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release" | out of scope: a context-window split; the lane works its issues one after another anyway | out of scope |
| (lane works its issues) "one subagent working one repository's issues strictly in sequence" | `Lane/Pick` (data decision on `position`) → `Fix` … → `Pick` | per-item work (sequential), loop |
| `docs/process/prevention.md` "requires tests first"; `docs/agents/issue-tracker.md` "defines the claims"; "the session claims each issue" | `Lane/Fix` checklist: claim, failing test first, fix, open the PR | agent work |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Fix` → `handback` `{ pr, headSha, ci }`; trigger requires `ci: "green"` and a 40-hex `headSha`; else `ciRed` (bounded 3 tries → `checkFailed` → `Park`) | check, loop |
| "The gate is the merge gate, which you run for every pull request, because lanes have no Agent tool to launch a reviewer" | `Lane/Gate` composite inside the lane; who runs it is the source's runtime split: out of scope | composite |
| "Launch one fresh reviewer in the background with REVIEWER-BRIEF.md. Name the risk … ask the reviewer to try to break it" | `Gate/Review` (agent), `review.md` one finding per line `- F<n> [class <a-e>] …` or `No findings` | agent work |
| "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Review` on `pass > 1`: inputs `reviewedSha`, `verdict.md` of the previous pass | agent work |
| "Judge every finding yourself, by the rubric" + its three rules (class d, production path, fail-open upgraded) | `Gate/Judge` (agent) checklist; `verdict.md` names every `F<n>` of `review.md` (checked) | agent work, check |
| "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `Judge` → `verdict.md` (findings, record rows, gate line) and `decision` | agent work |
| "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | `Judge` events `merge`, `reverify`, `hold`; `reverify` at pass 3 → `hold` | decision, loop (bounded) |
| (re-verify) "after a critical fix" | `Gate/Refix` (agent): fix the critical findings, push, CI green, new `headSha` → `Review` | agent work |
| "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Land` (agent): apply the verdict's fixes, post the record, merge with `expectedHeadSha`, close; trigger raises `position` → `Pick` | agent work |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `Land` trigger (`merged`, `recordPosted`, `closed`); `Park` trigger (`comment` starting `Waiting on human`) | check |
| (engine) a landing the host refused (not merged) | `Land` → `notMerged` → `Park` (fails at once: an outside effect) | check |
| "A lane's last step hands back its repository's version pull request ('version packages')" | `Lane/VersionPR` (agent) → `handback` | agent work |
| "Run the gate on it like any other pull request" | `Gate` again with `kind: "release"`, routed after by `AfterMerge` / `AfterPark` | shared composite |
| "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop" | `Lane/Publish` (agent) | agent work |
| "Confirm the new versions with `npm view`. A green job is not proof" | `Publish` → `release.versions` from `npm view`; trigger requires them for `released` | check |
| "A brand-new package: a human must publish its first version … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `Publish` → `release.status: "firstPublish"` → `releaseHeld` | agent work, end of lane |
| "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'" | `Publish` → `release.status: "noTrustedPublisher"` → `releaseHeld` | agent work |
| (engine) a lane with nothing merged has nothing to release | `Lane/NeedRelease` (data decision on `merged`) | decision |
| (engine) "so lower layers merge and release first" with lanes started at once | `Lane/AwaitLower`: waits for `shared/released/<slug>.json` of every lane of a lower layer (`waitFor`) | wait |
| (engine) the lane's results to the coordinator | `Lane/Report` (code): `shared/lanes/<slug>.json`, `shared/released/<slug>.json` | code |
| (engine) rule 4/5: an agent of the lane failed | `Lane/LaneFailed` (code): the same files, `status: "failed"`, a Waiting-on-human line; sends `reported` | code |
| (engine) the coordinator reads every lane | `Followup/Aggregate` (code) → `summary` | code |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Handoff` (agent) checklist, `progress` | agent work |
| "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request" | `Handoff` → `notePath` (`""` when none), in `acme/meta` `handoffs/<subject>/` | agent work |
| "The note holds: a table of issue → pull request → release; the gate findings that were fixed …; every issue filed along the way; the numbered Waiting on human list" | `Handoff` prompt; data from `summary.rows`, `summary.fixedFindings`, `summary.filed`, `summary.waiting` | required contents |
| "comment one line on the root ticket linking the note" | `Handoff` checklist (only with a note) | agent work |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Handoff` → `flagged`: `"ready-for-human"` or `"comment"`; trigger checks it when `summary.waiting` is not empty | agent work, check |
| "report the same to the human, leading with what is blocked on them" | `Handoff` → `report.md`, first line `Waiting on human` when the list is not empty | output |
| "CI flakes. Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue" | `Fix`, `Refix`, `Land` prompts (the agent's own retry); `filed` | agent checklist |
| "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check" | `Fix`, `Judge` → `filed` (refs), collected into `summary.filed` | agent work |
| "Shared container … own ports (port 0); reviewers work in their own scratch clones …; stop only processes you started" | `Review`, `Fix` prompts | agent checklist |
| "subagents return their findings as text in their final message" | out of scope: how the source's runtime passes results (here: files and variables) | out of scope |
| "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit" | `Fix`/`Publish` prompts (how to wait); the 10-minute limit is the source's runtime: out of scope | agent checklist |

## Required contents

| List item | Carried by | Written by |
| --- | --- | --- |
| handback: repository | Lane parameter `repo` | — |
| handback: pull request, head SHA | `handback.pr`, `handback.headSha` | `Fix`, `Refix`, `VersionPR` |
| handback: ticket | `issue.ref` | `Pick` |
| handback: CI green | `handback.ci` | same |
| verdict: each finding with severity and reason | `verdict.md` lines `F<n>: <severity> — <reason>` | `Judge` |
| verdict: record row and `<!-- gate: ... -->` line per fix | `verdict.md` `## Record` | `Judge` |
| verdict: the decision | `decision` | `Judge` |
| note: issue → PR → release table | `summary.rows` | `Report` → `Aggregate` → `Handoff` |
| note: gate findings fixed before merging | `summary.fixedFindings` (from `fixes` of each merged PR) | `Judge` → `Land` trigger |
| note: every issue filed | `summary.filed` | `Fix`, `Judge` |
| note: numbered Waiting on human list | `summary.waiting` | `Park`, `Publish`, `NewBranch` decline, `LaneFailed` |

## "Done when" checks

| Done when | Applies to | Trigger |
| --- | --- | --- |
| every issue in exactly one ordered lane or set aside with a reason | each collected issue | `Followup/Collect` |
| every lane running, no issue overlapping | lanes | `Collect` (no overlap), `Lanes` handler (spawn) |
| a PR merged with its record posted | issue PR | `Lane/Land` (`merged`, `recordPosted`, `closed`) |
| a PR left open with `Waiting on human` on its issue | issue PR, version PR | `Lane/Park` (`comment` starts with `Waiting on human`) |
| a release confirmed by `npm view` | version PR | `Lane/Publish` (`versions` not empty) |
| the hand-off: report leads with what is blocked | root | `Followup/Handoff` |

## Otherwise / if not

| Source | Route |
| --- | --- |
| issue closed / claimed / duplicate | `setAside` with that reason (no route of its own) |
| CI not green on the handback | `Fix` `ciRed` → `Fix` (3 tries) → `checkFailed` → `Park` (Waiting on human: CI) |
| a critical finding → re-verify | `Judge` `reverify` → `Refix` → `Review` |
| "a critical finding is still open after three passes" | `Judge` `hold` at pass 3 → `Park` |
| Waiting on human | `Judge` `hold` → `Park` |
| previous PR open: the force-push refused | `Fix` prompt: merge the previous PR's squashed head instead |
| a brand-new package / a 404 for an existing one | `Publish` → `releaseHeld` |
| the human gives no other branch name (declines `NewBranch`) | `stopped` → `NeedRelease` (the rest of the lane is set aside, listed as waiting) |
| a merge the host refused | `Land` `notMerged` → `Park` |
| an agent fails or times out in a lane | `LaneFailed` → `reported` |
| an agent fails or times out in the root | root ends `failed` / `timedOut` |

## Ends

| End | What the source requires | Routes |
| --- | --- | --- |
| `resolved` (root) | every issue merged and closed, each repository released; Progress comment posted; report to the human | `Handoff` with `summary.waiting` empty |
| `waitingOnHuman` (root) | Progress comment with `Waiting on human:` lines; ticket labelled `ready-for-human` (Wayfinder: commented); report leads with what is blocked | `Handoff` with `summary.waiting` not empty |
| `nothingToDo` (root, engine) | every issue set aside with a reason | `Collect` |
| `checkFailed` (root, engine) | Collect could not produce a valid ordering in 3 tries | `Collect` |
| `failed`, `timedOut` (root, engine) | — | `Collect`, `Handoff` |
| Lane `reported` (child) | `shared/lanes/<slug>.json` holds rows, fixed findings, filed issues, waiting list | `Report`, `LaneFailed` |

## Loops

| Loop | Bound |
| --- | --- |
| `Collect` recollect | 3 tries → `checkFailed` |
| issues of a lane (`Pick` → … → `Pick`) | the lane's issue list |
| `Fix` CI not green | 3 tries → `checkFailed` → `Park` |
| gate re-verify (`Review` → `Judge` → `Refix` → `Review`) | 3 passes ("at most three passes") → `hold` |
| `Review` output malformed | 3 tries → `checkFailed` → `LaneFailed` |
| `Judge` verdict missing a finding / bad decision | 3 tries → `checkFailed` → `LaneFailed` |
| `NewBranch` asked until a branch other than the blocked one is given | person-driven (declinable) |

## People

| Person | Here |
| --- | --- |
| the human who names the issues | start parameter `request` |
| the human asked for another branch name | `Lane/NewBranch` (form, role `human`) |
| the human who must act on `Waiting on human` items (first publish, trusted publisher, held PRs) | out of run: the run ends `waitingOnHuman` with the numbered list |
| the reviewer | `Gate/Review` (agent) |

## Goals

Root outcome: "Every collected issue is merged and closed, or left waiting on human with its steps; every repository with a merge is released or waiting on human; the root ticket carries a Progress comment and the human has the report."
- issues grouped and ordered, set-aside ones with reasons → `Collect`
- each issue merged and closed, or waiting on human → `Lanes` (each `Lane`)
- each repository released or waiting → `Lanes` (each `Lane`)
- the lanes' results in one table → `Aggregate`
- Progress comment, note when needed, label/comment, report → `Handoff`

Lane outcome: "`shared/lanes/<slug>.json` lists each issue merged (with its PR) or waiting on human, the release, the fixed findings and the issues filed."
- clone, deferred bugs, release mechanics → `Prepare`
- one issue at a time → `Pick`
- a green PR per issue → `Fix`
- gate verdict → `Gate`
- merged, recorded, closed → `Land`
- open with Waiting on human → `Park`; another branch → `NewBranch`
- release ordered after lower layers → `NeedRelease`, `AwaitLower`
- version PR → `VersionPR`, gate → `Gate`, publish confirmed → `Publish`
- result to the coordinator → `Report` / `LaneFailed`

Gate outcome: "`verdict.md` judges every finding of the last review and `decision` is merge or hold."
- findings → `Review`; judged → `Judge`; critical fixed → `Refix`
