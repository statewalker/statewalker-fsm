# Evaluation: F2i1 / s3-triage-skill

The evaluator reran everything on copies, using a frozen copy of the skill scripts (`$E` = `/tmp/claude-0/s/243640987280/scratchpad/eval/F2i1/eval/s3-triage-skill`, with `FSM_CLI` set and `CHECK_JOBS=1`). The copies were `a` and `b` (full check), `s` (`--static --paths`) and `c` (real agent).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` printed `valid: Triage` with no warnings. `cli build` succeeded (`Triage 381d361f…`). `check.sh --static --paths` on `s` exited 0 with `static: ok`, 1 REACH + 18 DATA warnings, all explained in RESULT.md. |
| C2 | 2 | See "Paths" below. Expected ends run by scripted paths: ready-for-human, wontfix (`implemented` and `rejected`), needs-info. **ready-for-agent with a brief** is reached only by `real-bug`. Scripted, that path ends `readyForAgent` but FAILs its file checks on `fixtures/project/tracker/42.md`, because the stand-in does not edit the tracker. With `claude` it PASSes (C9). Also, with the current scripts the default `check.sh <copy>` stops before any path runs: `LAYERS FAILED` (`RULE SET FAILS Triage/Inspect: notFound … "The tracker has no item " + vars.item`). The paths ran only with `CHECK_LAYERS=0`. |
| C3 | 3 | MAPPING.md quotes every section of the source: buckets, the five steps, quick override, the brief offer, conflicts, unusual moves, the needs-info template, resuming, the missing mapping and the disclaimer. PRs are covered by `prsInScope` and `kind`. The skills `grilling` and `domain-modeling` are reachable through the `Skill` tool on `Question` (process.fsm.json:469). `Clarify` and `Finish` are marked (engine). `cancelled` is the end with no name in the source. The front matter is out of scope, with its reason. `check.sh --mapping`: `MAPPING.md: ok`. Nothing invented. |
| C4 | 2 | People are `asks`. Decisions (`Setup`, `Roles`, `Weigh`, `Gate`, `Judge`, `Finish`) are tables. Agents have prompts, stand-ins and `Write`. The tracker is an agent effect (`Post`), recorded in RESULT.md. No waits or per-item work is needed. **Hierarchy is flat**: the root has 24 direct children and only one composite, `Show` (listing.md, items). CONTRACTS.md had five real phases (`Understand`, `Look`, `Assess`, `Grill`, `Apply`, the last with 9 states and its own cells comment.md, out-of-scope.md, flag, kbPath), and all were inlined (RESULT: "Five groups were inlined in the root, since their states share too few cells for a composite (D5)"). So no phase description or outcome reaches its agents: the "Where this state sits" section has only the root (quoted below). Tier and effort are listed below. They fit, with one minor point: `Question` does domain modelling (GLOSSARY.md and ADRs) on inherited normal/medium. |
| C5 | 3 | Descriptions are imperatives ("Check…", "Interpret…", "Query the issue tracker…"). Each event names one fact ("The check found several state roles."). Outcomes are checkable ("listing.md shows counts and a one-line summary per item, oldest first…"). `Show`'s outcome comes from `Survey` and `Pick`. Small smell: `Draft` declares `comment.md` optional (job: "`comment.md` (optional)") though `drafted` requires it. |
| C6 | 2 | Tables only: no trigger code, and the only import is `../lib/standins.ts`, identical to the skill's `scripts/standins.ts`. Every agent loop is bounded (`rounds.max` 3, or 2 on Post; process.fsm.json:160–700). Fault: `Inspect`'s `notFound` reason reads `vars.item` unguarded, and `Pick` declares `item` as `required: false` (process.fsm.json:237). The current cases layer reports SET FAILS on this every time (two reruns: 10238 cases, the same finding), which blocks the default check. The session's own run (logs/23) said `cases: ok` with 24529 cases, so the layer has changed since. A further smell: 18 READ BEFORE WRITE warnings, all caused by optional outputs on `Inspect` (lines 253–259). |
| C7 | 3 | All 32 scripted paths were run on `a` and on `b`. The PASS lines are identical, and so are the routes in `logs/check/<path>.txt`, the instance counts and the hashes of the run homes' data and world files. |
| C8 | 2 | LOG.md and metrics.json: 0 direct validate runs, 26–28 `check.sh` runs, 3 restarts, 0 sub-agents, 2084 s wall time, $58.03. Dead end: the first `--paths` ran more than 5 minutes and was stopped ("the path generator still searching after more than 5 min: stopped by me"). The declines and stand-in rows were then rewritten for the generator. |
| C9 | pass | `check.sh c claude real-bug` gave `PASS real-bug (readyForAgent)` in 88 s, with 9 agent jobs run by claude. |

Total: 20 / 24.

## Paths (C2 detail)

- Run by a scripted path, passing on both copies:
  - `listed`: gen-listed-1..5 and real-attention.
  - `needsTriage`: gen-needsTriage-1..5.
  - `needsInfo`: gen-needsInfo, and resumed-insufficient (the `insufficient` route).
  - `readyForHuman`: gen-readyForHuman, and conflict-unusual (conflict loop, `Judge:unusual`, Confirm).
  - `implemented`, `rejected`: gen-implemented, gen-rejected.
  - `cancelled`: 15 gen paths.
  - `unconfigured`: unconfigured.
  - The grilling loop `Answer:answered → Question:asking`, only inside cancelled paths (gen-cancelled-10 and -11).
- Run only by the real agent: `readyForAgent` with its brief (`real-bug`), and `real-reject`'s `.out-of-scope/` entry. Scripted, `real-reject` also FAILs on its file checks.
- Proved only by the static layers, run by no path: `checkFailed` (the routes layer). `failed` is unreached (an engine event). The loops `Answer:grilled → Settle:grillAsked`, `Answer:reask`, `Direct:reask` and `Settle:reask`. The generator could not combine a full triage with `Gate:evaluated`: 19 targets not generated, the same count as the session.
- The needs-info reply loop ("returns to needs-triage once the reporter replies") is modelled as the end `needsInfo` plus a new run. It is declared in MAPPING.md, and acceptable.
- Vacuous checks: the 29 `gen-*` paths pin only a route and an end. There are 6 `AMBIGUOUS` lines (e.g. `gen-needsTriage-1: its checks also pass on gen-needsTriage-2, -3, -4`). No gen path checks any file, so gen-needsInfo does not check that its comment holds `## Triage Notes`, and gen-rejected does not check its closing comment. paths-needed reports that no path checks `clarification`, `questions` or `out-of-scope.md` (only real-reject does, and it fails scripted). The hand paths do pin their distinctions: `conflict-unusual` (`flag`, visits), `real-bug` (comment.md "## Agent Brief", grilling.md, tracker labels).

