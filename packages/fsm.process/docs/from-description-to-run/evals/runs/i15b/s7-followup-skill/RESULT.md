# RESULT — `followup` skill → `Followup` + `Lane`

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). Skill: `.claude/skill-variants/b/`.

## Scripted paths (`logs/check/summary.txt`)

```
PASS       all-set-aside (handedOff)
PASS       bounds (waitingOnHuman)
PASS       branch-declined (waitingOnHuman)
PASS       collect-bound (checkFailed)
PASS       collect-failed (failed)
PASS       collect-wrong-once (handedOff)
PASS       lane-failed (childFailed)
PASS       main (handedOff)
PASS       release-blocked (waitingOnHuman)
PASS       review-judge-wrong-once (handedOff)
PASS       three-passes-branch (waitingOnHuman)
```

11/11 PASS, no `AMBIGUOUS`.

| path | what it shows |
| --- | --- |
| main | root ticket acme/meta#1 → 6 issues, 3 set aside (closed, live claim, duplicate); 2 lanes by layer; core#1 (bug) before core#2 (builds on it); core#2's critical fails-open finding → reverify → second pass clean → merge; out-of-scope finding filed (acme/core#200); both releases published; nothing waits |
| three-passes-branch | app#5's critical stays open three passes → Waiting on human → lane held with app#9 left → the human gives an unusable branch twice, then a new one → round 2 lane merges app#9 and releases → ends waitingOnHuman (app#5) |
| branch-declined | same, the human declines → app#9 left over, handoff note written |
| release-blocked | two parallel lanes ending differently: acme/legacy (404 for an existing package → trust commands) and acme/widgets (brand-new package → first publish, version PR left open) |
| collect-wrong-once / collect-bound | Collect's check fails once / three times (`checkFailed`) |
| review-judge-wrong-once | Review's and Judge's checks each fail once |
| bounds | three lanes each stop on a check bound: Prepare (acme/bare), Review (acme/core#10), Judge (acme/app#11) |
| all-set-aside | every issue set aside → Handoff directly |
| lane-failed | Prepare fails (repository missing) → the lane fails → `childFailed` |
| collect-failed | the docs folder is missing → Collect fails → `failed` |

## Real agent (`logs/check/summary-claude-real-core.txt`)

```
PASS       real-core (handedOff)
  agent    agent.Judge.1.json: claude
  agent    agent.Judge.2.json: claude
  agent    agent.Land.1.json: claude
  agent    agent.Prepare.1.json: claude
  agent    agent.Publish.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Review.2.json: claude
  agent    agent.VersionPr.1.json: claude
  agent    agent.Work.1.json: claude
  agent    agent.Collect.1.json: claude
  agent    agent.Handoff.1.json: claude
  not run by a real agent here: Hold
```

Path `paths/real-core.json`: request "Resolve the follow-ups of acme/meta#2" (root ticket linking acme/core#1, "Token cache ignores revocation"), the real `acme/core` repository in the fake host. It ended **handedOff**, as expected, by the main chain: Collect → Lane (Prepare → Pick → Work → Gate → Land → Pick → VersionPr → Gate → Publish → Report) → Sort → Handoff. Every agent state but Hold ran under the real agent (Hold is reached only by a held pull request; listed). No agent loop was taken: the real reviewer found no in-scope critical on either pull request, so no re-verification (the scripted `main` and `three-passes-branch` paths take that loop).

What the files and the fake show (run #2, `logs/11-check-claude-real-core.txt`; run #1 in `real-core.prev.txt`):
- Collect read the root ticket's comments and returned found `[acme/core#1]`, one lane.
- Prepare cloned the repository; `repo-notes.md` lists deferred bug acme/core#7 and the release mechanics from `PUBLISHING.md`.
- Work claimed acme/core#1 (comment), wrote a revocation test first, fixed `TokenCache.get`, pushed `claude/followup`, opened PR #11, checked CI.
- Review found one low out-of-scope finding (the revoked set never pruned); Judge decided merge, no fix; Land posted the gate record, merged with `--match-head-commit`, closed the issue and filed acme/core#12.
- VersionPr bumped `@acme/core` to 1.3.1 on `release/version-packages` as `PUBLISHING.md` says and opened "version packages" (#13); its review found three out-of-scope release-path notes; Publish filed them (#14–#16, the gap fixed after run #1), merged, saw the publish run succeed and confirmed 1.3.1 with `npm view`.
- Handoff posted the Progress comment on acme/meta#2 and wrote `report.md` ("Nothing is waiting on you", the table, the issues filed, nothing set aside); no note (correctly: nothing left).

Where it differed from the stand-ins: the stand-in reviewer of acme/core#1 reports a medium in-scope finding fixed before merge; the real reviewer reported only an out-of-scope low, so nothing was "fixed before merging". The real agents also filed issues the stand-ins do not.

What run #1 showed, fixed before run #2:
- The fake repository had no `publish.yml` although its `PUBLISHING.md` names one: the reviewer flagged it (the fake's mechanics leaking into a finding). Added.
- The version pull request's out-of-scope findings were filed by nobody (Publish did not file; Land/Hold only run for issues): a gap in the chart. Publish now files them (`release.filed`).
- The lane opened a stray PR with head `main`; the fake accepted it where GitHub refuses ("No commits between"). The fake now refuses it.

Still open, seen in run #2:
- One agent ran `gh issue create`/`close` without `-R` from its run folder, which sits inside this repository's checkout; the fake took the repository from `git remote` and recorded issue `statewalker/statewalker-fsm#1` (in the fake only). With a real `gh` this would reach the real repository. The prompts say `-R <repo>` for every `gh` call they name, but the agent's folder being inside a git checkout is the engine's (see LOG FRICTION).
- The claim comment names the agent's own session id (from its environment), not the lane: harmless, but runtime leaking into a tracker comment.
- Run #1 and #2 differ in what they file (#12 in both; #14–#16 only in #2).


## Counts

- validate runs: 4 standalone (`logs/01`, `02`, `03`, `09`); every check.sh run validates too
- check.sh runs: 7: four over every scripted path (`logs/04`, `05`, `06`, `10`), one scripted dry run of the real path (`07`), two real-agent runs (`08`, `11`)

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| tracker + git host (issues, claims, comments, labels, PRs, CI checks, squash merges with `--match-head-commit`, workflow runs) | `fixtures/bin/gh` → `fixtures/host/gh.cjs`, state in `host/state.json`, every call in `host/log.jsonl`; `setup.sh` writes the state from `processes/Followup/scripted/tracker.json` (+ deferred bugs and publish modes from `processes/Lane/scripted/lane.json`) |
| repositories | `fixtures/host/repos/<owner>/<repo>.git` (bare), built by `setup.sh` from `fixtures/src/acme-core` (only acme/core is a real repository: the real path's only lane) |
| CI | always green in the fake (`gh pr checks`) — a red CI is untested by the real agent |
| publish job | the fake records a `publish` run when a PR titled "version packages" merges; succeeds (and adds the version to npm.json) for acme/core |
| npm registry | `fixtures/bin/npm` (`npm view` from `host/npm.json`, E404 for unknown packages; other npm commands go to the real npm) |
| process docs (README, merging, prevention, handoffs, issue-tracker, projects) | `fixtures/docs/`, written from what the source says of them (a start parameter `docs`) |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | not given; the Work/Land/VersionPr/Hold and Review prompts carry what the source says of the lane and the reviewer |

## Ambiguities and decisions

- **The gate inside the lane.** The source runs the gate in the session because lanes cannot launch a reviewer; that is a runtime split (agents.md). The chart keeps the roles (reviewer reviews, coordinator judges) inside each `Lane`, so lanes run in parallel and each gate runs on its own handback.
- **Waiting on human is an end, not a wait.** The human acts after the run (a later session picks it up): `waitingOnHuman` is the root's end (waits.md, "reply starts the work anew").
- **Ask for another branch** (people.md / children.md "worker hands back, coordinator asks"): the held lane ends, the parent asks after the join (`AskBranch`), then starts a new round with only the rest, on the new branch. Decline → those issues are `leftOver` and wait on the human (people.md: the work can do without it).
- **"at most three passes"**: three gate passes on one pull request; a fourth `reverify` becomes `waitingOnHuman` (Judge's trigger).
- **"merge after a fix"**: the decision `merge` with fixes listed in `verdict.md`; Land applies them before merging (no re-review). A critical needs `reverify`.
- **Release only after every issue merged**: a held or stopped lane does not release; its release waits for the round that finishes the lane.
- **Who files out-of-scope findings**: the reviewer marks `scope: out`, the Judge carries them in `verdict.md` (`## Out of scope`, across passes), the lane files them in Land or Hold, the coordinator in Publish for the version PR (assumed: the source names "a lane or a reviewer" as finder, nobody as filer).
- **Who comments Waiting on human on a held issue**: the lane (assumed).
- **A lane whose check failed three times** (Prepare/Review/Judge) ends with `stopped` and its issues wait on the human; no branch question (nothing open blocks the branch).
- **Batches of seven, background until-loops, scratchpad briefs, ports, `add_repo`**: out of scope (runtime), MAPPING.md.
- **The handoff note's commit in the session's root PR**: Handoff writes `handoff/note.md`; committing it is the caller's (the session's own PR is outside the run).
- **Effectful states' checks fail at once** (Work, Land, VersionPr, Publish, Hold, Handoff: they push, post or merge), the read-only ones (Collect, Prepare, Review, Judge) send back, bounded at 3.

## Listed untested

- Wrong-once of Prepare (only its bound path); every check of Work, Land, VersionPr, Publish, Hold and Handoff (they fail at once; `lane-failed` and `collect-failed` cover the two places `failed` leads).
- The Judge deciding `waitingOnHuman` by itself (only the three-pass bound reaches it); `fixVersion` (a critical on the version PR); a Gate bound on the version PR.
- A Wayfinder root ticket (comment instead of label): only in the Handoff prompt; acme/meta#9 is one, but the stand-in posts nothing.
- `agent.timeout` (each agent state's) → `failed`: no path.
