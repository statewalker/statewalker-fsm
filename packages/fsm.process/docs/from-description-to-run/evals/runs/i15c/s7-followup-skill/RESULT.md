# RESULT — Follow-up skill as an FSM process library

Source: `scenarios/s7-followup-skill/source.md`. Library: `processes/Followup` (root, the session) and `processes/Lane` (one child per repository, the gate inside it). Mapping: `MAPPING.md`.

## Scripted paths (`logs/check/summary.txt`)

```
PASS       all-merged (handedOff)
PASS       auth-judge-reproduce-404 (handedOff)
PASS       blocked-declined (handedOff)
PASS       blocked-new-branch (handedOff)
PASS       collect-bound (checkFailed)
PASS       collect-reorder (handedOff)
PASS       first-publish-wayfinder (handedOff)
PASS       lane-failed (childFailed)
PASS       nothing-to-do (handedOff)
PASS       prepare-missing (failed)
```

| path | end | what it shows |
| --- | --- | --- |
| `all-merged` | handedOff | 2 lanes (core layer 1 before web layer 2), 3 issues set aside (closed, live claim, duplicate) with reasons, core ordered bug → dependency → dependent, a fail-open medium upgraded to high and fixed before merging, a flake filed, both releases confirmed with npm view, no label |
| `blocked-new-branch` | handedOff | web#9 critical re-verified twice (3 passes) then merged; web#11 critical still open after three passes → Waiting on human, PR left open, lane `blocked`; the human names the held branch twice (re-asked) then another; round 2 lane does web#12 and the release; label `ready-for-human` |
| `blocked-declined` | handedOff | the same block, the human declines: web#12 listed Waiting on human, the handoff note written (more than one item waits) |
| `first-publish-wayfinder` | handedOff | brand-new package: version PR left open, `Waiting on human: first publish`; a Wayfinder ticket: no label |
| `auth-judge-reproduce-404` | handedOff | Judge wrong once (authority granted read as class c) → sent back → class d; direct-call tests → reproduce → a second review; the version PR's high finding → `ReleaseFix` → merged; publish 404 for an existing package → npm trust commands + re-run |
| `collect-reorder` | handedOff | Collect wrong once (feature before bug) → sent back → reordered |
| `collect-bound` | checkFailed | a dependency cycle: Collect's check fails three times |
| `prepare-missing` | failed | a lane's repository has no origin: Prepare writes nothing |
| `lane-failed` | childFailed | CI on the head stays red: Fix cannot hand back, the lane fails, the run fails |
| `nothing-to-do` | handedOff | a list of references, every one set aside: no lanes, no ticket to checkpoint (`checkpoint: none`) |

## Real agent (step 5b)

Path `paths/real-refresh.json` (request `acme/research#9`: one issue, `acme/core#3` "Token refresh drops the scope"), `check.sh . claude real-refresh`:

```
PASS       real-refresh (handedOff)
  agent    agent.Apply.1.json: claude
  agent    agent.Fix.1.json: claude
  agent    agent.Judge.1.json: claude
  agent    agent.Judge.2.json: claude
  agent    agent.Publish.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Review.2.json: claude
  agent    agent.VersionPr.1.json: claude
  agent    agent.Collect.1.json: claude
  agent    agent.Handoff.1.json: claude
  agent    agent.Prepare.1.json: claude
  not run by a real agent here: Refix ReleaseFix
```

**Run 1 (`logs/07-real-refresh-run1.txt`): FAIL, `childFailed`.** The agents went another way than the stand-ins: the reviewer of the version PR found three real findings in the fake's thin `ci.yml` (publish job with no checkout, no install, wrong trusted-publisher file), the judge decided "merge after the fixes", and my chart routed an approved version PR straight to `Publish`, where no one makes fixes. `Publish` (coordinator) rightly refused to merge an unfixed head and returned an invented reason `gateFixesMissing`; its check failed it. That was a gap in the chart (a source action, "the lane makes the fix", left to nobody for the release), not in the agent: fixed with `Route` → `releaseFix` → `ReleaseFix` (lane) → `Publish`, a scripted path through it (`auth-judge-reproduce-404`), and a more faithful fake `ci.yml`/`PUBLISHING.md`.

