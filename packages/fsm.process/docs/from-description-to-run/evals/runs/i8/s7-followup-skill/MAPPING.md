# MAPPING: Follow-up skill → `Followup` + `Lane`

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill, "followup").

Library: `processes/Followup` (the session: collect, prepare, lanes, hand off) and `processes/Lane` (one repository's issues, strictly in sequence, each through the gate, then its release). `Lane` is spawned once per repository, all at once.

## Outside resources

| resource the source assumes | in the run | fake (`fixtures/`) |
| --- | --- | --- |
| the issues the human names (root ticket or `owner/repo#n` list) | start parameter `request` (required) | tickets and issues in `workspace/tracker/` |
| the root ticket (checkpoint, label, link comment) | start parameter `rootTicket` (required) | `workspace/tracker/<owner>/<repo>/issues/<n>.json` |
| the issue tracker (claims, comments, labels, closing, filing) | folder under `workspace` (param) | `workspace/tracker/`, one JSON per issue, comments as an array |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `docs/process/handoffs.md` | files under `workspace/docs/` (param) | short versions written by `setup.sh` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked, not available) | files the Fix and Review prompts name, under `workspace/docs/skills/followup/` | short stand-in briefs (RESULT.md) |
| the repositories (`add_repo`, clone, register) | folders under `workspace/repos/<name>` (origin) | bare git repos with a package, `ci.sh`, `PUBLISHING.md` |
| pull requests, CI, merge with `expectedHeadSha` | files under `workspace/tracker/<owner>/<repo>/pulls/`, `ci.sh` in the clone | same |
| npm (`publish` job, `npm view`) | `workspace/bin/publish`, `workspace/bin/npm-view`, `workspace/registry/` | trust switch held in setup.sh's server side (`.registry-server/`) |
| the session branch | start parameter `branch` (required) | — |

## Stages

