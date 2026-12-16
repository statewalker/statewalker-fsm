# RESULT — eval i7 s7-followup-skill

Library: `processes/Followup` (root) and `processes/Lane` (child, one per repository). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       all-merged (allMerged)
PASS       branch-declined (waitingOnHuman)
PASS       collect-failed (failed)
PASS       collect-retry (allMerged)
PASS       critical-unresolved (waitingOnHuman)
PASS       first-publish (waitingOnHuman)
PASS       fix-failed (waitingOnHuman)
PASS       new-branch (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       reverify (allMerged)
PASS       trust-missing (waitingOnHuman)
NOTE       all-merged: vars lanes.0.repo holds on every path ending allMerged: it records the end's result, it does not tell this path apart
NOTE       all-merged: vars waitingTotal holds on every path ending allMerged: it records the end's result, it does not tell this path apart
```

11/11 PASS, no AMBIGUOUS. The two NOTE lines are result checks of `all-merged` (the lane order and `waitingTotal = 0`), kept on purpose.

| Path | End | What it shows |
| --- | --- | --- |
| all-merged | allMerged | root ticket → 2 lanes in parallel (core: #5, #6, #2 — bugs first, #6 before #2 which builds on it; cli: #5), 3 set aside (closed, live claim, duplicate); a fail-open low finding upgraded to high and fixed |
| nothing-to-do | nothingToDo | every issue set aside with a reason, no lane |
| collect-retry | allMerged | Collect loop: one issue named as ref and URL sits twice, sent back once |
| collect-failed | failed | tracker missing: Collect agent fails |
| reverify | allMerged | Gate loop: class d → critical → Rework → pass 2 clean → merge |
| critical-unresolved | waitingOnHuman | Gate loop at its bound: critical after 3 passes → Hold → nothing landed, no release |
| new-branch | waitingOnHuman | Judge decides Waiting on human (published API) → Hold → AskBranch asked again for the blocked branch (loop repeated with unchanged data) → new branch → next issue lands and releases |
| branch-declined | waitingOnHuman | AskBranch declined: the rest of the lane waits on the human |
| first-publish | waitingOnHuman | Wayfinder root ticket, brand-new package: version PR left open |
| trust-missing | waitingOnHuman | 404 for an existing package: npm trust steps |
| fix-failed | waitingOnHuman | Fix agent cannot fix (belongs upstream) → `failed` → Hold (no PR open) → continue |

## Real agent (step 5b) — `logs/check/summary-claude.txt`

```
FAIL       real-trust-missing (route root.1/Release:held: not found after VersionPr)
```

Path `paths/real-trust-missing.json` (`acme/api#8`, no root ticket), `check.sh . claude real-trust-missing`, about 9 minutes. **End: `waitingOnHuman`, as expected; route: another way.**

- Lane route: `Prepare → NextIssue → Fix → Gate(Review → Judge:mergeIssue) → Land → NextIssue:release → VersionPr → Gate(Review → Judge:waitOnHuman) → Hold:laneStopped → Report:waitingOnHuman`. The scripted path goes `… Judge:mergeVersion → Release:held`.
- Why: Prepare read `repo.json` and `publish.sh` in the fake and wrote in `repo.md` that the publish job "will fail with 404 … until a human runs `npm trust github …`". The Judge of the version PR (`jobs/agent.Judge.2.json`) then decided: "**waitOnHuman.** No finding is critical … But #900 must not be merged until a human sets up the trusted publisher for `@acme/api`. Only someone with npm owner rights can do that." The fake leaked what the source wants discovered by a failed publish (see FRICTION in LOG.md).
- What the files and the fake showed (all read):
  - Fix: claimed `acme/api#8` (comment `Claimed by …`), PR 108 with green CI; `risk` named the published API.
  - Review/Judge pass 1: five findings, among them "limit is not validated … fails open … return 200" judged **high** ("fails open on a public endpoint … the fix is cheap and rides along") and "Only evidence is a unit test calling listPage directly" (the production-path rubric bullet), decision merge with gate lines.
  - Land: PR 108 merged (`mergeSha` d0bbabb…), its record posted with `<!-- gate: pass=1 head=266dcc3… severity=… -->` lines, issue 8 closed; `findingsFixed` lists the five fixes.
  - VersionPr: PR 900 "version packages" (2.2.0), CI green. Its reviewer found the added `exports` map breaks deep imports under a minor (class b), reproduced through Node's resolver.
  - Hold: PR 900 left open with a `Waiting on human` comment: the `npm trust github @acme/api …` steps, apply the two fixes, merge, check `npm view`. One step ("set trustedPublisher: true in repo.json / publish.sh") is the fake's mechanics leaking into the human's steps.
  - Handoff: `report.md` starts with `## Waiting on human` (1 item), then the issue → PR → release table, the 5 gate findings fixed, "Issues filed: None.", "Set aside: None."; `checkpoint` "none: no root ticket" (no Progress comment, no label: correct with a list).
- Checks that pass: end, `Collect:collected`, `Fix:handedBack`, `Land:landed`, `VersionPr:versionHandedBack`, `Handoff:waitingOnHuman`, issue closed, PR 108 merged, report heading. Checks that fail: `Release:held` (not reached) and PR 900 carries "npm trust github" — it does, but the check stops at the first mismatch.

## Runs it took

- validate: 7 (2 standalone, 5 inside check.sh); the only failing one was the planned chart-only run (P1).
- check.sh: 5 (4 scripted, 1 real agent).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| GitHub issues, PRs, comments, labels, claims | `tracker` | `fixtures/tracker/` built by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json` (issues and PRs as JSON, see the generated `tracker/README.md`) |
| the repositories (add_repo, clone, push, merge) | `tracker` | `tracker/<owner>/<repo>/remote`: a git repository per repo with `ci.sh`, `PUBLISHING.md` |
| CI | — | `sh ci.sh` in a checkout |
| the publish job and npm (`npm view`) | `tracker` | `tracker/publish.sh <repo>` (404 without trusted publisher) and `tracker/npm/*.json` |
| the documents the skill links (README, merging, prevention, handoffs, issue-tracker, projects, LANE-BRIEF, REVIEWER-BRIEF) | `docs` | `fixtures/docs/` (short fakes) |
| a place to clone | `workspace` | `$FIXTURES/workspace` |
| the session branch | `branch` | fallback `claude/followup` in code |

Another skill called: none. Stand-in judgments: tables keyed by issue ref / repository in `processes/Lane/scripted/lane.ts`.

## Where the source was ambiguous, and what I decided

1. **Lanes, the gate run by "you", batches of seven, the shared container, background waiting**: the source's own runtime. The gate is modelled inside the Lane (patterns.md, Out of scope); batches, ports, until-loops are out of scope.
2. **Ends**: the source says each issue ends "merged and closed, or waiting on human". Root ends: `allMerged`, `waitingOnHuman` (any Waiting on human item), `nothingToDo` (all set aside), `failed`. A failed lane agent (Fix, Gate, Land, VersionPr, Release, Prepare) goes to `Hold`, i.e. Waiting on human, rather than failing the run.
3. **"merge after a fix"**: read as one decision `merge` whose listed fixes the lane applies in `Land` before merging (no re-review); only a critical fix is re-verified.
4. **At most three passes**: a `reverify` on pass 3 becomes `waitOnHuman` (the source: "a critical finding is still open after three passes" leaves the PR open).
5. **"Ask the human for another branch name"**: a form (`AskBranch`) only when the held issue left a PR open and issues remain; a name equal to a blocked branch is asked again; a decline makes the rest of the lane Waiting on human. When the held issue was the last one, the lane still releases what landed (the source is silent; the version PR is not on the session branch).
6. **Hold on the version PR or during Prepare** stops the lane (no branch question).
7. **The handoff note**: written only at the agent's judgment ("only when the issues can't hold what is left"); not checked by paths.
8. **childFailed** (a Lane broken by a code error) ends the root `childFailed`: no honest input makes it, untested. No leaf has a `timeout`, so there is no `timedOut` route.
9. **Not given a path**: Judge's own check failing (unknown decision, missing gate line) → `failed` → Hold: the same place as `fix-failed` (testing.md: one path per place `failed` leads to). Collect reaching its bound by overlap (3 tries) — the stand-in fixes it on the reason; `collect-failed` reaches the same end through a missing tracker.