**Run 2 (`logs/10-check-real.txt`): PASS, `handedOff`.** Route: Collect → Prepare → Lanes (`Lane`: Fix → Review → Judge → Verdict approved → Apply merged → VersionPr → Review → Judge → Verdict approved → Route release → Publish published → Report finished) → Gather noneBlocked → Handoff. No agent loop was taken (no `revise`/`rejudge`/re-verify); `Refix` and `ReleaseFix` ran only scripted.

What the files and the fake show:
- Collect: `found` = core#3 open, unclaimed, not a duplicate; one lane. Prepare: cloned the origin, deferred bug `acme/core#21`, release mechanics from PUBLISHING.md.
- Fix: claimed core#3 (`Claimed by claude/followup (lane acme/core)`; it used the branch name as the session id), test first, PR #32, CI green.
- Review (fresh reviewer, reproduced on the packed package): F1 low class d (scopeless 1.3.0 tokens now throw), F2 "out of scope: refresh() never checks expiresAt", medium. Judge: F2 reclassified **d / high, fails open** and fixed in the same PR ("cheap fail-open fixes ride along"), rather than filed as a new issue as "problems outside an issue's scope" would have it: the rubric's ride-along rule won; a defensible reading, unlike the stand-ins (which file out-of-scope items).
- Apply: fixed F2, posted the record (`| finding | class | severity | … |` + gate line) on #32, merged with `--match-head-commit`, closed core#3.
- VersionPr: #33 "version packages". Review: F1 medium (no `repository` field for provenance), F2 (no changelog) — below the gate; Judge: merge.
- Publish: merged #33, waited for the publish run, `npm view @acme/core version` → 1.4.0 (`npmView` = `versions`).
- Handoff: `Progress:` comment on acme/research#9 with the table; no Waiting on human, no label (`labelled: false`), no note; `report.md` = Progress, Fixed before merging (F2), Filed (none), Set aside (none).
- The fake's log (`fixtures/host/log.jsonl`, 53 calls): pr create, pr merge with `--match-head-commit`, issue close, issue comment, run list, npm view — all checked by the path.
- Nothing of the fake's mechanics leaked into what a person is shown (the run has no form on this path).

## Counts

- validate runs: 5 standalone (`logs/01`, `02` ×2 — the first overwritten —, `03`, `08`), plus the one inside every check.sh run.
- check.sh runs: 6 — scripted all paths ×3 (#1 5/10 PASS, #2 10/10, #5 10/10), the real path dry-run with stand-ins ×1 (#3), the real agent ×2 (#4 FAIL childFailed, #6 PASS).

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| the tracker (issues, comments, labels, claims, root tickets) | `fixtures/.server/state.json`, built by `fixtures/lib/build.cjs` from `processes/Followup/scripted/followup.json`; `fixtures/bin/gh issue …` |
| the repositories (attach with `add_repo`, clone, push) | bare origins `fixtures/origins/<owner>__<repo>.git` (fixed dates), parameter `originsDir`; `add_repo`/register → `git clone` (local equivalent) |
| pull requests, CI, merge with expected head, the release bot's "version packages" PR, the `publish` job | `fixtures/bin/gh pr …` / `gh run …` (`fixtures/lib/gh.cjs`): CI runs `node --test` on the head; a squash merge into main opens/updates the version PR; merging it runs the publish job against the fake registry |
| npm (`npm view`, trusted publishers) | `fixtures/bin/npm` (`lib/npm.cjs`) over the registry in state.json, built from `processes/Lane/scripted/lane.json` (`trusted`, `untrusted` → publish 404, `new` → never published) |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked, absent) | short fakes in `fixtures/docs/`, parameter `docsDir`, written from what the source says; they fix the choices the agents take from them: the gate at high, record row and `<!-- gate: … -->` format, claim/duplicate/kind markers, `Builds on`, checkpoint format, Wayfinder rule, when to write a note, layers |
| every call to the fakes | `fixtures/host/log.jsonl` (checked by the real path) |

