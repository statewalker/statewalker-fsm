# RESULT — Follow-up as an FSM process library

Source: `evals/scenarios/s7-followup-skill/source.md` (the agent skill "followup"). Library: `processes/Followup` (root:
collect, prepare, lanes, gather, branch question, hand-off) and `processes/Lane` (one per repository: pick, fix, gate
{review, judge}, land, hold, version pull request, wait for lower layers, release, record).

## Runs

- `logs/check/summary.txt` (scripted, every path): see the final lines below.
- `logs/check/summary-claude-real-main.txt` (the real agent, `real-main`): see "Real agent" below.

`logs/check/summary.txt`:

```
PASS       branch-declined (waitingOnHuman)
PASS       collect-missing (failed)
PASS       first-publish (waitingOnHuman)
PASS       main (allMerged)
PASS       nothing (nothingToDo)
PASS       stopped (waitingOnHuman)
PASS       three-passes (waitingOnHuman)
PASS       trust-missing (waitingOnHuman)
```

`logs/check/summary-claude-real-main.txt`:

```
PASS       real-main (allMerged)
  agent    agent.Fix.1.json: claude
  agent    agent.Fix.2.json: claude
  agent    agent.Judge.1.json: claude
  agent    agent.Judge.2.json: claude
  agent    agent.Judge.3.json: claude
  agent    agent.Land.1.json: claude
  agent    agent.Land.2.json: claude
  agent    agent.Release.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Review.2.json: claude
  agent    agent.Review.3.json: claude
  agent    agent.VersionPr.1.json: claude
  agent    agent.Checkpoint.1.json: claude
  agent    agent.Collect.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Prepare.1.json: claude
  not run by a real agent here: Hold
```

## Counts

- `validate` run by hand: 4 (`logs/01`, `03`, `04`, `14`): P1/A3 only after the chart; one P7 (a stand-in importing `node:crypto`); then `valid:` twice. `check.sh` validates again on each of its runs.
- `check.sh` runs: 8 (scripted: 5, of them 3 on every path; scripted dry run of `real-main`: 1; `claude real-main`: 2), plus 3 `check.sh --mapping`.

## Paths

| path | end | shows |
| --- | --- | --- |
| `main` | `allMerged` | two lanes (layers 1 and 2), the judge's rubric slip sent back once (fail-open low → high), a reproduce round, a re-verify round after a critical class-d finding, the merge-after-fix record, an issue filed, the Progress checkpoint, no label |
| `three-passes` | `waitingOnHuman` | a critical finding open after three passes → `Hold` → lane `blocked` → the branch form asked until usable (the same unusable answer twice) → round 2 on the new branch, CI red once on `Fix`, release |
| `branch-declined` | `waitingOnHuman` | the judge's Waiting on human (a KMS step), the higher layer's release held for the lower layer (`lowerHeld`), the branch form declined, the hand-off note |
| `first-publish` | `waitingOnHuman` | a brand-new package: version pull request left open; a Wayfinder ticket: comment, no label |
| `trust-missing` | `waitingOnHuman` | a list of references (no root ticket, no checkpoint), the collect check sending the order back once (bugs first vs a dependency), a 404 for an existing package |
| `nothing` | `nothingToDo` | closed, claimed and duplicate issues set aside with their reasons |
| `collect-missing` | `failed` | a request naming nothing the tracker has |
| `stopped` | `waitingOnHuman` | CI never green (the `Fix` bound, `checkFailed`), a refused merge (`Land`'s one re-read, then `checkFailed` naming what the system holds): both lanes `notDone`, the run still hands off |

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| GitHub (issues, comments, labels, pull requests, CI, workflow runs) | `fixtures/bin/gh` → `fixtures/.server/gh.mjs`, state in `.server/state.json`, every call in `.server/log.jsonl`; refuses any command without `-R`; CI runs the repository's own `npm test` on the head; a merge of `Version packages` runs the publish job (fails with an E404 when the package is new or the repository has no trusted publisher); switches `mergeRefused`, `ciRed` in `state.json` |
| the repositories | bare origins `fixtures/.server/origins/<owner>/<repo>.git` built by `fixtures/setup.sh` (`.server/build.mjs`) from the stand-ins' JSON (`Followup/scripted/tracker.json`, `Lane/scripted/lanes.json`), fixed dates; `acme/calc` from `.server/src/acme/calc` (real code, a real bug), the others generic |
| npm | `fixtures/bin/npm`: `npm view` → `.server/npm.mjs` (the fake registry in `state.json`), every other npm command the real npm |
| the four process docs, `docs/projects.md`, `handoffs.md` | `fixtures/docs/` (short fakes stating every choice the prompts take from them), start parameter `docsDir` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked, not given) | `fixtures/docs/skill/` (context read by `Fix` and `Review`) |
| the cloud's `add_repo` | `gh repo clone` of the fake origin into the agent's `scratch/` |

