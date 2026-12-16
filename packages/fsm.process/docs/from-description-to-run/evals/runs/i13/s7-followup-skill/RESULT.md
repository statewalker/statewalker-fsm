# RESULT: followup skill → Followup / Lane

Source: the `followup` agent skill (`evals/scenarios/s7-followup-skill/source.md`).
Library: `processes/Followup` (root: collect, lanes, branch rounds, handoff) and `processes/Lane`
(one per repository: prepare, per-issue fix → gate → merge, release after lower layers). The
mapping is in `MAPPING.md`.

## check.sh (scripted, every path) — `logs/check/summary.txt`

```
PASS       blocked-branch (waitingOnHuman)
PASS       branch-declined (waitingOnHuman)
PASS       ci-bound (waitingOnHuman)
PASS       ci-red-once (resolved)
PASS       collect-bound (checkFailed)
PASS       collect-once (resolved)
PASS       judge-bound (waitingOnHuman)
PASS       lane-broken (waitingOnHuman)
PASS       mixed-lanes (waitingOnHuman)
PASS       nothing (resolved)
PASS       release-held (waitingOnHuman)
PASS       reproduce (resolved)
PASS       single-clean (resolved)
PASS       two-lanes (waitingOnHuman)
PASS       untrusted (waitingOnHuman)
```

15/15 PASS, no AMBIGUOUS line.

| Path | What it shows |
|---|---|
| single-clean | root ticket → one lane, clean gate, merge, version PR, publish, Progress posted, `resolved` |
| two-lanes | two lanes by layer; set-aside closed / live claim / duplicate; order bug → built-on → number; core#1 class d upgraded to critical → reverify → second pass; web#5 below-gate fail-open (judge slips once: `unclear`) → high → fix → merge; reviewer's out-of-scope finding filed at merge; web waits for core's release; brand-new package → `HoldFirst`; ticket labelled |
| untrusted | 404 for an existing package → `Trust` |
| blocked-branch | critical open after 3 passes → `hold` → lane `blocked`; human names the open PR's branch twice (`unusable`), then a new one → round 2 lane; Wayfinder ticket commented, not labelled; rows of both rounds in the report |
| branch-declined | the branch form declined → the rest stays not started, on the Waiting on human list |
| reproduce | test skipping the production path → reviewer reproduces → merge |
| ci-red-once / ci-bound | CI check on the handback: wrong once; three times → `checkFailed` → Waiting on human |
| collect-once / collect-bound | plan check: an issue placed twice once; three times → `checkFailed` (root end) |
| judge-bound | verdict outside the allowed decisions three times → `Held` → Waiting on human |
| release-held | the version PR's critical finding open after 3 passes → version PR left open |
| lane-broken | a repository that cannot be cloned → `Prepare` failed → lane `broken`, listed |
| mixed-lanes | three parallel lanes ending `finished`, `broken`, `blocked` |
| nothing | every issue set aside → `empty` → handoff, `resolved` |

## Real agent (step 5b) — `logs/check/summary-claude-real-single-clean.txt`

```
PASS       real-single-clean (resolved)
  agent    agent.Fix.1.json: claude            agent    agent.Judge.1.json: claude
  agent    agent.Judge.2.json: claude          agent    agent.Merge.1.json: claude
  agent    agent.Prepare.1.json: claude        agent    agent.Publish.1.json: claude
  agent    agent.Review.1.json: claude         agent    agent.Review.2.json: claude
  agent    agent.VersionPr.1.json: claude      agent    agent.Collect.1.json: claude
  agent    agent.Handoff.1.json: claude
  not run by a real agent here: ApplyFix Block HoldFirst Trust
```

