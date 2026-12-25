# MAPPING: `followup` skill → processes `Followup` (root) and `Lane` (child, one per repository)

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). Root `Followup` collects, claims,
prepares, runs one `Lane` child per repository at once, asks for new branch names for blocked lanes,
and hands off. `Lane` works one repository's issues in sequence through the gate, then releases.

## Stages

| # | source (quoted) | state | kind |
| --- | --- | --- | --- |
| 0 | "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | start parameter `request` | parameter |
| 0 | "Read those four before step 1." (`docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`) | start parameter `docs` (the project's docs folder); every agent prompt names the files it needs | parameter |
| 1 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." "Group the issues by repository. Order the repositories by layer … Within a repository … bugs before features; an issue that another one builds on …; by issue number." | `Followup/Collect` | agent work (coordinator), checklist |
| 1 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: every ref in `found` placed once (lane or set aside), each set-aside with a reason, lane repo = ref repo, no ref in two lanes, lanes ordered by `layer` | check (bounded send-back) |
| 1 (engine) | "an issue that another one builds on before that other one" | `Collect` trigger: `buildsOn` of each lane issue appears earlier in its lane (an order with no cycle) | check |
| intro | "the session claims each issue" (claims defined by `issue-tracker.md`) | `Followup/Claim` | agent work (outside effect: tracker) |
| 2 | "attach it with `add_repo` and `access: "push"`, clone it, and register it" | `Followup/Prepare` clones `<origins>/<repo>.git` (the local equivalent of `add_repo`; registering is the cloud runtime's own) | agent work |
| 2 | "List its deferred bugs." "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | `Prepare` checklist → variable `repoNotes` | agent work |
| 2 | "Lanes get one branch name per repository: the session branch." | start parameter `branch`, passed to every `Lane` | parameter |
| 2 | "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head" | `Lane/Fix` prompt (git work of the lane) | agent work |
| 2 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | `Lane/Hold` (gate kind) → `Lane/Wrap` ends `blocked` with `remaining` | agent work + code end |
| 2 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/NextBlocked` (decision) → `Followup/AskBranch` (form, role `human`) → `Lanes` round 2 with `remaining` on the new branch; a branch equal to the blocked one is re-asked | decision + person's step (loop: asked until given) |
| 3.1 | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | out of scope as a file copy (the cloud session's scratchpad); the brief's folder is start parameter `briefs`, which every lane agent prompt reads (`LANE-BRIEF.md`) | parameter |
| 3.2 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` spawns one `Lane` per lane (parameters `repo`, `origin`, `issues` with `notes`, `branch`, `repoNotes`) and joins on `job:*` | per-item work (fan-out, parallel) |
| 3.3 | "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release." | out of scope: a split for an agent's context window (patterns.md, "Out of scope"); each lane agent state works one issue | out of scope |
| 3 | "Done when every lane is running and none of their issues overlap." | overlap: `Collect` trigger (no ref in two lanes); running: the `Lanes` handler spawns every lane of `lanes` | (engine) check |
| — | lane works its issues "strictly in sequence" | `Lane/Pick` (decision on `position`) | per-item work, one after another (loop) |
| — | "hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" ; `prevention.md` "requires tests first" | `Lane/Fix` (role `lane`): tests first, fix, PR, CI green → variable `handback` | agent work (outside effect: git, PR) |
| 4.1 | "Launch one fresh reviewer … Name the risk the change carries, and ask the reviewer to try to break it … A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Lane/Gate/Review` (role `reviewer`, fresh agent per visit), `review.md` | agent work (read-only) |
| 4.2 | "Judge every finding yourself, by the rubric:" class d rule; production-path rule; fail-open upgrade | `Lane/Gate/Judge` (role `coordinator`), `verdict.md` + variable `verdict` | agent work, checklist |
| 4.3 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Judge` outputs (`verdict.findings[]`, `verdict.fixes[]` with `row` and `gateLine`, `verdict.decision`); the lane's next states read `verdict` | variable |
| 4.3 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Lane/Gate/Verdict` (decision): `mergeIssue`/`mergeRelease`, `reverify` → `Lane/Gate/FixCritical` → `Review` (pass + 1), `hold` | decision + loop (bounded: 3 passes) |
| 4.4 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Merge` (role `lane`) → `Pick` (`position + 1`) | agent work (outside effect) |
| 4 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `Merge` trigger (`merged.recordPosted`, `merged.closed`, `merged.issue` = current), `Hold` trigger (`waitingLine` starts `Waiting on human:`, `held.prOpen`) | checks |
| 5 | "A lane's last step hands back its repository's version pull request" | `Lane/ReleasePr` (role `lane`) after `Pick:done` | agent work (outside effect) |
| 5 | "Run the gate on it like any other pull request." | the same `Gate` composite, `kind: "release"` set by `ReleasePr`'s trigger; `Verdict` routes by `kind` | shared composite |
| 5.3 | "A brand-new package: a human must publish its first version … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `Lane/NewPackage` (decision on `releasePr.packages[].firstPublish`) → `Hold` (`hold.kind: "firstPublish"`) | decision + agent |
| 5.1–5.2 | "You merge it, then wait for the `publish` job on the merge commit … Confirm the new versions with `npm view`. A green job is not proof" | `Lane/Publish` (role `coordinator`), variable `publish` | agent work (outside effect), wait inside the agent |
| 5.4 | "A 404 for a package that already exists means npm has no trusted publisher … Comment the `npm trust github …` commands and "re-run the failed publish job"." | `Publish:notTrusted` → `Hold` (`hold.kind: "trust"`) | agent work |
| 6 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Checkpoint` (role `coordinator`) | agent work (outside effect) |
| 6 | "Write a handoff note … only when the issues can't hold what is left … and commit it in the session's root pull request." note holds: table, gate findings fixed, issues filed, numbered Waiting on human list | `Checkpoint` (judgment: `note`), file `handoff.md` | agent work |
| 6 | "comment one line on the root ticket linking the note" | `Checkpoint` (when a note was written) | agent work |
| 6 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Followup/Flag` (decision: `clear`, `noTicket`, `mark`) → `Followup/MarkTicket` (label or comment by `ticketKind`) | decision + agent |
| 6 | "report the same to the human, leading with what is blocked on them." | `Followup/Report` (code), `report.md` starting with the Waiting on human list | code (output) |
| AW | "CI flakes. Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Lane/Fix`, `Lane/FixCritical`, `Lane/Merge` prompts; filed flakes in `laneFiled` | agent checklist |
| AW | "Problems outside an issue's scope, found by a lane or a reviewer, become new issues …, after a duplicate check. They never ride along in an unrelated pull request." | lane: `Fix` (`laneFiled`); reviewer's: `Judge` files them (`gateFiled`), since the reviewer only reports | agent work |
| AW | "Shared container. … own ports (port 0); reviewers work in their own scratch clones …; stop only processes you started …; subagents return their findings as text" | ports/processes: prompts of `Fix`, `Review` (one line each); "scratch clones": `Review` clones into `scratch/` of its own folder; "return findings as text": out of scope (the engine returns outputs) | prompt lines / out of scope |
| AW | "Waiting. Use a background bash until-loop on the check runs, or the publish job, with a long timeout. Pollers in the foreground hit the 10-minute limit." | out of scope as a tool limit; the waits are inside `Fix` (CI) and `Publish` (publish job), each with a leaf `timeout` | out of scope (runtime) |

## Sentences moved or left out

- "this skill is how one session drives many issues through it at once" + "the gate … which **you** run …, because lanes have no Agent tool to launch a reviewer": who starts the reviewer is the source's runtime split (patterns.md, "Out of scope"): the gate states sit inside `Lane`, with roles `reviewer` (Review) and `coordinator` (Judge, Publish) so the coordinator still judges and merges the release.
- "`disable-model-invocation: true`" front matter: out of scope (how the skill is started).
- "This skill repeats none of them": context; prompts point at the docs files.
- `REVIEWER-BRIEF.md`, `LANE-BRIEF.md`: linked documents I lack → start parameter `briefs` (a folder), with short fakes written from what the source says (fixtures/briefs/).
- "In the cloud, attach it with `add_repo`" → clone `<origins>/<repo>.git` (start parameter `origins`), noted in row 2.

## Required contents

| item | carried by | written by |
| --- | --- | --- |
| handback: repository, pull request, head SHA, ticket, CI green | `handback` {repo, pr, headSha, issue, ci} | `Lane/Fix` |
| verdict: each finding with judged severity and reason | `verdict.findings[]` {id, severity, reason} | `Lane/Gate/Judge` |
| verdict: for each fix the exact record row and the `<!-- gate: ... -->` line | `verdict.fixes[]` {finding, row, gateLine} | `Judge` |
| verdict: the decision | `verdict.decision` ∈ merge, reverify, waitingOnHuman | `Judge` |
| note: table issue → PR → release | `table` (rows) | `Followup/Gather` (code) → `Checkpoint` |
| note: gate findings fixed before merging | `fixedFindings` | `Lane/Merge` trigger keeps per issue, `Wrap` to shared, `Gather` |
| note: every issue filed along the way | `filedList` | `Fix`/`FixCritical`/`Merge` (`laneFiled`), `Judge` (`gateFiled`), lane triggers |
| note: numbered Waiting on human list | `waitingList` | `Hold` (`waitingLine`), `Wrap` (broke), `AskBranch` decline, `Gather` |
| Progress comment: the table + `Waiting on human:` lines | `progress` | `Checkpoint` |
| report: leading with what is blocked on the human | `report.md` | `Followup/Report` |

## Done when

| done when | kind of item | checked by |
| --- | --- | --- |
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | issue | `Collect` trigger |
| "every lane is running and none of their issues overlap" | lane | `Collect` trigger (overlap), `Lanes` handler (spawn all) |
| "merged with its record posted" | issue PR | `Merge` trigger: `merged.recordPosted === true`, `merged.closed === true` |
| "merged with its record posted" | version PR | `Publish` trigger: `publish.merged === true`, `publish.recordPosted === true` |
| "left open with `Waiting on human` on its issue" | issue PR (gate hold) | `Hold` trigger: `waitingLine` starts with `Waiting on human:`, `held.prOpen === true` |
| first publish: version PR left open, comment `Waiting on human: first publish of <package>` | version PR | `Hold` trigger: `waitingLine` contains `first publish of <pkg>` |
| 404: `npm trust github …` commands and "re-run the failed publish job" | version PR | `Hold` trigger: `held.comment` contains `npm trust github` and `re-run the failed publish job` |
| npm serves the versions ("A green job is not proof") | release | `Publish` trigger: every `publish.versions[]` has `served === true` for `published` |

## Otherwise / if not

- Issue closed / claimed / duplicate → set aside with reason (inside `Collect`, `setAside`).
- No issue left in any lane → `Collect:none` → `Checkpoint` (nothing to claim, prepare or run).
- Verdict not merge: `reverify` (critical fix, pass < 3) → `FixCritical`; critical still open at pass 3 → `hold`; `waitingOnHuman` → `hold`.
- Version PR: brand-new package → `Hold` first publish; existing package 404 → `Hold` trust; else released.
- Waiting list empty → no label (`Flag:clear`); no root ticket (a list was given) → `Flag:noTicket` (nothing to checkpoint or label; RESULT.md, ambiguity).
- Handoff note "only when the issues can't hold what is left": else no note and no link comment (`note: "none"`).
- Branch name: declined → the rest of that lane is not started; its issues go to the Waiting on human list (`NextBlocked` again).

## Ends

| end | process | what the source requires | routes into it |
| --- | --- | --- | --- |
| `handedOff` | Followup | Progress comment (when a root ticket), label/comment when list non-empty, report leading with blocked | `Report` (from `Flag:clear`, `Flag:noTicket`, `MarkTicket:marked`) |
| `checkFailed` | Followup | none (engine-like: an agent check failed past its bound or at once) | `Collect`, `Claim`, `Prepare`, `Checkpoint`, `MarkTicket` |
| `failed`, `timedOut` | Followup | none (engine) | every root agent state |
| `childFailed` | Followup | none (engine: a Lane code error) | `Lanes` |
| `laneDone` | Lane | every issue merged with record (or the lane continued), release merged/published or held with Waiting on human | `Wrap` after `Publish:published`, `Hold` (release kinds) |
| `blocked` | Lane | PR left open with `Waiting on human` on its issue; `remaining` issues named | `Wrap` after `Hold` (gate on an issue) |
| `broke` | Lane | the issue in progress and the reason on the Waiting on human list | `Wrap` after any lane agent's `failed`/`timedOut`/`checkFailed` |

## Loops

- `Lane/Pick` → … → `Merge` → `Pick`: one issue after another (position).
- `Gate`: `Review` → `Judge` → `Verdict:reverify` → `FixCritical` → `Review`, at most three passes (`pass`).
- `Review` check send-back (`badReview`, `reviewTries`, `checkFailed` on the third); `Judge` (`badVerdict`, `judgeTries`); `Collect` (`badCollect`, `collectTries`); `Prepare` (`badPrepare`, `prepareTries`).
- `AskBranch`: asked until given (blank, or the blocked branch again → `unusable`).
- `Lanes` → `Gather` → `NextBlocked` → `AskBranch` → `Lanes`: one more round per restarted lane (person-driven, ends when no blocked lane is left un-asked).

## People

- **human** (the person who names the issues): `AskBranch` (asking state). The human's other steps — first publish, trusted publisher, the Waiting on human list — are `out of run`: the run ends `handedOff` with them listed.

## Cast

Roles: `coordinator` (the session), `lane` (one subagent per repository), `reviewer` (a fresh reviewer per pass), `human`, `engine`.

| state | participants | event → initiator |
| --- | --- | --- |
| Collect, Claim, Prepare, Checkpoint, MarkTicket, Gather, Report, NextBlocked, Flag | coordinator | all → coordinator; failed/timedOut → engine |
| Lanes | coordinator, lane | joined → engine (join); childFailed → engine |
| AskBranch | coordinator, human | restart, unusable, skipped → human |
| Lane/Pick, Lane/Wrap | lane | lane |
| Lane/Fix, FixCritical, Merge, ReleasePr, Hold | lane | lane |
| Lane/Gate/Review | reviewer | reviewed, badReview → reviewer (checked by the coordinator's trigger) |
| Lane/Gate/Judge, Verdict, Publish | coordinator | coordinator |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker + git host (issues, claims, PRs, CI checks, publish job) | `gh` on PATH | `fixtures/bin/gh` over `fixtures/host/state.json`, log `fixtures/host/log.jsonl` |
| repositories (origin) | `origins` (folder of bare repos) | `fixtures/setup.sh` builds `origin/<repo>.git` from `fixtures/seed/<repo>/` |
| npm registry | `npm` on PATH | `fixtures/bin/npm` (`view`), registry in `fixtures/host/state.json` |
| project docs (`docs/process/*`, `docs/agents/issue-tracker.md`, `docs/projects.md`) | `docs` | `fixtures/project/docs/` |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `briefs` | `fixtures/briefs/` |

## Goals

Root outcome: "Every collected issue is merged and closed, set aside with a reason, or on the Waiting on human list; the root ticket (when one was named) carries a Progress comment and, when the list is not empty, the `ready-for-human` label or a Wayfinder comment; report.md leads with the Waiting on human list."

- issues collected, ordered, set aside → `Collect` (coordinator)
- issues claimed → `Claim` (coordinator)
- repos prepared (deferred bugs, release mechanics) → `Prepare` (coordinator)
- each issue merged + closed with record → `Lane/Merge` (lane), after `Lane/Gate` (reviewer + coordinator)
- each PR left open with Waiting on human → `Lane/Hold` (lane)
- tests first → `Lane/Fix` (lane)
- findings judged by the rubric → `Lane/Gate/Judge` (coordinator)
- reviewer findings out of scope become issues → `Judge` (coordinator); lane's → `Fix`/`FixCritical`/`Merge` (lane)
- release merged, publish job waited for, versions confirmed → `Lane/Publish` (coordinator)
- first publish / trust notices → `Lane/Hold` (lane, `hold.kind`)
- new branch name for a blocked lane → `AskBranch` (human)
- Progress comment, note, link → `Checkpoint` (coordinator)
- label / Wayfinder comment → `MarkTicket` (coordinator)
- report → `Report` (coordinator, code)

Composite `Lane/Gate` outcome: "The pull request's verdict is merge (fixes listed), or it is to wait on a human (a critical finding open after three passes, or the judge's call)." → `Review`, `Judge`, `Verdict`, `FixCritical`.
