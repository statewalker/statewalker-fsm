# RESULT: `followup` skill → `Followup` + `Lane`

Library: `processes/Followup` (root: Collect, Prepare, Lanes, Gather, PickRepo, Release, ReleaseStuck, Handoff, Post)
and `processes/Lane` (one child per repository: Pick, Implement, Gate{Review, Judge}, Fix, AfterGate, Land, Hold,
AskBranch, VersionPR, Report). Mapping, ends, loops and goals: `MAPPING.md`.

## Scripted runs (`logs/check/summary.txt`)

```
PASS       all-merged (allDone)
PASS       askbranch-declined (waitingOnHuman)
PASS       askbranch-same-twice (waitingOnHuman)
PASS       collect-bound (failed)
PASS       collect-failed (failed)
PASS       collect-retry (allDone)
PASS       critical-bound (waitingOnHuman)
PASS       critical-reverify (allDone)
PASS       failopen-upgrade (allDone)
PASS       handoff-bound (failed)
PASS       handoff-retry (waitingOnHuman)
PASS       judge-bound (waitingOnHuman)
PASS       nothing-to-do (allDone)
PASS       prepare-failed (failed)
PASS       release-mixed (waitingOnHuman)
PASS       release-stuck (waitingOnHuman)
PASS       reproduce (allDone)
PASS       set-aside (allDone)
PASS       web-blocked-newbranch (waitingOnHuman)
```

19 paths, every one PASS, no `AMBIGUOUS` line.

| Path | What it shows |
| --- | --- |
| all-merged | two issues, bug before feature; clean gate → merge; medium finding → fix → merge; filed issue; version PR gated; released; `allDone` |
| critical-reverify | class-d finding → fixCritical → Fix → re-verification pass clean → merge |
| critical-bound | critical still open after three passes → waitingOnHuman → Hold; nothing merged → no version PR |
| failopen-upgrade | judge leaves a fail-open "below the gate" note below high once → sent back (`rejudge`) → high → fix → merge |
| judge-bound | the rubric broken three times → Judge `failed` → Gate `failed` → Hold |
| reproduce | the evidence skips the production path → `reproduce` → reviewer reproduces → merge |
| web-blocked-newbranch | CI red (not a flake) → Hold → AskBranch → new branch → next issue's agent fails → Hold → `waitingOnHuman` |
| askbranch-same-twice | the blocked branch given twice (same answer twice, asked again each time), then a new one → next issue merges |
| askbranch-declined | the branch question declined → lane stops, the rest `notStarted` |
| set-aside | closed, claimed and duplicate issues set aside with their reasons |
| nothing-to-do | every named issue set aside → no lane → checkpoint → `allDone` |
| collect-retry | issue order wrong once (feature before bug) → `retry` → right |
| collect-bound | coverage wrong three times → `failed` |
| collect-failed | the tracker missing (`$FIXTURES/missing`) → Collect agent fails → `failed` |
| prepare-failed | a repository with no origin → Prepare fails → `failed` |
| release-mixed | three lanes in parallel; releases one at a time by layer: released, firstPublish, trustMissing |
| release-stuck | a repository with no release mechanics → Release fails → ReleaseStuck → `waitingOnHuman` |
| handoff-retry | Wayfinder root ticket labelled once → `redraft` → comment instead of label |
| handoff-bound | label action wrong three times → `failed` |

## Real agent (`logs/check/summary-claude.txt`)

```
PASS       real-fix (allDone)
```

Path `paths/real-fix.json`: root ticket `acme/planning#1`, one feature `acme/core#12` ("sum() over an array", risk:
empty arrays), every agent state of both processes with the real Claude CLI, on the fakes. It took three runs:

1. `logs/07-real-fix.txt`: FAIL (`failed` at Collect). The fake `bin/tracker` crashed (CommonJS under the repo's
   `"type": "module"` package.json). The real agent did what its prompt says: it stopped and wrote nothing.
   Fixed the fake (`fixtures/ws/bin/package.json`).
