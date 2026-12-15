# Evaluation: i6 / s7-followup-skill

The evaluator reran everything on two copies (`scratchpad/eval-i6/s7-followup-skill/a` and `b`) with a frozen copy of `scripts/` and `FSM_CLI` set to the repository CLI. It ran the scripted paths with `CHECK_LIMIT=120` and the real-agent path with `CHECK_LIMIT=1500`.

| Id | Score | Evidence |
|---|---|---|
| C1 | 3 | `validate.txt`: `valid: Followup, Lane`, no `error`/`warning` lines; the build passed in both copies (`validate: ok; build: ok`). |
| C2 | 3 | 10/10 PASS in both copies, with no AMBIGUOUS or VACUOUS lines. Every end, loop and required test in `expectations.md` has a path (table below). |
| C3 | 2 | The mapping is close to the source, and the gate-in-lane choice is reasoned (MAPPING.md:52, RESULT "Ambiguities" 1). Three minor gaps: (a) a parked lane does not hand back; it waits inside on `AskBranch`, while the source has the lane "stop … and hand back" and the session ask the human (MAPPING.md:20); (b) MAPPING.md:48 claims the clause "If the same flake fails on main and skips a deploy, raise it on its issue", but no prompt carries it (Work.md:8 and FixFindings.md:1 stop at "file the flake"); (c) "so lower layers merge and release first" is not enforced across lanes (RESULT "Ambiguities" 2, where it is at least recorded). Nothing is invented in the chart. The fakes in `fixtures/docs/` are labelled sandbox fakes of start-parameter documents, which is acceptable. |
| C4 | 3 | The people are asks (`Name`, `AskBranch`). Data decisions are triggers (`NextItem`, `MergeKind`, `AfterPark`, and the 3-pass bound at lane.ts:66). The lanes are spawned children with fixed keys (followup.ts handler `Lanes`). Each agent state has a prompt and a stand-in, and `Write` is given where files are written (Handoff → `report.md`). A child's result reaches the parent through `ctx.shared` (`Report` → `lanes/<repo>.json` → `Collate`). |
| C5 | 2 | The descriptions are imperatives and the outcomes are checkable. Two events name two facts each: Judge `waitingOnHuman` ("judged so, or a critical finding still open after three passes") and AskBranch `unusable` ("empty or blocked"). A further gap: `handedBack` promises "green CI", but the Work trigger (lane.ts:48-51) never checks it, and the real run below shows the consequence. |
| C6 | 3 | Every trigger reads only its `watch` keys. The only import is `@statewalker/fsm-process.core/triggers`. Spawn keys are fixed (`lane-<repo>`). `pass + 1` is gated by the `judgedOf === cursor` stamp, so it fires once per round. L1 is bounded by `MAX_PASSES`, L2 by the issue list, and L3 has a person in it. |
| C7 | 3 | Copies a and b gave the same routes, visits, children and vars for all 10 paths (diff empty once the copy prefix is normalised), and identical fixtures outside `.git`. Only git commit timestamps and ids differ, because `setup.sh` commits with the clock. |
| C8 | 2 | LOG.md: 3 standalone validates and 3 check.sh runs, about 20 min. There was one dead end: check #1 hung on rule 1 (`declared outputs did not change`) and had to be stopped. |

**Total: 21 / 24. C9: fail.**

## Expectations, one by one