Path `paths/real-single-clean.json`: request `acme/hub#20` (a root ticket linking `acme/core#2`,
"Add slugify helper"). End: `resolved`, as expected. 11 real agent calls, about 5 minutes (run #2).
The agents' files are copied to `logs/real-files/`.

What the real agents did, read against the outcomes:
- `Collect`: one lane `acme/core` (layer 1) with `acme/core#2` (feature); root ticket `acme/hub#20`, not Wayfinder.
- `Prepare`: cloned the fake origin, `prep.md` with `## Deferred bugs` (none) and `## Release` from `PUBLISHING.md`.
- `Fix`: claimed the issue as the fake tracker doc says (label `in-progress` + `Claim: claude/followup`), wrote the test, added `slugify`, opened PR #15, green CI; handback with ticket, PR, head, CI.
- Gate on PR #15: the reviewer found F1 (medium: letters NFKD does not decompose become separators) and F2 (low); the judge kept both below the gate (no fail-open, no class), decision `merge`, record rows and gate line in `verdict.md`. No loop: the real agent took no fix or reverify round (the stand-in paths test those).
- `Merge`: posted the gate record, merged with `--match-head-commit` at the gated head, closed #2.
- `VersionPr`: `node scripts/version.mjs`, PR #16 "version packages", `@acme/core` 1.3.0, not new.
- Gate on PR #16: the reviewer found three release-path (class e) problems already in the repository, all `outOfScope`; the judge gave each the reason "file as a new issue" (low), decision `merge`.
- `Publish`: filed `acme/core#17` and `acme/core#18` after a duplicate check, posted the record, merged, waited for the `publish` job (success) and confirmed `npm view @acme/core@1.3.0`.
- `Handoff`: `Progress:` comment on `acme/hub#20` with the table; no note ("nothing is left for the issues to hold"); no label (nothing waits); `report.md` leads with "Nothing is blocked on you." and lists the issues filed.

Where it went another way than the stand-in: the stand-in's reviewer finds nothing on `acme/core#2`;
the real reviewers found below-the-gate and out-of-scope findings, judged correctly by the rubric.

**Run #1** (`logs/check/real-single-clean.prev.txt`, `logs/09-check-real-claude.txt`) also ended
`resolved`, but showed two problems: (a) the `Publish` agent polled `gh run list --json` grepping
for compact JSON and my fake printed it pretty (real `gh` prints compact JSON when piped): the fake
was fixed and copied into the running world; (b) the judge marked three out-of-scope findings "file
as a new issue" and no step filed them: a gap in my mapping (row 43), fixed in the chart, triggers,
prompts and stand-ins (`Merge` and `Publish` file them; `two-lanes` checks a filed issue). Run #2 was
made with both fixes, from a clean fake, and filed the issues (`log.jsonl`: `issue.create`
`acme/core#17`, `#18`).

## Runs it took

- `validate`: 4 runs by hand (logs/01, 02, 03, 10), plus the validate inside each of the 8 `check.sh` runs: 12 in all.
- `check.sh`: 8 runs (scripted: 5 — logs/04, 05, 06, 07, 11 — plus 1 scripted run of the real path, logs/08; real agent: 2, logs/09 and logs/12).

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| the hub with `docs/process/{README,merging,prevention,handoffs}.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md`, `handoffs/` | `hub` | `fixtures/seed/acme-hub`, committed to `origins/acme-hub.git` and cloned to `hub/` by `setup.sh`. The four process docs, `handoffs.md`, `projects.md` and both briefs are linked by the source but not given: short fakes written from what the source says of them (rubric classes a–e, the gate at high, the record format and gate line, claims, checkpoints, the Wayfinder rule, "when to write a note") |
| repositories (`add_repo` in the cloud) | `origins` (bare repos `<owner>-<repo>.git`) | `fixtures/seed/acme-core` (a small ESM package with tests, `PUBLISHING.md`, `scripts/version.mjs`, `ci.yml`); other repos exist only in the stand-ins' `world.json` |
| GitHub issues, pull requests, CI, the publish job | `gh` on PATH | `fixtures/bin/gh` → `gh.cjs`: issues (view, list, comment, edit, close, create), PRs (create, view, list, diff, checks running `node --test` on the head, comment, merge `--squash --match-head-commit` into the bare origin), runs (list, view `--log`, watch, rerun); every call in `host/log.jsonl` |
| npm registry | `npm view` on PATH | `fixtures/bin/npm` (view/info/show/trust/publish faked; the rest goes to the real npm); versions in `host/registry.json`; the trusted-publisher switch in `.server/trust.json` (named by no prompt) |
| the tracker's contents | — | `processes/Followup/scripted/world.json` (copied to `Lane/scripted/`), the stand-ins' source; `setup.sh` writes `host/tracker.json` from it (claims as a recent `Claim:` comment plus `in-progress`) |

## Where the source was ambiguous, and what I decided

1. **Who runs which step.** The source splits work between the session, lanes (subagents) and
   reviewers because lanes cannot start helpers. The FSM models the work, not the split
   (patterns.md, "Out of scope"): the gate (`Review`, `Judge`) and the release (`Publish`,
   `HoldFirst`, `Trust`) are states of the per-repository `Lane` child, with prompts saying which
   actor they are ("You are the coordinator…", "You are a fresh reviewer…").
2. **"lower layers merge and release first".** Lanes run in parallel; only the release waits
   (`WaitLower` on shared `released/<repo>.json` of every lower layer in the plan). Merging an
   issue in a higher layer does not wait for lower layers' merges: the source starts all lanes at
   once ("all at once"), which only works if merges overlap. A lane that blocks or breaks writes
   its `released/` file too, so no lane waits forever.
3. **"Ask the human for another branch name"** is in step 2 (prepare) but happens when a lane
   stops; modelled as the fan-out pattern "the worker hands back, the coordinator asks": the lane
   ends `blocked` with its remaining issues, the root asks after the join (`AskBranch`), and a new
   round spawns the lane's rest on the new branch. Answering the branch the open PR holds is
   asked again ("never restart the branch over an open pull request"); a decline leaves the rest
   on the Waiting on human list.
4. **"merge after a fix"** read as: fix, then merge without another review; **"re-verify after a
   critical fix (at most three passes)"**: pass = one review; at the third pass a `reverify` or
   `reproduce` becomes `hold`. `reproduce` (production-path evidence) counts as a pass.
5. **Severity of class d.** The source says class d holds "even when no data loss is shown"; the
   hub's fake rubric makes class d always critical, which the `Judge` trigger checks.
6. **A lane blocked with no issue left** (the last issue held) is not asked about: there is
   nothing to start on a new branch, and no release follows (the lane stopped).
7. **CI never green**: the source only says a lane hands back "once CI on that head is green";
   three failed handbacks end the issue as Waiting on human (PR left open), which blocks the lane.
8. **Version PR checks**: a version PR without green CI or with no package, a fix that leaves no
   new head with green CI, and a merge whose record/close/head does not match, fail at once
   (outside effects) instead of looping.
9. **Handoff note**: "only when the issues can't hold what is left" is the agent's judgment,
   guided by the fake `handoffs.md` (several repositories waiting on a human). The trigger checks
   the report's first line, the Progress comment, the label or Wayfinder comment; the note itself
   is not required.
10. **Batches of seven, the lane brief in the scratchpad, the shared container, foreground
    pollers**: out of scope (the source's runtime), see MAPPING rows 16, 18, 44, 45.
11. **Roles**: "the human" is the only person (`AskBranch`, role `human`); everything else waiting
    on a person ends the run `waitingOnHuman` with the list.

## Routes and checks not covered by a path

- Root `failed` (Collect or Handoff agent failing) and `childFailed` (a lane's code error): no
  honest input makes them fail; untested.
- `timedOut` on every agent state (routed like `failed`): untested.
- `Handoff:checkFailed` (report or ticket marks missing): fails at once, shares the root's
  `checkFailed` end with collect-bound; untested by a stand-in, exercised only by the real path's
  checks.
- `ApplyFix:checkFailed`, `VersionPr:checkFailed`, and the `failed` checks of `Merge` (head,
  record, close, filed), `Block`, `HoldFirst`, `Trust`, `Publish` (job failed otherwise, version
  not served), `Review` (another head): fail at once; listed, no path.
- Real agent: `ApplyFix`, `Block`, `HoldFirst`, `Trust` were not run by a real agent (their fakes'
  cases exist only in `world.json`; the real path goes through the main chain only); the branch
  rounds (`AskBranch`) and the reproduce / reverify loops run with stand-ins only.
- Rules the real agent decides with no fake to break them: the claim check ("no live claim") and
  the duplicate check are run by the real `Collect` only on the real path's single issue.
