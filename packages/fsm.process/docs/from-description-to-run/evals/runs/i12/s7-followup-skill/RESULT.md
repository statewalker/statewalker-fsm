# RESULT: the `followup` skill as an FSM process library

Library: `processes/Followup` (root: Collect → Lanes → Aggregate → Handoff) and `processes/Lane`
(one per repository: Prepare → Pick → Fix → Gate{Review, Judge, Refix} → Land | Park → NewBranch
→ … → NeedRelease → AwaitLower → VersionPR → Gate → Publish → Report | LaneFailed).
Mapping: `MAPPING.md`. Paths: `paths/`. Fake: `fixtures/`.

## Scripted run (`check.sh .`, `logs/check/summary.txt`)

```
PASS       collect-bound (checkFailed)
PASS       collect-wrong-once (resolved)
PASS       first-publish (waitingOnHuman)
PASS       fix-ci-bound (waitingOnHuman)
PASS       fix-ci-red-once (resolved)
PASS       happy (resolved)
PASS       hold-decline-branch (waitingOnHuman)
PASS       judge-unjudged-once (resolved)
PASS       land-not-merged (waitingOnHuman)
PASS       lane-failed (waitingOnHuman)
PASS       no-trusted-publisher (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       publish-not-served (waitingOnHuman)
PASS       refix-hold (waitingOnHuman)
PASS       reverify-bound-new-branch (waitingOnHuman)
PASS       reverify (resolved)
PASS       review-malformed-once (resolved)
PASS       version-pr-hold (waitingOnHuman)
```

## Real agent (`check.sh . claude real-redirect`, `logs/check/summary-claude-real-redirect.txt`)

```
PASS       real-redirect (resolved)
  agent    agent.Fix.1.json: claude
  agent    agent.Judge.1.json: claude
  agent    agent.Judge.2.json: claude
  agent    agent.Judge.3.json: claude
  agent    agent.Land.1.json: claude
  agent    agent.Prepare.1.json: claude
  agent    agent.Publish.1.json: claude
  agent    agent.Refix.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Review.2.json: claude
  agent    agent.Review.3.json: claude
  agent    agent.VersionPR.1.json: claude
  agent    agent.Collect.1.json: claude
  agent    agent.Handoff.1.json: claude
  not run by a real agent here: Park
```