2. `logs/08-real-fix.txt`: PASS (`allDone`). Reading the fakes after it showed the version PR merged with no gate
   record. Fixed: Release posts the version PR's record first (`recordPosted`), MAPPING row 28.
3. `logs/11-real-fix.txt`: PASS (`allDone`), about 5 minutes, 13 agent visits.

The third run's route: `Collect → Prepare → Lanes → [Lane: Implement → Review → Judge:merge → Land → VersionPR →
Review → Judge:fix → Fix:fixedForMerge → releaseReady] → Gather → Release:released → Handoff → Post:allDone`.

What the files and the fakes show:
- Collect: one lane `acme/core` (layer 1), `rootKind: ticket`, nothing set aside. Prepare: cloned and read
  PUBLISHING.md and ci.yml correctly, listed the deferred bug `acme/core#5`.
- Implement: claimed `acme/core#12` (`tracker/log.jsonl`), PR #101 with green CI.
- Gate on PR #101: one `belowGate` finding (element types are not checked). The judge's reason walks the rubric
  (not class d, does not fail open, evidence on the production path): `merge`. Land posted the clean-pass record
  from merging.md on PR #101, merged with the expected head, closed the issue.
- Gate on version PR #102: the real reviewer reported no finding (`review.md` walks the release path, "Findings:
  None"); the real **judge** found on its own that the publish job has no `needs: test`, and added it as F1. Its
  reason: "the gate fails open on the release path (class e) … The rubric upgrades a below-the-gate note that
  fails open to high … cheap, so the fix rides along in this PR". So the real agent drove the `fix` loop, which the
  stand-ins only take for `acme/core#12`'s medium finding. Fix pushed a new head with green CI.
- Release posted `| F1 | high | fixed in 3d135c3… |` and `<!-- gate: F1 high fixed -->` on PR #102, merged it,
  ran the publish job and confirmed `@acme/core@1.5.0` with npm-view (`.server/registry.json` holds 1.4.0 and 1.5.0).
- Handoff: `progress.md` starts with `Progress:` and has the table, the fixed findings (including the version PR's
  F1), the filed issues (none) and the Waiting on human list (none); `report.md` leads with "Nothing is waiting on
  you"; `labelAction: none`; no note. Post commented the Progress on `acme/planning#1`, no label.

