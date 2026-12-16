# RESULT: Follow-up skill as `Followup` + `Lane`

## Scripted run (`check.sh .`, logs/check/summary.txt)

```
PASS       all-set-aside (resolved)
PASS       branch-same-declined (waitingOnHuman)
PASS       ci-red-once (resolved)
PASS       collect-retry (resolved)
PASS       critical-three-passes (waitingOnHuman)
PASS       failed (failed)
PASS       first-publish (waitingOnHuman)
PASS       lane-stuck (waitingOnHuman)
PASS       no-version-pr (resolved)
PASS       not-trusted (waitingOnHuman)
PASS       resolved-list (resolved)
PASS       reverify-fixed (resolved)
PASS       root-ticket (resolved)
```

| path | what it shows |
| --- | --- |
| `resolved-list` | two lanes (core layer 1, app layer 2) from a list; a fail-open "below the gate" note upgraded to high and fixed before merge; both released |
| `root-ticket` | issues taken from the root ticket's comments; closed, duplicate and claimed issues set aside with reasons |
| `all-set-aside` | every issue set aside: no lane, straight to hand-off |
| `reverify-fixed` | class d critical → reverify → fixed on pass 2 → merge; an out-of-scope issue filed |
| `critical-three-passes` | class c critical still open after three passes → Park (PR left open, Waiting on human) → the human names another branch → the next issue merges → released; ticket labelled |
| `branch-same-declined` | Judge decides Waiting on human (production deploy); the human names the blocked branch twice (the same answer, asked again), then declines; the rest of the lane is listed as not started; note written (two items) and ticket labelled |
| `ci-red-once` | CI red on the first handback (a flake) → back to Fix → green; the flake is filed |
| `lane-stuck` | CI never green: Fix fails after three tries → Stuck → Waiting on human |
| `first-publish` | a brand-new package: version PR left open, Waiting on human: first publish; Wayfinder root ticket gets a comment instead of a label |
| `not-trusted` | 404 for an existing package: npm trust commands; ticket labelled |
| `no-version-pr` | a repository with no package: nothing to release |
| `collect-retry` | Collect puts a cross-repository issue in two lanes once; the trigger sends it back with the reason |
| `failed` | the workspace does not exist: Collect fails, the root ends `failed` |

## Real agent (`check.sh . claude real-resolved`, logs/check/summary-claude.txt)

```
PASS       real-resolved (resolved)
```

Path `paths/real-resolved.json`: `acme/core#1` ("Token refresh drops the scope"), one lane, the real `claude` CLI in every agent state, the fake workspace. It took three runs:

| run | end | where it went another way | fix |
| --- | --- | --- | --- |
| 1 (logs/07) | `waitingOnHuman` (FAIL) | the issue merged and the version PR #900 was opened green; the reviewer of #900 found nothing, but returned `reviewedSha` as a JSON-quoted string, so `Review` failed → `Stuck` | Review prompt: a bare SHA; triggers compare SHAs normalized |
| 2 (logs/10) | `waitingOnHuman` (FAIL) | Fix, Review, Judge (`merge`, with a real high finding) and Merge did the work, but Merge returned `merged.pr: "acme/core#1"` (the ticket) instead of the PR number → `Merge:failed` → `Stuck` | Merge/OpenVersionPr prompts give `pr` as a number; Merge trigger compares `Number(pr)` |
| 3 (logs/13) | `resolved` (PASS) | — | — |

What run 3's agents wrote, read against the outcomes in MAPPING.md:

- `collect.md`: acme/core#1 open, no live claim, not a duplicate ("acme/core#7 is a duplicate *of* it"), claimed as `docs/agents/issue-tracker.md` says; the issue JSON holds the claim and the comment "Claimed by this session.".
- Fix: tests first: the origin's `main` shows `test: refreshed token keeps the original scope` before `fix: token refresh keeps the original scope`, and a changeset `.changeset/refresh-keeps-scope.md`; PR `pulls/1.json`, CI green on its head.
- Review + Judge: the real reviewer found a fail-open: `refresh()` aliased a non-array scope (Set or plain object), so mutating the refreshed scope broadened the original. The judge rated it class d, upgraded to high ("fails open ... the cheap fix rides along"), decision `merge`. This was the stand-in's `resolved-list` case too, found by the real agent on its own.
- Merge: the lane applied the fix (another test commit, then the fix), posted the gate record on PR #1 (a record row per finding and the `<!-- gate: ... -->` line for the fix), merged into `main`, set the PR `merged`, and closed the issue with a comment linking the PR.
- Version PR: `bin/version-pr` opened #900 (1.0.0 → 1.0.1); the reviewer and judge found nothing (`Decision: merge`, no record rows); Publish merged it, ran the publish job on the merge commit and confirmed `@acme/core@1.0.1` with `bin/npm-view` (registry: `["1.0.0","1.0.1"]`).
- Checkpoint: a `Progress:` comment on acme/planning#100 with the issue → PR → release table and the fixed finding; no `Waiting on human:` lines (none waiting); `noteNeeded: false`; no label (nothing waits).
- `report.md`: "Nothing waits on you", then the table.