Path `paths/real-redirect.json`: root ticket `acme/meta#120` → `acme/core#3` ("Fetch client drops headers on
redirect", risk: credentials must not follow a cross-origin redirect). It went through every agent
state of the main chain except `Park`: Collect, Prepare, Fix, Review ×3, Judge ×3, Refix, Land,
VersionPR, Publish, Handoff. End: `resolved` on all three real runs (`logs/09`, `logs/10`, `logs/13`).

Run #3 (the one kept; `.home/` is not committed):
- **The real agent drove the re-verify loop on its own.** Pass 1 `verdict.md`: "F1: critical — class d,
  the change newly grants authority: on main `followRedirect` sent no headers, and at 0b940b8
  `Proxy-Authorization` follows a cross-origin redirect" and "F2: high — upgraded from medium because
  the credential filter fails open" (array-of-pairs headers bypass the filter) → `reverify` → Refix →
  pass 2 "F1: low … does not fail open" → `merge` → Land (record posted, merged with
  `--expected-head-sha`, issue closed) → version PR `acme/core#102` → pass 3 clean → `merge` → Publish:
  `@acme/core` 1.2.1 confirmed by `npm view` (fake registry `.server/npm.json` holds 1.2.1).
- The judge applied the source's rubric as written: in runs #1 and #3 it upgraded the reviewer's
  "high"/"medium" to critical/high by the class-d and fail-open rules, the case the source spells out.
- Out-of-scope problems were filed as new issues (`acme/core#18`; run #1: `#18`, `#19`), and reached
  `summary.filed` and the report.
- `report.md`: the table (acme/core#3 → acme/core#101 → merged, 1.2.1 published), "Gate findings fixed
  before merge" with F1 (critical) and F2 (high), the filed issue; Progress comment `acme/meta#120/c2`;
  no handoff note (one repository, nothing waiting: `handoffs.md` says no note); `flagged` empty.
- Where it went another way than the stand-in: the stand-in's review of a plain issue has one
  below-the-gate finding and merges at once; the real reviewer found a credential hole and the loop ran.
  The stand-in never files issues; the real judge did. The record of pass 2 repeats pass 1's rows (the
  agent re-recorded them), so `fixedFindings` holds them twice.
- What reading run #2 showed (fixed before run #3): the report said "Gate findings fixed before
  merging: None" although Refix had fixed two critical findings: the Judge trigger kept only the last
  pass's record rows. It now accumulates them over the passes of one pull request; the `reverify` path
  pins `pass 1: | F1 | critical |` in the lane's result.
- Run #1 failed only on my path's `files` check of the fake's host log (my fake spelled `op` as
  `version-pr acme/core`); the agent had called `version-pr` and `publish`. Fixed in the fake.

Not run by a real agent: `Park` (every Waiting-on-human branch: gate hold, CI never green, refused
merge, first publish, missing trusted publisher, lane failure); those branches run with the stand-in only.

## Effort

- `validate`: 4 explicit runs (`logs/01`, `02`, `03`, `11-validate.txt`), plus the one each `check.sh` run starts with.
- `check.sh`: 9 runs (scripted: one path, then all paths five times; real: 3, all ending `resolved`; #1 FAIL on my fake's log spelling, #2 and #3 PASS).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| issue tracker (issues, claims, comments, labels, new issues) | `workspace` → `bin/tracker` | `fixtures/bin/fake.mjs tracker`, data `tracker/issues.json` built by `setup.sh` from `processes/Followup/scripted/world.json`; log `tracker/log.jsonl` |
| git repositories (`add_repo` in the source's cloud runtime) | `workspace` → `origins/<owner>/<name>.git` | bare repositories built by `setup.sh` (`acme/core` with a real redirect bug, the others a one-test package; `acme/missing` has no origin) |
| GitHub: pull requests, CI, `expectedHeadSha` merges, the version pull request, the `publish` job | `workspace` → `bin/host` | `fake.mjs host`: CI runs the repository's `npm test` at the SHA; `version-pr` applies `.changeset/` files; `publish` reads `.server/npm.json` (trusted publisher) |
| npm (`npm view`) | `workspace` → `bin/npm` | `fake.mjs npm` over `.server/npm.json` |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md` | `workspace` → `docs/` | short fakes written from what the source says of them (`fixtures/docs/`) |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked, not given; steps work from them) | `workspace` → `briefs/` | short fakes (`fixtures/briefs/`) |
| the root repository (`handoffs/`, the session's root pull request) | `workspace` → `origins/acme/meta.git` | bare repository |

The switches that make a step fail on the fake (`.server/switches.json`: a merge the host refuses, a
version npm does not serve; `.server/npm.json`: a package never published, no trusted publisher)
are named by no prompt and listed in `processes/Lane/scripted/world.json`.

## Where the source was ambiguous, and what I decided

1. **Lanes all at once vs. "lower layers merge and release first".** Lanes start together (step 3);
   only the release is ordered: a lane waits in `AwaitLower` until every lane of a lower layer wrote
   `shared/released/<slug>.json` (a lane that failed or had nothing to release writes it too, so no
   lane waits forever). Merges are not ordered across lanes.
2. **Who runs the gate.** The source's coordinator runs it "because lanes have no Agent tool": a
   runtime split (patterns.md, "Out of scope"). The gate is a composite inside the lane; the verdict
   reaches `Land` / `Park` through `verdict.md`.
3. **The gate for the version pull request** is the same composite (`kind: "release"`), routed after
   it by `AfterMerge` / `AfterPark`.
4. **"Re-verify … at most three passes"**: three reviews in all; a re-verify decision at pass 3 is
   `hold` → Waiting on human ("a critical finding is still open after three passes").
5. **"Merge after a fix"**: the lane applies the record's (non-critical) fixes in `Land` before
   merging, without another review; only critical fixes go through `Refix` and a new review.
6. **CI never green** (not in the source): three tries, then the pull request is left open with
   Waiting on human (`Fix` → `checkFailed` → `Park`).
7. **A merge the host refused** (not in the source): `Land` → `notMerged` → `Park`.
8. **Another branch name**: asked from a person (`NewBranch`, role `human`) only when issues remain;
   the blocked name again is re-asked; a decline stops the lane, the rest listed as `not started`
   Waiting on human items, and the merged ones are still released.
9. **A lane with nothing merged** skips the release (`NeedRelease`).
10. **"A green job is not proof that npm serves the versions"** — the source says nothing about what
    follows. A release that is neither confirmed nor one of the two named Waiting-on-human cases
    fails the lane's `Publish` (`failed` → `LaneFailed`: a Waiting on human line for the lane).
11. **An agent failing inside a lane** fails the lane only: `LaneFailed` shares a Waiting on human
    line and ends the child on its own event, so the other lanes go on (rule 5).
12. **The handoff note**: written only when the issues cannot hold what is left; the fake
    `handoffs.md` defines that as waiting items in more than one repository. The stand-in follows
    that rule; the real agent reads the doc.
13. **No root ticket** (a plain list of references): the Progress comment goes on the first issue of
    the table (the source requires a root ticket checkpoint but allows a request without one).
14. **Batches of seven, the lane brief in the scratchpad, subagents returning text, the 10-minute
    foreground limit**: out of scope (the source's runtime).

## Ends, declines, loops: where each is tested

| What | Path |
| --- | --- |
| `resolved` | `happy`, `collect-wrong-once`, `reverify`, `fix-ci-red-once`, `review-malformed-once`, `judge-unjudged-once`, `real-redirect` |
| `waitingOnHuman` (gate hold / held after 3 passes / CI / not merged / first publish / trust / lane failed / refix / version PR held / npm not serving) | `hold-decline-branch`, `reverify-bound-new-branch`, `fix-ci-bound`, `land-not-merged`, `first-publish`, `no-trusted-publisher`, `lane-failed`, `refix-hold`, `version-pr-hold`, `publish-not-served` |
| `nothingToDo` | `nothing-to-do` |
| `checkFailed` (root) | `collect-bound` |
| Collect loop (wrong once / bound) | `collect-wrong-once` / `collect-bound` |
| Fix CI loop (once / bound) | `fix-ci-red-once` / `fix-ci-bound` |
| re-verify loop (once / bound) | `reverify` / `reverify-bound-new-branch` |
| Review malformed once | `review-malformed-once` |
| Judge unjudged once | `judge-unjudged-once` |
| NewBranch asked until given (same answer twice, then usable) / declined | `reverify-bound-new-branch` / `hold-decline-branch` |
| Wayfinder root ticket (`flagged: comment`) | `hold-decline-branch` |
| parallel children ending differently | `lane-failed` (core released, missing failed) |
| per-item loop (issues in order, dependencies) | `happy` (app: #20, #21, #22 with #22 building on #21) |

## Not tested, and why

- **Review and Judge bounds** (`checkFailed` after three malformed outputs → `LaneFailed`), **VersionPR**
  wrong once and bound (`ciRed`, `checkFailed` → `Park`): more than three agent checks; wrong-once paths
  were written for the checks later steps depend on (Collect, Fix, Review, Judge, Refix); these are
  listed here.
- **Park's check** (`failed` when no Waiting on human comment names the right issue) and **Handoff's
  check** (`failed` without a report, or nothing flagged while items wait): rules no honest input
  breaks; no path.
- **`timedOut`** of every agent state (60m): routed with `failed`, no path.
- **Root `failed`** (Collect or Handoff agent failing, e.g. an unreadable tracker): no honest input in
  the fake.
- **Prepare's `failed` on a malformed prep.md**: no honest input.
- **AwaitLower actually waiting**: in scripted runs the lower lane had already written its marker when
  the upper lane arrived (history of `happy`: root.1 Report at …423Z, root.2 lowerReleased at …433Z);
  the wait itself is exercised only when timings differ (real agents).
- **Branches the real agent decides** (re-verify, hold, first publish, trust, refused merge, flaky CI)
  run with the stand-in only.

## Roles

- `human` (the `NewBranch` form): the person the source asks for another branch name.
- Waiting-on-human items are out of run: the run ends `waitingOnHuman` with the numbered list.