Where the real agent went another way than the stand-in: the judge added findings the reviewer had not reported
(the `Judge` trigger checks every reviewed finding is judged, not that the judge adds none; the source's "judge
every finding yourself" leaves it open). On the version PR it found a fail-open release-path
problem and decided `fix` (the stand-ins pass every version PR clean); in run 2 the same agent found only a
`belowGate` note and passed it clean. On run 2 the claim was made as the session id, on run 3 as the branch name
(issue-tracker.md does not say which). The version PR's fixed finding is in `log` under "acme/core version PR"
but Report shares only the issues' entries; the real Handoff found it anyway (from the release record), but the
`Handoff` trigger does not require it: a gap left as is, recorded here.

## Counts

- `validate` runs: 5 standalone (`logs/01`, `02`, `03`, `04`, `09`) (logs/01…, plus one inside every `check.sh`).
- `check.sh` runs: 6: 3 scripted (`logs/05` 17/19, `06` 19/19, `10` 19/19) and 3 real (`logs/07` FAIL on the fake, `08` PASS, `11` PASS).

## Outside resources and their fakes

All under the start parameter `workspace` (fake: `fixtures/ws`, built by `fixtures/setup.sh` → `build.mjs` from
`processes/Followup/scripted/tracker.json`, the stand-ins' own copy):

| Resource | Fake |
| --- | --- |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md` (linked, not given) | short fakes in `fixtures/ws/docs/`, written from what the source says of them (rubric classes b–e, record row and gate line, claims, checkpoints, layers) |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked, not given) | `fixtures/ws/skill/` |
| issue tracker (show, comments, claim, comment, close, label, create, search, list) | `fixtures/ws/bin/tracker` over `ws/tracker/issues.json`; writes logged in `ws/tracker/log.jsonl` |
| GitHub (PRs, CI, merge with expected head SHA, publish job) | `fixtures/ws/bin/forge` over bare origins `ws/origins/*.git`; CI = the repository's `test.sh` at the SHA |
| npm (`npm view`, publishing, trusted publishers) | `fixtures/ws/bin/npm-view`; registry and trust kept server-side in `fixtures/.server/` (outside the agent's workspace) |
| `add_repo` (cloud only) | clone of the fake origin into `ws/checkouts/` (Prepare) |

The stand-ins read `scripted/tracker.json` (Followup) and the judgment tables `scripted/judgments.json` (Followup)
and `scripted/cases.json` (Lane), keyed by ticket and issue refs.

## Where the source was ambiguous, and what I decided

1. **Coordinator vs lanes.** The gate is "run by you because lanes have no Agent tool": a split of the source's
   runtime. Modelled the work: the gate (`Gate{Review, Judge}`) runs inside each `Lane`.
2. **"Lower layers merge and release first" vs "start all lanes at once".** Lanes run in parallel (merges are not
   ordered across repositories); releases run after the join, one repository at a time, lowest layer first
   (`PickRepo`).
3. **Who merges the version PR.** The source says "you merge it": the root's `Release` merges it; the lane only
   opens it and passes it through the gate (`releaseReady`).
4. **Batches of seven, writing the lane brief to the scratchpad, background until-loops**: runtime of the source;
   out of scope (the prompts name the brief and say "wait for the job").
5. **A blocked branch with no issue left.** The source asks for another branch "before starting the rest of that
   lane"; with nothing left, the lane goes on to its version PR (`blockedLast`), which uses its own branch.
6. **A declined branch question.** The lane "stops for that repository": the rest of its issues are
   `notStarted`, there is no version PR, and the open PR stays on the Waiting on human list.
7. **Nothing collected.** Not in the source: every issue set aside goes straight to the checkpoint and ends
   `allDone` (nothing waits on the human).
8. **An agent failing inside a lane** (Implement, Gate, Fix, Land, VersionPR `failed` or `timedOut`): the item
   goes on the Waiting on human list (`Hold`) with the steps; the lane never fails, so the coordinator always gets
   every lane's result. The source says each issue ends merged or waiting on human.
9. **Where the `Waiting on human:` comments are posted.** `Hold` (code) records the steps; `Post` posts every one
   with the checkpoint (check before the effect).
10. **"Merge after a fix".** Read as: non-critical findings → `fix` → Fix → Land without a new review;
    critical → `fixCritical` → Fix → Gate again (at most three passes; the third with a critical still open →
    `waitingOnHuman`). A `reproduce` request counts as a pass too.
11. **"Report the same to the human"**: an output file `report.md` (a skill's "tell the user").
12. **Root end kinds**: the source's per-issue ends (merged and closed / waiting on human) give the root
    `allDone` and `waitingOnHuman`; `failed` when the issues cannot be collected or prepared, or the checkpoint
    cannot be drafted.

## Untested (listed, no path)

- Every agent state's `timedOut` route (routed where its `failed` goes).
- `Lanes` `childFailed`: a Lane routes every failure to `Hold`, so no honest input fails a lane.
- `Review` `failed` (findings not a list), `Fix` `ciRed`/`failed`, `Land` `failed`, `VersionPR` `ciRed`/`failed`,
  `Post` `failed`, `Prepare`'s trigger check (an entry without checkout; the path `prepare-failed` fails the agent
  itself), `Release`'s trigger check on a malformed result (the path `release-stuck` fails the agent itself):
  no honest input in the fakes makes the stand-ins get these wrong.
- The declines of forms: the only form is `AskBranch`, whose decline has its path (`askbranch-declined`).
