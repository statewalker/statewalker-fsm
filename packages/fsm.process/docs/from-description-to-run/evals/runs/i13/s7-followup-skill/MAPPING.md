# MAPPING: followup skill → Followup / Lane

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill, `name: followup`).

Library: `processes/Followup` (root, the coordinating session) and `processes/Lane` (one child per
repository: the lane, plus the gate and release the coordinator runs for that repository's pull
requests). Outside systems (GitHub repositories, issues, pull requests, CI, npm) are a local fake
under `fixtures/` (a hub repository with the four process docs, bare `origins/*.git`, a fake `gh`
and `npm view` in `fixtures/bin/`, every call logged in `host/log.jsonl`).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references." | start parameter `request` | parameter |
| 2 | "Read those four before step 1." (README, merging, prevention, issue-tracker) | start parameter `hub` (the docs checkout); every agent prompt names the doc it needs | parameter / context |
| 3 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | `Followup/Collect` checklist | agent work |
| 4 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Followup/Collect` (lanes ordered by `layer`) | agent work |
| 5 | "Within a repository … 1. bugs before features; 2. an issue that another one builds on before that other one; 3. by issue number." | `Followup/Collect` order; checked by the `Collect` trigger (kind order, `dependsOn` before, number order) | agent work + check |
| 6 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: every `found` ref exactly once in lanes ∪ setAside, each set-aside has a reason, lanes ordered | check (loop, bounded: `tries`, 3rd → `checkFailed`) |
| 7 | (engine) implied by "an issue that another one builds on before that other one": a dependency cycle has no order | `Collect` prompt: a cycle sets its issues aside with reason "dependency cycle"; trigger rejects an order breaking `dependsOn` | (engine) |
| 8 | "Collect" with nothing left (every issue set aside) | `Collect` event `empty` → `Gather` → `Handoff` | (engine) |
| 9 | "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | `Lane/Prepare`: clone the fake origin `<origins>/<owner>-<repo>.git` (local equivalent of add_repo) | agent work |
| 10 | "List its deferred bugs." | `Lane/Prepare` → `prep.md` section `## Deferred bugs` | agent work |
| 11 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | `Lane/Prepare` → `prep.md` `## Release`, variable `releaseInfo` | agent work |
| 12 | "Lanes get one branch name per repository: the session branch." | start parameter `branch` (default `claude/followup`), passed to each lane | parameter |
| 13 | "A lane restarts that branch from `origin/main` only after its previous pull request has **merged**. … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Lane/Fix` prompt (a lane enters `Fix` for the next issue only after `Merge`) | agent work |
| 14 | "A pull request left open blocks the branch. That happens on `Waiting on human`, or when a critical finding is still open after three passes. The lane then stops for that repository and hands back." | `Lane/Block` → `Lane/Report` → Lane ends `blocked` with the remaining issues in `shared:/lanes/<repo>.json` | agent work + end |
| 15 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/Blocked` (decision) → `Followup/AskBranch` (form, role `human`) → `Followup/Lanes` round n+1 spawns the lane again with the rest and the new branch | person's step (loop over blocked lanes) |
| 16 | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | out of scope: the brief is how the source's runtime gives a subagent its context; here the Lane child's prompts carry it, and they name `LANE-BRIEF.md` in the hub | out of scope |
| 17 | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed"." | `Followup/Lanes` spawns one `Lane` per plan lane, parameters `repo`, `issues` (with `notes`), `waitFor`, `branch` | per-item work (parallel) |
| 18 | "Split a lane of more than about seven issues into sequential batches … The last batch owns the release." | out of scope: batches exist to fit one agent's context; the Lane's per-issue loop gives each Fix a fresh agent | out of scope |
| 19 | "Done when every lane is running and none of their issues overlap." | `Collect` trigger (no ref in two lanes) + `Lanes` handler (one spawn per lane) | check |
| 20 | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Lane/Fix` → variable `handback` {repo, pr, head, ticket, ci}; trigger sends `handedBack` only with `ci: "green"`, else back to Fix (bounded `tries`, 3rd → `checkFailed`) | agent work + check (loop) |
| 21 | "Launch **one fresh reviewer** … with REVIEWER-BRIEF.md. Name the risk … ask the reviewer to try to break it" | `Lane/Gate/Review` (agent, prompt names REVIEWER-BRIEF.md and the issue's risk `notes`) | agent work |
| 22 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Lane/Gate/Review` on visit > 1: input `verdict.md`, `review.md` (previous), `fixback.head`; prompt: review `lastReviewed..head` only | agent work (loop) |
| 23 | "**Judge** every finding yourself, by the rubric" (class d; production path; below-the-gate fail-open → high) | `Lane/Gate/Judge` (agent, the coordinator) → `verdict.md`, variable `verdict` | agent work |
| 24 | "A test that exercises the code without the production path … Ask the reviewer to reproduce the fix through the shipped dependencies." | `Judge` decision `reproduce` → back to `Review` with the reason | loop (bounded with the passes) |
| 25 | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `verdict.md` (rows + gate line) read by `ApplyFix`, `Merge`, `Block` | data |
| 26 | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." + merge with no finding to fix | `Judge` events `merge` (→ `Cleared`), `fix` (→ `ApplyFix` → `Cleared`), `reverify` (→ `ApplyFix` → `Review`), `reproduce`, `hold` (→ `Held`); at pass 3 `reverify`/`reproduce` becomes `hold` | decision (loop bound: 3 passes) |
| 27 | (engine) a verdict outside the allowed decisions | `Judge` trigger: back to Judge with the allowed values as reason, bounded (`judgeTries`, 3rd → `checkFailed` → `Held`) | (engine) loop |
| 28 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Merge` (agent) → variable `merged`; trigger checks `record`, `closed`, `sha == head` | agent work + check |
| 29 | "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | ends of the per-PR chain: `Merge` (merged) or `Block` (`Waiting on human` comment) | check |
| 30 | "A lane's last step hands back its repository's version pull request ("version packages")." | `Lane/VersionPr` (agent) after `Pick:done` and `WaitLower` | agent work |
| 31 | "Order the repositories by layer … so lower layers merge and release first." | `Lane/WaitLower` waits for `shared:/released/<repo>.json` of every repo in `waitFor` (lower layers) before the version PR; each lane writes its file on every exit (`Report`) | wait |
| 32 | "Run the gate on it like any other pull request." | the same `Lane/Gate` composite, entered with `kind: "release"`; `AfterClear` / `AfterHold` route by `kind` | shared chain |
| 33 | "**You** merge it, then wait for the `publish` job on the merge commit, using a background until-loop." | `Lane/Publish` (agent, the coordinator): merge, wait for publish job | agent work |
| 34 | "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions." | `Lane/Publish` → `publish.versions` from `npm view`; trigger sends `published` only when every package's version is served | agent work + check |
| 35 | "**A brand-new package:** a human must publish its first version … Leave the version pull request that would release it open … Comment `Waiting on human: first publish of <package>` with the repository's own steps." | `Lane/NewPackage` (decision on `versionPr.packages[].isNew`) → `Lane/HoldFirst` (agent comment, PR left open) | decision + agent work |
| 36 | "**A 404 for a package that already exists** means npm has no trusted publisher … Comment the `npm trust github …` commands and "re-run the failed publish job". No code change is needed." | `Publish` event `untrusted` → `Lane/Trust` (agent comment) | agent work |
| 37 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Handoff` checklist item 1 (skipped when the request names no root ticket) | agent work |
| 38 | "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left … and commit it in the session's root pull request." | `Followup/Handoff` item 2: note in `<hub>/handoffs/`, committed on the session branch, root PR opened; `handoff.note` path or `""` | agent work |
| 39 | "comment one line on the root ticket linking the note" | `Handoff` item 3 (only with a note) | agent work |
| 40 | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Handoff` item 4; trigger checks `handoff.labelled` / `handoff.wayfinderComment` against the list | agent work + check |
| 41 | "report the same to the human, leading with what is blocked on them." | `Handoff` → `report.md` (first line `Blocked on you:` or `Nothing is blocked on you.`), shown at the end | output |
| 42 | "**CI flakes.** Re-run only the failed jobs, and file the flake …; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Fix` / `ApplyFix` prompts; filed flakes go to `handback.filed` | agent work (inside the step) |
| 43 | "**Problems outside an issue's scope**, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check. They never ride along" | found by a lane: `Fix` prompt, `handback.filed`; found by a reviewer: `findings[].outOfScope` → `Judge` gives it the reason "file as a new issue" (checked) → `Merge` (issue PR) / `Publish` (version PR) file them before merging, `merged.filed` / `publish.filed`, checked against the verdict by their triggers; all collected in the lane's `filed` | agent work + check |
| 44 | "**Shared container.** … own ports … own scratch clones … stop only processes you started … return findings as text" | out of scope (runtime of the source: one container shared by subagents); the reviewer prompt keeps "work in your own scratch clone" | out of scope |
| 45 | "**Waiting.** Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | out of scope (runtime limit); `Publish` prompt says to wait for the job | out of scope |
| 46 | "Ask the human for another branch name" — decline | `AskBranch` declined → the lane's remaining issues stay not started, listed as waiting on human (`declinedBranches`) → `Blocked` again | decline |

## Required contents (lists)

| Item | Carried by | Written in |
|---|---|---|
| handback: repository | `handback.repo` | `Lane/Fix` |
| handback: pull request | `handback.pr` | `Lane/Fix` |
| handback: head SHA | `handback.head` | `Lane/Fix` |
| handback: ticket | `handback.ticket` | `Lane/Fix` |
| verdict: each finding with judged severity and reason | `verdict.findings[].severity/reason` | `Lane/Judge` |
| verdict: for each fix, the record row and the gate line | `verdict.findings[].row`, `verdict.gate` | `Lane/Judge` |
| verdict: the decision | `verdict.decision` | `Lane/Judge` |
| handoff note: issue → PR → release table | `shared:/lanes/<repo>.json` `.issues[]` + `.release` → `handoff.md` | `Lane/Report`, `Followup/Handoff` |
| handoff note: gate findings fixed before merging | `.fixedFindings[]` | `Lane/Report` (from `verdict` at merge) |
| handoff note: every issue filed along the way | `.filed[]` | `Lane/Report` (from `handback.filed`) |
| handoff note: numbered Waiting on human list | `.waiting[]` | `Lane/Report`, `Followup/Gather` |
| Progress comment: the table + `Waiting on human:` lines | `handoff.progress` | `Followup/Handoff` |

## Done-when checks

| Done when | Per kind | Trigger |
|---|---|---|
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | issue | `Followup/Collect` |
| "every lane is running and none of their issues overlap" | lane | `Followup/Collect` (overlap) + `Lanes` spawns one per lane |
| "merged with its record posted" | issue PR | `Lane/Merge` (`merged.record`, `merged.closed`, `merged.sha`) |
| "merged with its record posted" | version PR | `Lane/Publish` (`publish.merged`, `publish.record`) |
| "left open with `Waiting on human` on its issue" | issue PR | `Lane/Block` (`hold.comment` starts `Waiting on human`) |
| "left open with `Waiting on human`" | version PR | `Lane/Block` (kind release) / `HoldFirst` (`Waiting on human: first publish of`) / `Trust` (`npm trust github`) |
| "once CI on that head is green" | handback | `Lane/Fix`, `Lane/ApplyFix` |

## Otherwise / if not

| Sentence | Route |
|---|---|
| issue closed / live claim / duplicate | set aside with reason (Collect) |
| CI not green | back to `Fix` (bounded) → `checkFailed` → `Block` (Waiting on human) |
| "re-verify after a critical fix (at most three passes)" | `Review` again; at pass 3 → `hold` |
| "where that push is refused, the lane merges the previous PR's squashed head" | inside `Fix` (prompt) |
| brand-new package | `HoldFirst` |
| 404 for an existing package | `Trust` |
| "if the list is not empty, label…" / Wayfinder | inside `Handoff`, checked by its trigger |
| a handoff note "only when the issues can't hold what is left" | inside `Handoff`; `handoff.note` may be `""` |
| an agent fails (a repo that cannot be cloned, a merge refused) | `failed`/`timedOut` → `Lane/Broken` → `Report` → Lane ends `broken`, listed waiting on human |

## Ends

| End | Required by the source | Checked on |
|---|---|---|
| `Followup` → `resolved` | every issue merged and closed (or set aside); Progress posted when a root ticket exists; report leads with "Nothing is blocked on you" | `Handoff` trigger, every route (`Gather` → `Handoff`) |
| `Followup` → `waitingOnHuman` | the numbered Waiting on human list is non-empty; root ticket labelled `ready-for-human` (Wayfinder: commented); report leads with "Blocked on you:" | `Handoff` trigger |
| `Followup` → `checkFailed` | (engine) Collect could not produce a valid plan in 3 tries | `Collect` trigger |
| `Followup` → `failed` | (engine) Collect or Handoff agent failed, or a lane hit a code error (`childFailed`) | engine |
| `Lane` → `finished` | every issue merged or waiting on human; release published or waiting on human | `Report` |
| `Lane` → `blocked` | a PR left open on an issue; the rest of the lane not started (`remaining`) | `Report` |
| `Lane` → `broken` | an agent step failed; what was done so far listed | `Report` |

## Loops

- `Collect` check loop (no person): `tries`, 3rd failed check → `checkFailed`.
- Per-issue loop in `Lane`: `Pick` (position) → … → `Merge` → `Pick`.
- `Fix` CI check (no person): `tries`, 3rd red handback → `checkFailed` → `Block`.
- Gate passes: `Review` → `Judge` → (`reverify`: `ApplyFix` →) `Review`, at most 3 passes (`pass`), then `hold`.
- `Judge` verdict check (no person): `judgeTries`, 3rd → `checkFailed` → `Held`.
- `Followup` rounds: `Lanes` → `Gather` → `Blocked` → `AskBranch` → `Lanes` (driven by the human; one round per blocked lane answered).

## People

- "the human": `Followup/AskBranch` (role `human`), and the reader of `report.md`.
- Waiting on human items (first publish, npm trust, open PRs): `out of run`: the run ends `waitingOnHuman`, the list in `report.md` and on the root ticket.
- Reviewer: a fresh agent (`Review`), not a person.

## Outside resources

| Resource | Parameter | Fake |
|---|---|---|
| the hub (docs/process/*.md, docs/agents/issue-tracker.md, docs/projects.md, LANE-BRIEF.md, REVIEWER-BRIEF.md, handoffs/) | `hub` (a clone path) and `origins` | `fixtures/seed/acme-hub` → `origins/acme-hub.git`, cloned to `hub/` by setup.sh |
| repositories | `origins` (folder of bare repos, `<owner>-<repo>.git`) | `fixtures/seed/<owner>-<repo>` → `origins/*.git` |
| issue tracker, pull requests, CI, publish job | `gh` on PATH | `fixtures/bin/gh` (`host/*.json`, `host/log.jsonl`) |
| npm registry | `npm view` on PATH | `fixtures/bin/npm` (`host/registry.json`) |
| LANE-BRIEF.md, REVIEWER-BRIEF.md (linked, not given) | in the hub | short fakes written from what the source says of them |

## Goals

Root `Followup` outcome: "Every collected issue is merged and closed, set aside with a reason, or on the
Waiting on human list; each repository's release is published or waiting on human; report.md leads
with what is blocked on the human."
- every issue merged and closed → `Lane/Merge` (per issue), joined by `Followup/Lanes`
- set aside with a reason → `Followup/Collect`
- on the Waiting on human list → `Lane/Block`, `Lane/HoldFirst`, `Lane/Trust`, `Lane/Broken`, `Followup/AskBranch` decline; listed by `Followup/Gather`
- release published → `Lane/Publish`; waiting → `HoldFirst`, `Trust`, `Block`(release)
- root ticket checkpointed, note, label → `Followup/Handoff`
- report.md → `Followup/Handoff`

`Lane` outcome: "shared lanes/<repo>.json lists each issue merged (with its PR and record) or waiting on
human, the release result, the findings fixed and the issues filed; released/<repo>.json is written."
- prepared checkout and release mechanics → `Prepare`
- per issue PR → `Fix`; gate → `Gate`; merged → `Merge`; waiting → `Block`
- release → `WaitLower`, `VersionPr`, `Gate`, `NewPackage`, `Publish`, `HoldFirst`, `Trust`
- the shared files → `Report`

`Gate` outcome: "verdict.md holds the judged findings, their record rows and the gate line, and the
pull request is cleared to merge (its fixes pushed) or held."
- review → `Review`; judged → `Judge`; fixes pushed → `ApplyFix`; exits → `Cleared`, `Held`.
