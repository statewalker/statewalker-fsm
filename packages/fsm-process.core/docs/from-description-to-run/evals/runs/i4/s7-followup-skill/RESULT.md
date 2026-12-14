# RESULT — Follow-up skill as an FSM process library

Library: `processes/Followup` (root: Scope → Collect → Prepare → Lanes → Collate → Handoff) and `processes/Lane` (one per repository: NextIssue → Fix → Gate{Review, Judge, ApplyFix, Passed} → AfterGate → Merge → … → VersionPr → Gate → Release; Hold → Remaining → AskBranch; Report).

## check.sh (scripted stand-ins)

`logs/check/summary.txt` after the last full run (copy: `logs/04-check-summary-scripted.txt`):

```
PASS       all-released (handedOff)
PASS       branch-unusable (waitingOnHuman)
PASS       collect-failed (failed)
PASS       critical-limit-continue (waitingOnHuman)
PASS       critical-limit-stop (waitingOnHuman)
PASS       critical-reverify (handedOff)
PASS       first-publish (waitingOnHuman)
PASS       fix-failed (waitingOnHuman)
PASS       judge-human (waitingOnHuman)
PASS       lane-failed (childFailed)
PASS       minor-fix (handedOff)
PASS       no-trust (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       scope-declined (cancelled)
PASS       scope-unusable (handedOff)
```

15/15 PASS, no AMBIGUOUS line.

| Path | Covers |
| --- | --- |
| all-released | 2 lanes (layer order core → web), bug before the feature that depends on it, one closed issue set aside; end `handedOff` |
| scope-declined | decline of the Scope form → `cancelled` |
| scope-unusable | Scope loop: empty answer, then a refs list |
| nothing-to-do | every issue set aside (closed, live claim, duplicate) → `nothingToDo` |
| collect-failed | root ticket not in the tracker: Collect fails → `failed` (the place Collect/Prepare/Handoff failures lead to) |
| minor-fix | fail-open note upgraded to high → `fixFirst` → ApplyFix `fixed` → merge, no second pass |
| critical-reverify | class-d critical → ApplyFix `reverify` → second Review clean → merge |
| critical-limit-continue | same critical three passes (gate loop repeated with unchanged data) → `hold` → Waiting on human → new branch → rest of lane merged and released |
| critical-limit-stop | as above, the branch form declined → lane stops, rest not started |
| branch-unusable | AskBranch loop: the blocked branch given again, then a new one |
| judge-human | Judge decides Waiting on human (product decision), no issue left |
| first-publish | brand-new package: version PR left open, `Waiting on human: first publish` |
| no-trust | 404 for an existing package: `npm trust github …` steps |
| fix-failed | the lane's Fix fails (cannot reproduce) → Hold; lane stops, no release |
| lane-failed | the Hold comment cannot be posted (locked issue) → Lane fails → root `childFailed` |

## Real agent (step 5b)

REAL_AGENT_PLACEHOLDER

## Attempts

- `validate`: 2 runs (1: P1 only, as step 2 expects; 2: `valid:` no warnings). check.sh also validates on each run.
- `check.sh`: 2 full scripted runs (1: 14/15, a wrong path expectation; 2: 15/15) + REAL_RUNS real-agent run(s).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| GitHub issues, PRs, comments, labels, claims, CI, npm registry, publish job | `tracker` | `fixtures/tracker.json`, written by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json` (the Collect/Prepare stand-ins import the same file) |
| `docs/process/*.md`, `docs/agents/issue-tracker.md`, `docs/projects.md` | `docs` | `fixtures/docs/` stubs (layer table, rubric, checkpoints) |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `briefs` | `fixtures/briefs/` stubs |
| Repositories (add_repo, clone, PUBLISHING.md) | `repos` | `fixtures/repos/<name>` git repositories made by setup.sh |
| Session branch | `branch` | `claude/followup` |

## Where the source was ambiguous, and what I decided

1. **Two roles, one gate.** "You" (the orchestrator) runs the gate, lanes run the fixes. Modelled as one Lane process per repository that contains the gate as a composite (Review = fresh reviewer, Judge = "you", ApplyFix = the lane). The orchestrator's parallelism is the fan-out; who-does-what is in each prompt.
2. **The gate on the version PR.** "Run the gate on it like any other pull request": the same Gate composite, a data router (`AfterGate`) sends a passed issue PR to Merge and the version PR to Release.
3. **Batches of about seven issues.** A limit of one agent's context; each Fix visit here is a fresh agent on one issue, so not modelled.
4. **After a Waiting on human.** "The lane then stops for that repository and hands back … Ask the human for another branch name before starting the rest of that lane." Modelled as Hold → Remaining → AskBranch (a form; the same branch again is unusable; declining stops the lane). When the hold is on the release itself, or no issue is left, the lane reports without asking.
5. **Release after the lane continued on a new branch.** The source does not say; the lane releases once every issue is handled (merged or waiting).
6. **Failures.** The source names none for Collect/Prepare/Handoff; they end the root `failed`. Any failure inside a lane (Fix, Review, Judge, ApplyFix, Merge, VersionPr, Release, or a timeout) leads to Hold (Waiting on human), since "a pull request left open" is the source's only stop. A lane that cannot even post its hold fails; the root routes `childFailed` to its end (the source is silent; other lanes' results are then not handed off).
7. **The Scope form declined** → `cancelled` (the source is silent).
8. **Handoff note.** "Only when the issues can't hold what is left": the Handoff agent decides; the note goes into `report.md` (no repository commit in this environment).
9. **Outside actions** (claims, comments, merges, labels, publishes) are agent work on the tracker fake; nothing is dropped. "Along the way" rules (flakes, out-of-scope issues, shared container, waiting) are in the Fix/Review/Release prompts.