## Ambiguities of the source and what I decided

- **Where the gate lives.** "You run [the gate] … because lanes have no Agent tool": who starts helpers is the runtime's split (out of scope). The gate (`Review` reviewer, `Judge` coordinator, `Refix` lane) is a composite inside `Lane`, entered for every handback; `Publish` (coordinator) also sits in `Lane`.
- **"merge after a fix" — who fixes.** The verdict goes "to the lane": the lane makes the fixes (`Apply` for issues; `ReleaseFix` for the version PR, added after the real run showed the gap).
- **The gate's threshold** is not in the source ("below the gate"): the fake `merging.md` puts it at high (high → fix before merging; critical → fix and re-verify; low/medium noted).
- **"at most three passes"** counts every review of one PR (first review included); a re-verify or reproduce asked at three passes → Waiting on human. `reproduce` (the rubric's "ask the reviewer to reproduce") is a fourth decision value counted in the same bound.
- **Who posts `Waiting on human` on the issue**: the lane (`Apply`, assumed; the source says only "left open with `Waiting on human` on its issue").
- **Another branch name**: one name for all lanes blocked in a round (the source gives one session branch for all lanes). A blank name or the held branch is re-asked ("never restart the branch over an open pull request").
- **The human declines another branch**: the blocked lanes' remaining issues are listed Waiting on human ("needs another branch name") and the run hands off; the blocked lane is not released (its release would have been the lane's last step). Path `blocked-declined`.
- **A version PR the gate holds** (critical after three passes on the release): `Apply` comments Waiting on human on the version PR; the lane ends `finished` with that entry (not `blocked`: nothing remains to start). Untested (no stand-in input reaches it).
- **The handoff note** "committed in the session's root pull request": the run has no root repository; the note is the output file `handoffs/followup.md`, the agent deciding whether it is needed (stand-in: more than one item waits).
- **A request that is a list of references** has no root ticket: nothing is checkpointed or labelled (`checkpoint: "none"`).
- **A failed lane** (an agent failing) fails the run (`childFailed` → end) without a handoff, per the engine rule that failures of the run take no domain states. A real session would still checkpoint; listed here.
- **Batches of about seven issues**, the lane brief in the scratchpad, shared-container rules, background until-loops: out of scope (the runtime's limits), MAPPING.md.
- **CI flakes / out-of-scope problems** are checklist items of the lane prompts; filed refs flow into `filed` → report `## Filed`. The flake on `main` skipping a deploy has no state (it is a comment on its issue).
- **Wayfinder ticket**: title starting `Wayfinder` or the `wayfinder` label (fake issue-tracker.md).

## Untested (listed, as testing.md asks)

- Checks failing at once after an outside effect, with no path of their own: `Fix` (wrong issue, no claim), `Refix`/`ReleaseFix` (unchanged head), `VersionPr`, `Apply`, `Publish` (a released status npm does not confirm), `Handoff` (label inconsistent with the list). No honest input makes the stand-ins wrong there; they share the `failed`/`childFailed` ends covered by `prepare-missing` and `lane-failed`.
- `Review`'s check (stale `reviewedSha`, bad fields): fails at once; no honest input.
- `Judge`'s third failure (`failed`); `Judge` deciding `waitingOnHuman` itself; the version PR held by the gate.
- Every agent's `timedOut` (routed like `failed`).
- Declines: `AskBranch` is the only form (path `blocked-declined`).
- With the real agent: `Refix`, `Judge`'s send-back, `reproduce`, the pass bound, the blocked/AskBranch loop, first publish, 404, Wayfinder (scripted only).