- **Collect: met.** The issues come from the `Name` form (a root ticket or a list of references), and Collect checks open, claim and duplicate. The `nothing-open` path pins `setAside` with all three reasons (`closed`, `live claim: …`, `duplicate of acme/core#12`). Ordering is the agent's work and returns ordered `lanes`. `all-merged` pins `lanes.0.issues` = core#12, #15, #11: bug first, then the dependency before its dependant.
- **Parallel lanes: met.** All lanes are spawned at once (handler `Lanes`; `children: {"Lane":2}`). Within a lane the issues run strictly in sequence through the `NextItem` loop. Batches are marked out of scope with the context-window reason (MAPPING.md:24).
- **The gate: met.** The fresh reviewer is the `Review` agent, the judging is the `Judge` agent, and the verdict is merge, reverify or waitingOnHuman. Reverify is bounded at 3 passes in the trigger. The gate sits in the child, which differs from the source, but the choice is reasoned (MAPPING.md:52).
- **Waiting on human per issue: mostly met.** A parked item ends `waitingOnHuman` per issue and the run does not fail: `branch-retry` ends the root on `waitingOnHuman` and lists acme/auth#3. The branch is never restarted over an open PR: a new branch is asked for and blocked names are refused (`AskBranch:unusable`). Two gaps: the lane does not hand back (it waits inside on a form), and no path shows another lane going on while one waits (each waiting path has a single lane).
- **Release: met.** There is one release per repository, after its last issue (`NextItem` → `nextRelease`). It goes through Work, Review and Judge, then Publish, whose prompt asks for the `npm view` check. Brand-new package: `first-publish` pins `Publish:firstPublish` and `checkpoint.label: ready-for-human`. 404: `trust-404` pins `Publish:trustMissing` and the `npm trust github` text in `report.md`. Both are normal `waitingOnHuman` ends.
- **Hand off: met.** The Handoff prompt builds the issue → PR → release table, the gate findings fixed, the filed issues and the numbered Waiting on human list. It adds `ready-for-human`, or for a Wayfinder ticket a comment instead (`branch-retry` pins `checkpoint.label: null`).
- **Outside systems: met.** `tracker`, `reposDir`, `registry` and `docsDir` are start parameters with fakes built by `setup.sh` from the stand-ins' JSON.
- **Ends: met.** All merged (`all-merged` → completed), some waiting (`branch-retry`, `first-publish`, `trust-404`, `fix-failed` → waitingOnHuman), and nothing to do (`nothing-open` → completed). Failures are routed: `collect-failed` → failed, `not-prepared`, and `fix-failed` (Work failed → Park). `childFailed` is routed but has no path, as RESULT says.
- **Tests: met.** Two lanes at once: `all-merged` (Lane:2). Two or more issues in sequence: `all-merged` core lane (3 issues). A critical finding fixed and re-verified: `all-merged` `root.2/Judge:reverify`, `FixFindings`, `Judge` visits 4. The three-pass limit: `branch-retry` (`Judge:reverify` ×2 then `Judge:waitingOnHuman`, Review 5). A brand-new package: `first-publish`.

## Path checks

Each path pins what makes it distinct: an inner state with its event (`Publish:firstPublish`, `AskBranch:declined`, `Work:failed`), plus vars or file text that only that path produces. No check is AMBIGUOUS or VACUOUS. Two weak checks:

- `real-web7` checks `files: {"report.md": ""}`, which only tests that the file exists.
- `real-web7` is the one path whose outcome depends on the fake's broken CI; see C9.

## C9: real agent (fail)

The rerun was `CHECK_LIMIT=1500 check.sh a claude real-web7`, and it printed `FAIL real-web7 (expected completed, got waitingOnHuman)`.

- **Route:** `Prepare → Work → Review → Judge -waitingOnHuman-> Park → AfterPark:goOn → NextItem:finished → Report`.
- **Why:** the fake's CI is broken (`ci.sh` runs `node --test test/`, which Node 22 rejects).
  - The Work agent honoured the prompt's "never fix it in this pull request". It filed acme/web#11 and still returned a handback marked `"ci":"red","blockedBy":"acme/web#11"`.
  - The Work trigger accepted it as `handedBack`, because it does not check CI.
  - The Judge raised F1 (fail-open, high), saw red CI, and decided `waitingOnHuman`. Its steps were "Decide on CI: ci.sh is red on main as well…" (job `agent.Judge.1.json`).