| # | source (quoted) | state | kind |
| --- | --- | --- | --- |
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | parameter `request` → `Followup/Collect` | start parameter |
| 2 | "Read those four before step 1" | `Collect` prompt (and every agent prompt names the doc it works from) | agent work (checklist) |
| 3 | "the session claims each issue" / "`docs/agents/issue-tracker.md` defines the claims" | `Collect` checklist: claim each kept issue | agent work |
| 4 | "it is open; it has no live claim; it is not a duplicate" | `Collect` checklist; each failed check → `setAside` with reason | agent work |
| 5 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Collect` → variable `lanes` (ordered by `layer`) | agent work |
| 6 | "bugs before features; an issue that another one builds on before that other one; by issue number" | order of `lanes[].issues` (an order, not a step) | agent work |
| 7 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` trigger: no ref twice, each lane one repo and its own issues, layers non-decreasing, each set-aside has a reason → else `unordered` back to `Collect` (bounded, 3 tries, then `failed`) | (engine) check |
| 8 | (every issue set aside) | `Collect:allSetAside` → `HandOff` | (engine) decision |
| 9 | "attach it with `add_repo` and `access: "push"`, clone it, and register it" | `Prepare` checklist (in the fake: clone `workspace/repos/<name>`) | agent work |
| 10 | "List its deferred bugs" | `Prepare` → `repos[repo].deferredBugs` | agent work |
| 11 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works" | `Prepare` → `repos[repo].release` | agent work |
| 12 | "Lanes get one branch name per repository: the session branch" | parameter `branch` → Lane parameter `branch` | parameter |
| 13 | "A lane restarts that branch from `origin/main` only after its previous pull request has merged ... `--force-with-lease`; where that push is refused, ... merges the previous pull request's squashed head" | `Lane/Fix` checklist | agent work |
| 14 | "A pull request left open blocks the branch ... The lane then stops for that repository and hands back" | `Lane/Pick:needBranch` (after `Work:parked`/`Work:stuck` with issues left) | decision |
| 15 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `Lane/AskBranch` (form `branch`); same branch → `sameBranch` back to `AskBranch` (asked until given); decline → `stopped` → `Finish` (rest listed as Waiting on human) | person's step + loop |
| 16 | "Write the lane brief from LANE-BRIEF.md" | the `Fix` prompt names `docs/skills/followup/LANE-BRIEF.md` | agent work (context) |
| 17 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` spawns one `Lane` per repository, parameters `repo`, `checkout`, `issues`, `release`, `deferredBugs` | per-item work (fan-out) |
| 18 | "Split a lane of more than about seven issues into sequential batches ... The last batch owns the release" | — | out of scope (the source's runtime: one agent's context) |
| 19 | "Done when every lane is running and none of their issues overlap" | overlap checked in row 7; join `Lanes:lanesDone` | (engine) join |
| 20 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Fix` → variable `handback`; trigger: `ci: "green"` → `handedBack`; red → `ciRed` back to `Fix` (bounded 3, then `failed` → `Stuck`) | agent work + loop |
| 21 | "Launch one fresh reviewer ... with REVIEWER-BRIEF.md. Name the risk ... try to break it" | `Lane/Review` → `review.md`, `reviewedSha` | agent work |
| 22 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Review` on `pass` > 1 (inputs `pass`, `reviewedSha`, earlier `review.md`) | agent work |
| 23 | "Judge every finding yourself, by the rubric" (class d, production path, fail-open upgrade) | `Lane/Judge` checklist → `verdict.md`, `findings`, `decision` | agent work |
| 24 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | `verdict.md` (required parts checked by the trigger: `Decision:` line, a `<!-- gate:` line per fix) | agent work |
| 25 | "merge after a fix" | `Judge:merge` → `MergeKind` → `Merge` | decision |
| 26 | "re-verify after a critical fix (at most three passes)" | `Judge:reverify` → `FixFindings` → `Review` (pass + 1); at pass 3 → `Judge:stillCritical` | loop (bounded) |
| 27 | "or Waiting on human" | `Judge:waitingOnHuman` → `Park` | decision |
| 28 | "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Merge` → `merged`; `Work:merged` → `Pick` | agent work |
| 29 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `Merge` / `Park` (comment `Waiting on human` with the exact steps) | agent work |
| 30 | "A lane's last step hands back its repository's version pull request" | `Pick:release` (something merged) → `Work/Kind:versionPr` → `OpenVersionPr`; none to open → `noVersionPr` | agent work |
| 31 | "Run the gate on it like any other pull request" | the same `Review` / `Judge` | agent work |
| 32 | "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop" | `Lane/Publish` checklist | agent work (wait inside the agent) |
| 33 | "Confirm the new versions with `npm view`. A green job is not proof" | `Publish` → `releaseResult.versions`; trigger requires versions for `published` | agent work |
| 34 | "A brand-new package: ... Leave the version pull request ... open ... Comment `Waiting on human: first publish of <package>`" | `Publish:firstPublish` | agent work |
| 35 | "A 404 for a package that already exists ... Comment the `npm trust github …` commands and "re-run the failed publish job"" | `Publish:notTrusted` | agent work |
| 36 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/HandOff/Checkpoint` → `progress.md` | agent work |
| 37 | "Write a handoff note ... only when the issues can't hold what is left" | `Checkpoint` → `noteNeeded`; `NoteChoice` | agent judgment + decision |
| 38 | "and commit it in the session's root pull request" | `WriteNote` checklist | agent work |
| 39 | note holds "a table of issue → pull request → release" | `handoff.md` `| Issue | Pull request | Release |`, from `summary.rows` (Gather) | content row |
| 40 | note holds "the gate findings that were fixed before merging" | `handoff.md` `## Gate findings fixed`, from `summary.fixed` (Lane `results[].findings`, from `Judge.findings`) | content row |
| 41 | note holds "every issue filed along the way" | `handoff.md` `## Issues filed`, from `summary.filed` (Lane `results[].filed`, from `Judge.filed` / `Fix.filed`) | content row |
| 42 | note holds "the numbered Waiting on human list" | `handoff.md` `## Waiting on human` numbered, from `summary.waiting` (Lane `waiting`, from `Park`, `Stuck`, `Publish`, `Finish`) | content row |
| 43 | "comment one line on the root ticket linking the note" | `WriteNote` checklist | agent work |
| 44 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `MarkChoice` (data: waiting non-empty) → `MarkTicket` (agent: label or comment) | decision + agent work |
| 45 | "report the same to the human, leading with what is blocked on them" | `Report` (code) → `report.md` (output = "tell the user") | code |
| 46 | "CI flakes. Re-run only the failed jobs, and file the flake ... never retry inside a test or push an empty commit" | `Fix` / `FixFindings` checklist (filed flake → `handback.filed`) | agent work (order inside a step) |
| 47 | "If the same flake fails on `main` and skips a deploy, raise it on its issue" | `Fix` checklist | agent work |
| 48 | "Problems outside an issue's scope ... become new issues in the project's own tracker, after a duplicate check" | `Judge` checklist (→ `filed`) | agent work |
| 49 | "Shared container: own ports, scratch clones, stop only own processes, findings as text" | `Review` / `Fix` prompts (scratch clone, port 0) | out of scope as steps (the source's runtime); kept as prompt rules |
| 50 | "Waiting. Use a background bash until-loop ... Pollers in the foreground hit the 10-minute limit" | inside `Fix`, `Publish` | out of scope (the source's runtime) |
| 51 | "the gate ... which you run for every pull request, because lanes have no Agent tool" | — | out of scope (who runs it: the source's runtime) |
| 52 | (results of a lane to the session) | `Lane/Finish` (code) → shared `lanes/<slug>.json`; `Followup/HandOff/Gather` reads them | (engine) publish + gather |
| 53 | (an agent step that cannot be done in a lane) | `Lane/Work/Stuck` → issue listed as Waiting on human, branch treated as blocked | (engine) failure route |

## Ends

| end | what the source requires | routes into it |
| --- | --- | --- |
| `Followup: resolved` | every issue merged and closed (record posted), released; root ticket has a `Progress:` comment; report written; no Waiting on human | `HandOff/Report:resolved` (from `Collect:collected` → … and from `Collect:allSetAside`) |
| `Followup: waitingOnHuman` | every issue merged and closed **or** left open with `Waiting on human` and exact steps; root ticket has `Progress:` + `Waiting on human:` lines and the `ready-for-human` label (Wayfinder: a comment); report leads with the blocked list; note when the issues can't hold it | `HandOff/Report:waitingOnHuman` |
| `Followup: failed` | nothing (the session could not collect, prepare or hand off) | `Collect:failed`, `Prepare:failed`, `HandOff:failed` |
| `Followup: childFailed` | — (a code error in a lane; every agent failure in a lane is routed to `Stuck`) | `Lanes:childFailed` |
| `Lane: handedBack` | `lanes/<slug>.json` lists every issue (merged / waiting with steps / not started) and the release | `Finish` |

## Loops

1. `Collect:unordered` → `Collect` (an agent check; bounded 3 → `failed`).
2. `Fix:ciRed` → `Fix` (CI not green on the handed-back head; bounded 3 → `failed` → `Stuck`).
3. `Judge:reverify` → `FixFindings` → `Review` → `Judge` (at most three passes; then `stillCritical` → `Park`).
4. `AskBranch:sameBranch` → `AskBranch` (asked until given: a person names the blocked branch again).
5. `Work:merged|parked|stuck` → `Pick` (per issue, in sequence).

## People

| person | asking state |
| --- | --- |
| the human (names the issues) | start parameters `request`, `rootTicket`, `branch` |
| the human (another branch name) | `Lane/AskBranch` |
| the human (first publish, trusted publisher, Waiting on human steps) | out of run: the run stops at `waitingOnHuman`; their steps are in the comments and `report.md` |

## Goals

`Followup` outcome: "Every named issue is merged and closed, or left open with Waiting on human and its steps; the root ticket is checkpointed and the human has the report."
- issues in ordered lanes, or set aside with a reason → `Collect`
- each repository cloned, deferred bugs and release mechanics known → `Prepare`
- each issue merged and closed or waiting on human, each repository released → `Lanes` (children `Lane`)
- root ticket checkpointed, note where needed, label/comment, report → `HandOff`

`Lane` outcome: "Every issue of the repository is merged with its record, or waiting on human; the release is published or waiting on human; the result is in the shared data."
- next item chosen, blocked branch noticed → `Pick`
- another branch for the rest → `AskBranch`
- the item through the gate to merged / parked / published → `Work`
- result in `lanes/<slug>.json` → `Finish`

`Work` outcome: "The pull request is merged with its record, or left open with Waiting on human; a version PR is published or waiting on human."
- issue or version PR → `Kind`
- a PR with green CI on its head → `Fix` / `OpenVersionPr`
- findings → `Review`; judged verdict → `Judge`; critical fixed → `FixFindings`
- merged and closed → `MergeKind` + `Merge`; released → `Publish`
- left open with steps → `Park`; a step that could not be done → `Stuck`

`HandOff` outcome: "progress.md posted, handoff.md when needed, ticket labelled or commented when blocked, report.md leads with the blocked list."
- lane results gathered → `Gather`
- Progress comment, note decision → `Checkpoint`; `NoteChoice`
- note + link comment → `WriteNote`
- label / Wayfinder comment → `MarkChoice`, `MarkTicket`
- report → `Report`
