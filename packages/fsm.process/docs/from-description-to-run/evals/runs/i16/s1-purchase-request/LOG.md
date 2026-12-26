# LOG: eval i16 s1-purchase-request

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i16/s1-purchase-request` (`<work>`). Skill: `.claude/skills/fsm-process-from-description` (`<skill>`). `FSM="node packages/fsm.process/scripts/cli.mjs"`.

- 00:26:19 Started; `pnpm install` at the repo root. Result: done in 14s, two WARN lines about missing bins of fsm-process-vscode (lsp/dap dist not built), harmless here.
- 00:26:30 Read `<skill>/SKILL.md`. Result: branches point to chart/code/testing always; source has only people's steps and a decision.
- 00:26:40 Read the source `evals/scenarios/s1-purchase-request/source.md`. Result: 5 steps, people only (requester, manager, finance, an unnamed orderer), one data decision (> 1000 EUR), one loop (send back), two ends (ordered, rejected).
- 00:27:10 Read `reference/chart.md`, `code.md`, `testing.md`, `people.md`, `shapes.md` (shapes: to rule out modes/at-any-time; none apply). Skipped agents/children/outside/waits: no such stage. Result: plan a flat chart.
- 00:27:30 Read `example/` (MAPPING.md, Talk process, triggers, handlers, two paths) and `scripts/check.sh`. Result: Talk/Selection is the closest shape.
- FRICTION: Working directory: `cd` into the skill folder in a compound command moved the session's working directory; used absolute paths afterwards. (Not the skill's fault; noted for timing.)
- 00:27:35 Created `<work>` with `processes/PurchaseRequest/{triggers,handlers/main}`, `paths/`, `logs/`, `.gitignore` (`.home/`). `mkdir -p …`. Result: ok.
- 00:27:50 Wrote `MAPPING.md` (stages, moved sentences, required contents, otherwise/ends/loops, conflicting sentences, Cast, Goals). Result: 7 stage rows, 3 loops, 2 ends.
- FRICTION: people.md "Declines" says a decline goes "to the source's non-success end … with status withdrawn, even when that end names an act nobody did", but an end is an event leaving the root, and chart.md/the example give the speaker's decline its own `withdrawn` end. Unclear whether a decline must reuse the end's event name. Did: every decline returns the event `rejected` (the source's only non-success end), `status` `withdrawn` (requester, purchaser) or `declined` (manager, finance), so the run has exactly the source's two ends.
- FRICTION: The skill/people.md do not say what to do with a decline of the step *after* approval (the purchaser's order form): "rejected" names an act nobody did and there is no "handing on" end. Did: the rejected end with `status: "withdrawn"` (the rule read literally); noted in RESULT.md.
- FRICTION: Cast rule "What two roles can send is two events, even to one target" vs the example, where `decline` is sent by both chair and committee (different states). Read it as per state; used `rejected` and `approve` in several states.
- 00:28:22 Wrote `process.json` (parameter `financeLimitEur`, default 1000) and `process.fsm.json` (5 leaves). `$FSM validate <work>/processes` → `logs/01-validate-chart.txt`. Result: only P1 ×5 (no triggers yet), as step 2 expects.
- 00:28:44 Wrote `triggers/purchase-request.ts`, `handlers/main/purchase-request.ts`. `$FSM validate <work>/processes` → `logs/02-validate-code.txt`. Result: `valid: PurchaseRequest`, no warnings.
- 00:29:00 Finance's message reads `financeLimitEur` (declared as its input). Wrote 11 paths: small-ordered, large-ordered, at-limit-blank-order, sendback-twice, blank-request, manager-rejects, finance-rejects, requester-declines, manager-declines, finance-declines, purchaser-declines.
- 00:29:12 `$FSM validate` → `logs/03-validate.txt`: valid. `<skill>/scripts/check.sh <work>` → `logs/04-check.txt` (+ `logs/check/`). Result: 11/11 PASS, no AMBIGUOUS, no MAPPING.md lacks.
- 00:29:45 Checked `logs/check/sendback-twice.txt`: forms show the request to the manager/finance and the question to the requester on both re-opens. Result: as intended.
- FRICTION: testing.md asks "every loop … each round twice on some path" and "asked-until-given: the same unusable answer twice, then a usable one" and "a loop a person drives: one path repeating a whole round exactly"; for one source these three overlap and it is not said whether one path may serve all. Did: one path per loop (`sendback-twice` for the manager loop, rounds 2 and 3 identical; `blank-request`, `at-limit-blank-order` for the re-asks).
- FRICTION: step 5b (real agent) and SKILL.md step 6 name `summary-claude…txt`; with no agent state there is none. The skill does say what to write ("none: no agent states"), so followed it; no real-agent run.
- 00:30:00 Added the `financeLimitEur` row to MAPPING.md; wrote RESULT.md.
- 00:30:03 `$FSM validate` → `logs/05-validate.txt`: valid. `check.sh <work>` → `logs/06-check.txt`. Result: 11/11 PASS (final; `logs/check/summary.txt`).
- 00:30:40 Fixed the validate count in RESULT.md (4). Commit and push next.

## Totals

- validate attempts: 4 (01, 02, 03, 05; plus the one inside each check.sh)
- check.sh attempts: 2 (both 11/11 PASS); real-agent runs: 0 (no agent states)
- wall time: 00:26:19 → 00:31 (about 5 minutes)
