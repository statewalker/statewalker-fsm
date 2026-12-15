# MAPPING: `followup` skill → processes `Followup` (root) and `Lane` (child, one per repository)

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). "The session" = the root process; a "lane" = one `Lane` child per repository.

## Stages

| # | Source (quoted) | Process / state | Kind |
|---|---|---|---|
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references." | Followup/`Name` (form `request`) | a person's step |
| 2 | "Read those four before step 1." (`docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`) | parameter `docsDir`, named by every agent prompt (Collect reads all four first) | outside resource |
| 3 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | Followup/`Collect` (agent), checklist item 1 → `setAside` | agent work |
| 4 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | Followup/`Collect`, checklist item 2 → `lanes` (ordered) | agent work |
| 5 | "Within a repository, order the issues: bugs before features; an issue that another one builds on before that other one; by issue number." | Followup/`Collect`, checklist item 3 → `lanes[].issues` order | agent work (order of a step, not a step) |
| 6 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | Followup/`Collect` outcome; trigger checks every named issue is in one lane or in `setAside` | agent work + check |
| 6a | (engine) "an issue that another one builds on before that other one" needs an order with no cycle | Collect prompt: a cycle sets both issues aside with reason "dependency cycle" | check |
| 7 | "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | Lane/`Prepare` (agent), item 1: clone the repository given as parameter `repo` from `reposDir` | agent work (add_repo/register are the source runtime's: out of scope; clone stays) |
| 8 | "List its deferred bugs." | Lane/`Prepare`, item 2 → `deferredBugs` | agent work |
| 9 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | Lane/`Prepare`, item 3 → `releaseMechanics` (incl. `brandNew` packages) | agent work |
| 10 | "Lanes get one branch name per repository: the session branch. A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head" | Lane/`Work` prompt (branch rules), variable `branch` | order of a step |
| 11 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back. Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | Lane/`Park` (agent) then Lane/`AskBranch` (form `branch`, the human); decline → lane `stopped` | agent work + a person's step |
| 11a | "never restart the branch over an open pull request" → an answer naming a blocked branch is unusable | `AskBranch` → `unusable` → `AskBranch` (loop: asked until given) | loop |
| 12 | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | `docsDir/LANE-BRIEF.md`, named in Lane/`Work` prompt | outside resource (start parameter) |
| 13 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | Followup/`Lanes` spawns one `Lane` per `lanes[]`, parameters `{repo, layer, issues, …}`; joins on `job:*` | per-item work (parallel) |
| 14 | "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release." | — | out of scope (the source's own runtime: context window) |
| 15 | "Done when every lane is running and none of their issues overlap." | Followup/`Collect` check (an issue in exactly one lane) + `Lanes` spawn keys per repo | check (engine) |
| 16 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | Lane/`Work` (agent): tests first (`prevention.md`), fix, open PR on `branch`, CI green → `handback` | agent work |
| 17 | "Launch one fresh reviewer … with REVIEWER-BRIEF.md. Name the risk … ask the reviewer to try to break it … A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | Lane/`Review` (agent; every visit is a fresh agent) → `findings`, `reviewedSha` | agent work |
| 18 | "Judge every finding yourself, by the rubric:" (3 rules: newly granted authority is class d; a test off the production path is not evidence → ask to reproduce; fail-open "below the gate" → high, cheap fixes ride along) | Lane/`Judge` (agent) → `verdict.findings[]` with severity and reason | agent work (decision) |
| 19 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | Lane/`Judge` → `verdict` {findings, records, gateLine, decision} | agent work |
| 20 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | Lane/`Judge` events `merge`, `reverify`, `waitingOnHuman`; `reverify` → Lane/`FixFindings` → `Review` (loop, bounded: pass 3 with a critical open → `waitingOnHuman`) | decision + loop |
| 21 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | Lane/`Land` (agent) then Lane/`NextItem` | agent work |
| 22 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | Lane/`Land` outcome / Lane/`Park` outcome | — |
| 23 | "A lane's last step hands back its repository's version pull request ('version packages'). Run the gate on it like any other pull request." | Lane/`NextItem` → item kind `release` → `Work` (open/find version PR) → `Review` → `Judge` | per-item (the release is the lane's last item) |
| 24 | "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop." | Lane/`Publish` (agent), item 1 | agent work (the until-loop is the source's runtime: out of scope) |
| 25 | "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions." | Lane/`Publish`, item 2 → `released` | agent work |
| 26 | "A brand-new package: a human must publish its first version and add its npm trusted publisher. Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | Lane/`Publish` event `firstPublish` | agent work, end of lane |
| 27 | "A 404 for a package that already exists means npm has no trusted publisher … Comment the `npm trust github …` commands and 're-run the failed publish job'." | Lane/`Publish` event `trustMissing` | agent work, end of lane |
| 28 | (engine) a child gives its parent only how it ended | Lane/`Report` (code): lane summary → shared `lanes/<repo>.json`; Followup/`Collate` (code) reads them | engine |
| 29 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | Followup/`Handoff` (agent), item 1 | agent work |
| 30 | "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left … commit it in the session's root pull request." | Followup/`Handoff`, item 2 → `handoff.md` (optional output), `noteWritten` | agent work |
| 31 | note holds "a table of issue → pull request → release" | `handoff.md` section `## Issues` from `laneResults[].items` | required content |
| 32 | note holds "the gate findings that were fixed before merging" | `handoff.md` section `## Gate findings fixed` from `laneResults[].items[].fixed` (Judge `verdict.findings` with `fix`) | required content |
| 33 | note holds "every issue filed along the way" | `handoff.md` section `## Filed` from `laneResults[].filed` (Work/Review output `filed`) | required content |
| 34 | note holds "the numbered Waiting on human list" | `handoff.md` section `## Waiting on human` from `laneResults[].waiting` (Park/Publish output `waiting`) | required content |
| 35 | "comment one line on the root ticket linking the note" | Followup/`Handoff`, item 3 | agent work |
| 36 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | Followup/`Handoff`, item 4 | agent work (decision inside) |
| 37 | "report the same to the human, leading with what is blocked on them." | Followup/`Handoff` → output file `report.md` (tell the user = an output) | output |
| 38 | "CI flakes. Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on main and skips a deploy, raise it on its issue." | Lane/`Work` and `FixFindings` prompt checklist → `filed` | agent work |
| 39 | "Problems outside an issue's scope, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check." | Lane/`Work`, `Review` prompt → `filed` | agent work |
| 40 | "Shared container. … own ports (port 0); reviewers work in their own scratch clones …; stop only processes you started …; subagents return their findings as text" | Review prompt: "work in your own scratch clone"; the rest | out of scope (the source's runtime) |
| 41 | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | — | out of scope (the source's runtime) |
| 42 | "the gate … which you run for every pull request, because lanes have no Agent tool to launch a reviewer" | Review/Judge are states of `Lane` | (engine) the split exists for the source's runtime; every agent state here is a fresh agent, so the gate lives in the lane child |
| 43 | (engine) a lane's next item / release / done | Lane/`NextItem` (code decision) | engine |
| 44 | (engine) merge route by item kind | Lane/`MergeKind` (decision) | engine |
| 45 | (engine) after Park, ask for a branch only if issues remain | Lane/`AfterPark` (decision) | engine |

## Ends

Root `Followup`:
- `completed` — every issue merged and closed (and released), nothing waiting on a human (also: no workable issue at all, every one set aside).
- `waitingOnHuman` — the hand-off has a non-empty Waiting on human list.
- `cancelled` — the human declined to name the issues (source names no end for it).
- `failed` — Collect cannot read what the human named (no tracker / unreadable root ticket).

Child `Lane` ends (all through `Report` → `laneDone`; the kind is in `laneStatus`): `released`, `firstPublish`, `trustMissing`, `stopped` (branch declined), `notPrepared` (Prepare failed), `nothingToRelease` (no PR merged).

## Loops

- L1 re-verify: `Judge:reverify` → `FixFindings` → `Review` → `Judge`, at most three passes; a critical still open at pass 3 → `waitingOnHuman`.
- L2 next item: `NextItem` → `Work` … `Land` → `NextItem` (one round per issue, then the release).
- L3 branch asked until usable: `AskBranch:unusable` → `AskBranch` (the branch named is the blocked one, or empty).

Declined forms: `Name` (→ `cancelled`), `AskBranch` (→ lane `stopped`).

## People

- **The human** (session owner): `Name` (names the issues), `AskBranch` (gives another branch name). The steps "Waiting on human" asks them for (first publish, npm trust, a decision on a parked PR) are `out of run`: the run ends `waitingOnHuman` and lists them.
- **Reviewer** (a fresh subagent): agent state `Review`.
- **Lane** (a subagent): agent states `Work`, `FixFindings`, `Land`, `Park`.

## Outside resources (all start parameters of `Followup`, passed to every `Lane`)

| Resource | Parameter | Fake |
|---|---|---|
| issue tracker (GitHub issues, PRs, labels, comments) | `tracker` | `fixtures/tracker/` (one JSON per issue/PR; comments in `comments[]`), written by `setup.sh` from `Followup/scripted/tracker.json` |
| repositories | `reposDir` | `fixtures/repos/<name>/` git repositories with `PUBLISHING.md`, built by `setup.sh` from `Lane/scripted/repos.json` |
| npm registry | `registry` | `fixtures/npm/registry.json`, from `Lane/scripted/repos.json` |
| process docs, `docs/projects.md`, LANE-BRIEF.md, REVIEWER-BRIEF.md | `docsDir` | `fixtures/docs/` (short fakes) |

## Goals

Followup outcome: "Every named issue is merged and closed, or waiting on human with exact steps; the root ticket is checkpointed and the human has the report."
- "every named issue sits in one ordered lane or is set aside" → `Collect`
- "every issue merged and closed or waiting on human" → `Lanes` (Lane children)
- "lane results gathered" → `Collate`
- "root ticket checkpointed, note written when needed, human told" → `Handoff`
- the human's naming → `Name`

Lane outcome: "Each issue of the lane is merged with its record posted and closed, or left open with Waiting on human; the repository is released or its blocker is on the version PR; the lane summary is in shared data."
- repository ready, release mechanics known → `Prepare`
- the next item chosen → `NextItem`
- a PR with green CI per item → `Work`
- gate passed per PR → `Review`, `Judge`, `FixFindings`
- merged + record + closed → `MergeKind`, `Land`
- left open with Waiting on human → `Park`, `AfterPark`, `AskBranch`
- released / blocker commented → `Publish`
- summary for the parent → `Report`