- **Files written versus outcomes:** they are consistent with that end, and the agents did good work.
  - acme/web#7 stays `open`, with the claim, the red-CI note and a `Waiting on human:` comment.
  - PR acme/web#10 is open at `db224fb fix(session): refuse revoked tokens on /me and /refresh (acme/web#7)`.
  - Four issues were filed (#11 to #14).
  - `report.md` starts `Blocked on you:` with numbered steps.
- **Difference from the session's run:** the session's agent folded the CI fix into the PR (against the source; LOG FRICTION) and so reached `completed`. The real path's result therefore depends on which way the agent bends a broken fake, and the session knew the fake was broken before the run.
- **Observation:** the Judge's tools are `["read_data","Read"]` in the chart, but its progress shows `> tool Bash` (real-inspect, lines 152 and 153). See the engine finding.

## Findings

1. **skill, high: run the fakes once before a real-agent run.** Change `reference/testing.md`, real-agent section: "Before the real-agent path, run every check a fake offers (its CI script, its publish script) once in a fresh fixtures copy; a fake that fails on its own `main` makes the real path test the fake, not the process: fix it first." Support: LOG `FRICTION: my CI fake (node --test test/) found no tests on Node 22, so the real agent fixed CI inside the issue's PR … the skill's fake guidance doesn't say to run the fake's own CI once before a real run. Did: recorded it in RESULT.md, not changed.` That cost C9 here.
2. **skill, medium: a trigger must check the condition its event names.** Change `reference/code.md`, agent triggers: "When an event's description names a condition of the agent's output (green CI, tests pass), the trigger checks it in the output (ask the agent to return it, e.g. `handback.ci: "green"`) and does not fire, or fires another routed event, otherwise. An agent told to 'write nothing' when it cannot finish often writes a partial result instead." Evidence: the real Work returned `"ci":"red"` and lane.ts:48-51 fired `handedBack`.
3. **skill, medium: code.md:74 contradicts rule 1.** `reference/code.md:74` says "the agent's outputs already change each visit". Rule 1 (SKILL.md:35) fails a revisit whose non-stamp outputs repeat. Replace the clause with: "only the stamp is sure to change; mark every other output of an agent state that can be visited again `required: false`". Support: LOG `FRICTION: rule 1 is in SKILL.md, but an agent state with a per-round stamp still fails if its other required outputs repeat (empty findings twice); the skill's stamp advice (code.md) suggests the stamp is enough.` This was the session's one dead end (C8).
4. **skill, low: role splits forced by the source's runtime.** Add a rule to SKILL.md step 1 (Map the source): "a role split that exists only because of the source's runtime (lanes cannot launch a reviewer, so the session runs the gate) may be moved to where the work happens; mark the row `(engine)` with that reason." Support: LOG `FRICTION: … the skill says runtime-only sentences are out of scope but gives no rule for a role split forced by the runtime.`
5. **skill, low: one sibling waiting while the others go on.** Add to `reference/testing.md`, "Paths to write": "for parallel work where one child may end blocked (waiting, stopped) while its siblings go on, one path mixes those outcomes among siblings." Here every waiting path has a single lane, so "the other lanes go on" is untested.
6. **skill, low: a lower `CHECK_LIMIT` while iterating.** Add to `reference/testing.md`: "while iterating, run `CHECK_LIMIT=60..120`: a path stuck on an unanswered form otherwise costs 300 s." Support: LOG `FRICTION: check.sh's default 300 s per path means a hung path … costs 5 minutes`.
7. **engine, medium: agent tools not enforced.** The `Judge` agent state declares `tools: ["read_data","Read"]`, yet the claude adapter's progress shows `> tool Bash` during that visit. Either the adapter does not restrict tools to the chart's list, or the progress display is misleading. Enforce the list, or document that `tools` is advisory.
8. **scenario, low:** the expectation "the lane hands back and does not restart its branch" combines with the source's "ask the human for another branch name before starting the rest of that lane". It could say whether asking inside the lane (as here) is acceptable.

## Paths

| Path | End | Distinct checks |
|---|---|---|
| all-merged | completed | Lane:2, core order, web reverify ×1, filed web#31, no handoff.md |
| branch-retry | waitingOnHuman | reverify ×2, then the bound; AskBranch unusable, then branchGiven; Wayfinder (no label) |
| branch-declined | waitingOnHuman | AskBranch:declined, status `stopped`, handoff.md |
| first-publish | waitingOnHuman | Publish:firstPublish, `ready-for-human` |
| trust-404 | waitingOnHuman | Publish:trustMissing, `npm trust github` |
| fix-failed | waitingOnHuman | Work:failed → Park, `nothingToRelease` |
| not-prepared | waitingOnHuman | Prepare:failed, `notPrepared`, handoff.md |
| nothing-open | completed | Collect:nothingOpen, three set-aside reasons |
| name-declined | cancelled | Name:cancelled |
| collect-failed | failed | Collect:failed |
| real-web7 (claude) | expected completed, got waitingOnHuman | see C9 |