Where the real agent went another way than the stand-in: it filled the PR column of `progress.md` with `acme/core#1` (the ticket ref) rather than `#1`; it also fixed a low "below the gate" note in the same PR (the source allows cheap fixes to ride along); the version-PR judge read the registry's server-side `trusted.json` (reachable through `bin/publish`) and quoted it: on a not-trusted repository it could have predicted the 404 (LOG.md, FRICTION on the trust switch). The real agent drove no loop (no reverify, no CI retry): the stand-in's paths test those.

## Counts

- validate: 6 runs (logs/01, 02, 03, 08, 11, plus one unsaved quick run at 10:18:40); check.sh also validates on every run.
- check.sh scripted: 5 runs (logs/04, 05, 06, 09, 12); the full set passed from the second run on (13/13).
- check.sh with the real agent: 3 runs (logs/07, 10, 13); PASS on the third.

## Outside resources and their fakes

All under one start parameter `workspace` (the fake: `fixtures/setup.sh` → `fixtures/build-workspace.mjs`, built from `processes/Followup/scripted/tracker.json`, the same JSON the Followup stand-ins import).

| resource | fake |
| --- | --- |
| issue tracker (issues, tickets, claims, comments, labels, pull requests) | `workspace/tracker/<owner>/<repo>/issues/<n>.json`, `.../pulls/<n>.json` |
| process documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`) | short versions in `workspace/docs/` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked by the source, not available) | short stand-in briefs in `workspace/docs/skills/followup/` (my wording, from what the source says the lane and reviewer do) |
| repositories (`add_repo`, clone, register) | bare origins `workspace/repos/<name>.git` (core has a real scope bug and a test) |
| CI | `workspace/bin/ci <checkout>` (runs `test.js` on HEAD) |
| version pull request (changesets) | `workspace/bin/version-pr <checkout>` |
| publish job, trusted publishers | `workspace/bin/publish <repo> <sha>`; the trust list lives in `fixtures/.registry-server/` (outside the workspace) |
| `npm view` | `workspace/bin/npm-view <package>`, `workspace/registry/` |
| the human (another branch) | form `branch` in `Lane/AskBranch` |
| the human (first publish, trusted publisher, production deploy, storage decisions) | out of run: the run ends `waitingOnHuman`; the steps are in the comments, `progress.md`, `handoff.md` and `report.md` |

## Where the source was ambiguous, and what I decided

1. **Who names the issues.** "Start from what the human names" → required start parameter `request` (a root ticket or a list); `rootTicket` is a separate required parameter, because a list has no ticket to checkpoint.
2. **The session vs the lanes.** "The gate ... which you run ... because lanes have no Agent tool": who runs the gate is the source's runtime; the model has the gate (Review, Judge) inside each lane's `Work`. The same for "You merge it" (the version PR): `Publish` is in the lane.
3. **Batches of seven** and **background until-loops**: out of scope (the source's runtime); waiting on CI and the publish job is inside the agent states `Fix` and `Publish`.
4. **Version PR through the gate.** "Run the gate on it like any other pull request": the version PR goes through the same `Review`/`Judge` as issues (one `Work` composite, routed by `Kind` and `MergeKind`), because a key may not repeat at another depth.
5. **A blocked branch with nothing left.** The source asks for another branch "before starting the rest of that lane"; when no issue remains, no form opens. The version PR has its own branch (changesets), so it is not blocked by the session branch.
6. **The form's decline** (AskBranch) goes to the source's not-success end: the rest of the lane is listed as Waiting on human ("Not started: an open pull request blocks ...") and the root ends `waitingOnHuman`.
7. **An agent step that fails in a lane** (CI never green, a malformed verdict): not in the source; it becomes a Waiting on human item via `Stuck`, and the branch is treated as blocked (a PR may be open), so the lane asks for another branch when issues remain.
8. **"merge after a fix"**: read as: the decision is merge, and the lane applies the listed (non-critical) fixes in the same PR before merging (`Merge` prompt). Only critical fixes re-verify.
9. **When a note is needed** ("only when the issues can't hold what is left"): the Checkpoint agent judges it from `docs/process/handoffs.md`; the fake document says "two or more items wait on a human"; the stand-in uses the same rule.
10. **Ending states.** The source names per-issue ends (merged and closed, waiting on human). The root ends `resolved` (nothing waits on the human) or `waitingOnHuman`, plus `failed` when the session cannot collect, prepare or hand off.
11. **Per-issue notes** ("the risk to watch, or first publish needed"): produced by `Collect` as `issues[].notes`; the stand-in only fills "first publish needed".

## Untested routes and declines

- `Prepare:failed`, `Checkpoint:failed`, `WriteNote:failed`, `MarkTicket:failed` lead to the same root end as `Collect:failed` (`failed`): one path (`failed`).
- `Lanes:childFailed`: no honest input makes a lane fail (every agent failure in a lane is routed to `Stuck`); only a code error would.
- Lane agent checks routed to `Stuck` besides Fix's CI (`OpenVersionPr`, `Review`, `Judge`, `FixFindings`, `Merge`, `Publish`, `Park` returning output that misses its outcome): the stand-ins never get them wrong; `lane-stuck` tests the route into `Stuck` once. The real run #1 took `Review:failed → Stuck` on the version PR (see above).
- `Park` on a version PR, and `Stuck` on a version PR (`releaseTried`), are exercised only by the real run #1 (`Stuck` on the version PR).
- No `timedOut` routes: agent states have `agent.timeout` (milliseconds), which sends `failed`.