## Decisions, ambiguities, narrowings

- **Bugs first vs. dependencies first** ("bugs before features; an issue that another one builds on before that other one"): when a bug builds on a feature, the dependency wins (the more specific rule). Prompt `Collect`, check `orderProblems`, stand-in; path `trust-missing` (`acme/tools#3` before the bug `#2` that builds on it).
- **Roles**: the source's "you" is the role `coordinator` (Collect, Prepare, Lanes, Judge, Release, Draft, Checkpoint); `lane` (Fix, Land, Hold, VersionPr); `reviewer` (Review); `human` (BranchAsk; out of run as the starter). The `Hold` comment on an issue is given to the lane (assumed: the source says only "left open with Waiting on human on its issue"); the release's comments to the coordinator ("You merge it … Comment …").
- **"merge after a fix"**: the lane applies the verdict's fixes in `Land` before merging, without a new review; "re-verify after a critical fix" goes back through `Fix` and the gate. "at most three passes" is read as three reviews of one pull request, `reproduce` rounds counted; at the third, a still-open critical finding (or a reproduction) ends on `passesExhausted` → Waiting on human.
- **Rubric checks the trigger can read**: from the reviewer's flags (`failOpen`, `grantsAuthority`, `productionPath`, `needsHuman`); a judgment against them is sent back (`Judge` `revise`). "class d" is read with the fake `merging.md` (class c, d critical).
- **Lane order**: "lower layers merge and release first" is kept for the release (`AwaitLower`), not for merges, since step 3 starts all lanes at once (narrowing). A lower layer that did not release holds the higher one's release (`lowerHeld` → Waiting on human: the source's own hold; no person is named to decide). The wait is forced on `main` (the run log shows `root.2` entering `AwaitLower` before `root.1` wrote its marker); no path check can assert an order across instances.
- **A blocked lane** (a pull request left open): the lane ends `blocked` with the rest; the coordinator asks the human after the join (`BranchAsk`, children.md "a person's question"); a decline keeps the rest waiting on human (the work can do without it).
- **Lane failures** go to the lane's own `notDone` end (`Stopped` → `Record`), so the other lanes' merges and releases stand and the hand-off reports them; `childFailed` is not routed (a crash fails the run).
- **Hand-off note**: written only when `handoffs.md` (fake) says the issues can't hold what is left; "commit it in the session's root pull request" is narrowed to the run's `handoff.md` plus the comment naming it.
- **Out of scope** (runtime): batches of seven, the scratchpad lane brief, background until-loops, the shared container's ports and processes, findings "as text".
- **Effects checked before acting**: the verdict (record rows, gate lines) is written by `Judge` and posted by `Land`; `Checkpoint` posts what `Draft` wrote. The states acting on GitHub return a record; one re-read on a failed record, then `checkFailed` naming what the system holds.
- **Bounds**: every agent check shares `bounded()` (three tries): its path is `stopped` (the `Fix` bound); `Collect`, `Prepare`, `Review`, `Judge`, `VersionPr`, `Draft` share it, listed here untested at the bound. The effect re-read (`reread()`, two tries): path `stopped` (`Land`); `Hold`, `Release`, `Checkpoint` share it.
- **Untested routes**: `Prepare` `failed`/`checkFailed` (root `failed`/`checkFailed` end, like `Collect`'s); a lane agent's `failed` (to `Stopped`, as on `stopped`); `Draft`/`Checkpoint` `failed`/`checkFailed` → `HandoffMissed`; `BranchAsk` `unusable` for a repository that is not blocked. Wrong-once paths: `Collect` (`trust-missing`), `Judge` (`main`), `Fix` (`three-passes`); the other checks are listed here.

## Real agent (step 5b)

Path `paths/real-main.json`: root ticket `acme/plan#70` naming `acme/calc#1` (feature `mul`, building on #2), `acme/calc#2` (bug: `add('2','3')` returns `'23'`, real code in the fake origin) and `acme/calc#3` (claimed by another session).

- **Run 1** (`logs/10-check-claude-real-main.txt`, full log `logs/10-real-main-run1-full.txt`): ended `waitingOnHuman`, expected `allMerged`. Both issues merged correctly; at the version pull request the real reviewer found that the fake's `release.yml` used Node 22, whose npm 10 cannot do the trusted publishing `PUBLISHING.md` documents (it reproduced this against a mock registry). The judge first chose Waiting on human; the rubric check sent it back because the reviewer had marked its finding `productionPath: false` (a test off the production path must be reproduced), a reproduce round followed, then Waiting on human; `Hold` commented on the version pull request and the run handed off with 1 item. **Why**: the fake was wrong (outside.md: tool versions that support the documented mechanism, a check I had not run), and the `Review` prompt's `productionPath` was ambiguous for a finding that is not about the fix's test. Fixed both (`release.yml`/`ci.yml` Node 24, `repository` field in `package.json`; `productionPath` defined as the change's own test of its fix).
- **Run 2** (`logs/11-check-claude-real-main.txt`, full log `logs/11-real-main-run2-full.txt`): **PASS `allMerged`**. Route: `Collect` (calc#2 before calc#1, `dependsOn` given; calc#3 set aside `claimed`), `Prepare` (release mechanics read from `PUBLISHING.md` and `release.yml`), lane: `Fix` (claim comment, test first, PR #101, CI green), `Review` (one low finding: the error message runs the value's own `toString`), `Judge` (`merge` with the cheap fix riding along, record row and gate line), `Land` (fix pushed, record posted, merged with `--match-head-commit`, issue closed), the same for calc#1 (PR #102, no findings), `VersionPr` (PR #103 `Version packages`, 1.1.0), `Review`/`Judge` (no findings, merge), `Release` (merged, publish job green, `npm view @acme/calc@1.1.0`), `Draft` (Progress table, `Blocked on you: 0`, no note), `Checkpoint` (Progress comment, no label).
- **Loops**: none taken on run 2 (no check sent anything back; the reviewer found nothing critical). The agent loops are guarded by rules the honest calc inputs do not break; run 1 took the judge's `revise` and `reproduce` loops, for the reason above.
- **The fake's record** (`.home/real-main/world/.server/log.jsonl`): 3 `pr create`, 3 `pr merge` (each with `--match-head-commit`), 5 comments (two claims and the Progress comment on issues, two gate records on pull requests), 11 `pr checks`, 5 `npm view`, no label; `state.json`: calc#1 and #2 closed with `Claimed by claude/followup-s1`, calc#3 untouched, npm `@acme/calc` `1.0.0, 1.1.0`.
- **Where it differed from the stand-ins**: the real agent wrote fuller `risk`/`notes`, found a low finding the stand-in table did not have (the stand-in's `acme/calc` reviews are empty), fixed it in `Land`; it tried `gh pr view` without `-R` and `gh api …/check-runs`, both refused by the fake, then used `-R` and `gh pr checks`. It saw the fake's origin paths (`.server/origins/…` as the clone's remote): the fake's mechanics are visible there; it did not use any switch.
- **Not run by a real agent**: `Hold` on run 2 (run 1 ran it: it commented `Waiting on human:` on PR #103 and left it open). Other states changing the system on other paths (`Release` first publish / trust, `Checkpoint` label and Wayfinder comment) are covered by scripted paths only.
- The fake also had `acme/calc` missing from `docs/projects.md` on run 1 (the real `Collect` assumed layer 1 and said so); fixed before run 2.