## Expectations

- Roles as ends or decisions, not as states: met. The state roles are `Finish`'s ends, and `Roles` and `Judge` decide on them.
- Agent work (categorise, verify, brief) and people (the maintainer's forms): met. The reporter is out of the run: `needsInfo` is an end. Met, with the reason given.
- Outside systems: the tracker is a Markdown fake that `Post` changes. `comment.md` starts with the disclaimer (`Draft` rule). The gap is recorded in RESULT.md ("the real agent changes the fake tracker; the stand-ins only report that they did"). Met.
- PR branch: `prsInScope` and `kind` are given to the prompts. No path, scripted or real, runs a PR (RESULT says so). Partly met.
- Ends ready-for-agent, ready-for-human, wontfix and needs-info: all present. ready-for-agent is run only by the real agent.

## Agent states: tier and effort

| state | tier | effort | fit |
| --- | --- | --- | --- |
| Interpret | small | low | good (extracts the request) |
| Show/Survey | normal (root) | low | fair: a listing by clear rules, so small would do |
| Inspect | small | medium | good |
| Research | normal (root) | medium (root) | good |
| Recommend | normal | medium | good (judging) |
| Verify | normal | medium | good (reproducing, running tests) |
| Question | normal | medium | acceptable, though grilling plus GLOSSARY/ADR edits lean toward big/high |
| Draft | normal | medium | good (writing to a template) |
| Post | small | medium | good (mechanical edit of the tracker) |

None has a vendor `agent.model`, and none is missing a tier or effort.

"Where this state sits", from `a/.home/conflict-unusual/runs/*/instances/root/jobs/agent.Draft.1.json`:

```
## Where this state sits

- Process Triage — Move issues and external pull requests of the project's tracker through the triage roles, as the maintainer asks. Expected outcome: The maintainer has the list they asked for, or the item carries the category and state role decided, with the comment that state needs; else the end names why not.
  - variable `repo` = "." — Path of the project's repository checkout.
  - variable `trackerConfig` = "docs/agents/issue-tracker.md" — …
  - variable `prsInScope` = false — …
  - variable `labels` = {"bug":"defect",…} — …
```

Only the root is shown. With an `Apply` composite, Draft would also get the phase's purpose ("apply the outcome with its comment; confirm before acting").

## C9: real agent

`real-bug`: route `Setup → Interpret → Inspect → Roles:evaluating → Research → Recommend → Direct:verifyAsked → Verify:confirmed → Settle:grillAsked → Question:asking → Answer:answered → Question:grilled → Settle:settled → Draft → Gate:evaluated → Judge:clear → Post:applied → Finish:readyForAgent`.

- `verification.md` confirms the bug at `src/export.js:4`.
- `grilling.md` holds "## Established so far".
- `GLOSSARY.md` gained **Header** and **Row**.
- `comment.md` starts with the disclaimer and holds a full Agent Brief.
- The fake tracker's `42.md` now has `labels: defect,agent-ready` and the comment.

It ended as expected. The second scripted `answers` decline was never used, because Question returned `grilled` after one round.

## Contracts

- `contract.mjs diff`: `STUBS none`, `contracts: unchanged`.
- 3 restarts, all at level 1, logged in CONTRACTS.md.

## Findings

1. **skill, high.** `--static --paths` cannot produce the main happy path (full triage, then `Settle:settled`, `Gate:evaluated`, `readyForAgent`). 19 targets were not generated, and the session had to hand-write paths and run a real agent to cover ready-for-agent. The generator reports "the simulated data takes evaluated, not ordered (the route's earlier inputs decide it)". It does not carry a variable written early in the run (`override`, set by `Interpret`) through to the later decision `Gate`.
   - FRICTION: "`--paths` hides three limits … (3) It ignores that two decisions depend on one variable, and searches impossible routes until its budget runs out. Result: more than 5 min without output…"
   - Fix: in `scripts/static.mjs` / `witness.mjs`, solve the path's inputs per route, including variables set earlier on it, before choosing stand-in rows.
   - Fix: document the three limits in `reference/testing.md` and in F2's SKILL.md: declines written as `status == "declined"`, 10 inputs tried per step, correlated decisions.
2. **skill, medium.** The F2 and chart.md grouping rule flattened the chart. `reference/chart.md:9` (D5: "Do not group by topic or phase alone…") and F2 SKILL.md:38 ("a composite only where they share cells … otherwise put them in the parent") led the session to inline all five phase contracts. That left 24 states at the root, and the agents got no phase context. `Apply` has 9 states and 4 local cells, enough for a composite.
   - Fix: in F2 SKILL.md step 3 and chart.md, keep a contract part with one purpose and at least two local cells as a composite, with a description, an outcome and `outputs`. Inline only a part whose cells are almost all read from outside.
3. **skill, medium.** Generated paths are vacuous, and stand-ins cannot check outside effects. The 29 `gen-*` paths pin only route and end: 6 AMBIGUOUS lines, no files checks. The session left them because "`--paths` rewrites those files". The `real-*` paths' tracker checks always fail scripted. Together these make `check.sh <work>` exit 1 on a correct chart.
   - FRICTION: "the generated paths make the full check exit 1 with AMBIGUOUS lines, since they carry no `visits`. Left as they are."
   - FRICTION: "a scripted run of a `real-*` path overwrites the real run's home and log."
   - Fix: in `scripts/static.mjs --paths`, write `visits` (and the files the end's rules check) into each gen path. Have `check.sh` skip `real-*` paths in scripted runs, or allow an `agentOnly` list of file checks.
4. **engine/skill, medium.** Layer drift. The current `cases.mjs` reports `RULE SET FAILS Triage/Inspect: notFound … vars.item`, which blocks every path (`LAYERS FAILED`). The session's run of the same chart said `cases: ok`. The cause is real (`Pick`'s `item` output is `required: false`, and `notFound`'s reason reads `vars.item` unguarded), but the session never saw it.
   - Fix (session side): make `Pick`'s `item` required, or write `has(vars.item) ? … : …`.
   - Fix (skill side): in check.sh's LAYERS FAILED message, say how to run the paths anyway (`CHECK_LAYERS=0`), and note the version of the layers in `logs/check`.
5. **skill, low.** Optional outputs spread warnings. `Inspect` declares `item.md`, `kind`, `category`, `stateRoles` and `replied` optional so that `notFound` can write none. That gives 18 READ BEFORE WRITE warnings.
   - Fix: in `reference/tables.md`, explain how to model outputs that depend on the event, so the dataflow sees a write that is conditional on an event as guarded.
6. **scenario, low.** expectations.md asks for the PR branch "as a parameter or a branch", but gives no fixture or path for a PR. A session can meet it without ever running a PR.
   - Fix: add "a path triaging a PR (kind pr)" to the expectations, or say that a parameter alone suffices.
