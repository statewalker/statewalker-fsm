# Evaluation: s1-purchase-request, fz6c (Formalize export, style `code`)

Rerun with the frozen snapshot (`frozen-fz6`: its `check.sh` copied to the eval scratch, `FSM_CLI=.../frozen-fz6/packages/fsm.process/scripts/cli.mjs`) on two fresh copies `a` and `b` of the work folder, plus two probe copies.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: PurchaseRequest`, no warning; build ok (`PurchaseRequest 05c9a331…`). check.sh: `validate: ok; build: ok`. |
| C2 | 2 | All 10 paths PASS on `a` and `b`. The five minimum paths are covered (small ordered: `ordered-within-threshold`, at 1000; large: `ordered-above-threshold`; manager rejects; finance rejects; send back then approve: `same-question-twice`). The robustness expectation fails: a probe that answers the second send-back with the pre-filled request unchanged, then approves, prints `NOT ENDED robust-unchanged (… form editRequest (root/EditRequest/editRequest) is open …)`; the session's `same-question-twice` only passes because it adds a third, changed answer (`EditRequest:unchanged`, `EditRequest:edited`). 5 of 6 expected paths: ≥ ¾. |
| C3 | 2 | Every stage, person, decision and the loop is there (MAPPING.md Stages). Invention: EditRequest's outcome "differs from the version sent back" and the `unchanged` self-loop (`["EditRequest","unchanged","EditRequest"]`), which the source does not state ("answers the question by editing the request") and which contradicts the expectations. The `noQuestion` self-loop follows "sends it back … with a question" and declines ending `rejected` follow "anyone rejects it": not inventions. |
| C4 | 3 | People are `asks`; the amount decision is a trigger (`CheckAmount`, parameter `financeThresholdEur`); no child, no agent, no timer (none needed). Hierarchy: one root composite with six leaves, which fits a five-step process; the root has a description, an outcome and declared `outputs` the leaves write (item, reason, amountEur, managerQuestion, orderNumber, status). No agent states, so no tier/effort to judge and no agent prompt in the library; for the context mechanism, Formalize's own WritePaths prompt opens with "## Where this state sits — Part of the process Formalize — Turn a written process into a checked FSM process library … Started by its state Formalize › Make › Build — Start the Paths child … and … the Code child beside it; wait for them." (home `instances/root.8/jobs/agent.WritePaths.1.json`). |
| C5 | 3 | Descriptions are imperatives ("Approve the request, reject it, or send it back …"); outcomes checkable; events one fact each (`unchanged`: "answered without a usable change" stretches to two cases, minor). Root outcome is produced by FillIn…Order. |
| C6 | 2 | Triggers read only their `watch` keys, return one event, import only `@statewalker/fsm.process/triggers`; handlers are idempotent (open one form). Fault: `triggers/fill-in.ts:12` and `triggers/order.ts:12` return `undefined` on a whitespace-only item/reason/order number ("the chart has no event for a blank text"); `minLength: 1` lets `"   "` through, and code style has no engine re-ask, so the run stalls forever: probe `NOT ENDED blank-item (expected rejected; answered form fillIn … matched no rule)`. Minor: handlers rebuild every ask message, duplicating the chart's never-shown `${vars.*}` messages. |
| C7 | 3 | Copies `a` and `b`: all 10 traces byte-identical (`cmp`), same ends, no children. |
| C8 | 1 | `logs/metrics.json`: machine 1269 s (wall 1287 less 17 s expert), 21 agent calls, 3 rework calls, one chart-fault round (Draw 2, Chart 2, Make 2, Paths 2, Code 2), Verify 1 round, $3.14. One call was a dead end: WritePaths round 1, 893 s writing throwaway code and waiting on hung checks (below). Four times the twin's machine time for the same chart. |

Total 19 / 24. C9: n/a (no agent states).

## Expectations

- Requester form (item, reason, amount): yes (`asks.fillIn`). Manager 3 outcomes: yes. Finance approve/reject, no send-back: yes. Order number: yes (requester, per expert).
- amount > 1000 to finance, ≤ 1000 to ordering: yes (`ordered-within-threshold` at exactly 1000 goes to Order, `!FinanceReview`).
- Loop send back → edit (sees question: `forms editRequest#1 "Is there a cheaper model?"`) → manager: yes, but only for a changed edit.
- Ends ordered (two routes), rejected by manager, rejected by finance: yes.
- No agent, no child: yes.
- Robustness (same question twice, unchanged resubmission still reaches the manager): **fails** (probe above).

## Expert answers

- `cast:who-orders` (assume: the requester): honoured (Order `roles: ["requester"]`).
- `states:decline-after:Order` (fact: rejected): honoured (`["Order","rejected",""]`, path `decline-order`).

## Path checks

No `AMBIGUOUS` line. Each path pins what makes it distinct (`!FinanceReview`, `!EditRequest`, `visits`, `forms` on the shown amount). `vars.amountEur` in `decline-order` is weak (every within-threshold path has it) but the route `Order:rejected` distinguishes it. `same-question-twice` is named for the robustness case but checks the opposite of it (an unchanged answer is refused).

## Why Paths took 977 s (2 calls)

- Call 1 (`instances/root.8`, 10:20:45.5 → 10:35:38.2, 892.7 s, 21 tool events). Formalize's Build spawned Paths (root.8) and Code (root.9) together at 10:20:45 (history lines 504, 577). The Paths agent works in a copy of its inputs made at start (`/tmp/fsm-agent-QHicx1`: `out/processes/PurchaseRequest/` held only `process.fsm.json` and `process.json`); Code wrote its triggers and handlers to the shared build 29 s later, never into that copy. WritePaths.md nevertheless says "The code stage runs after you" and "Running them: run only the paths you wrote …" with check.sh. So: it wrote the 10 paths in ~60 s (events 0–3), said "The check can't run yet because the Code stage hasn't written the triggers. I'll prove the paths on a scratch copy with throwaway triggers." (event 4), wrote stub triggers in `/tmp/scratch` and ran check.sh — with no handlers no form opens in code style, so paths waited: the first run was killed by its `timeout 110` (exit 143), the next ran under `timeout 590` with the default 300 s per-path limit (events 6–7); then it rewrote the stubs, added stub handlers ("It needs stub handlers to open the forms"), debugged failures its own stub caused ("My stub was at fault there (its watch list was incomplete)"), reran with `CHECK_LIMIT=40/60`, read `reference/code.md` for re-ask, patched the chart on the scratch copy and ran again (events 9–18). The scratch's logs span 10:21:45 to 10:35:28, i.e. ~820 s in this stub-and-wait loop; its final full run took 11 s. It returned a `chartFault` (unchanged edit gives no event; blank send-back question) with a fix it had "proved" on its own stubs.
- Call 2 (`instances/root.10`, after Chart 2 / Code 2, 84.3 s): rewrote the paths with a generator script, ran nothing.
- The tables twin needs none of this: its chart is the code, so check.sh runs on Paths' own copy at once (43 s).

## Style comparison (code fz6c vs tables fz6, same scenario, same Formalize)

| | code (fz6c) | tables (fz6) |
| --- | --- | --- |
| Correctness | 10/10 paths; robustness fails; whitespace answer stalls forever (no re-ask) | 6/6 paths (declines generated at check); robustness fails the same way (re-ask loop); invalid answers re-asked with a message |
| Faithfulness | same "must differ" invention; requester orders (expert) | same invention; adds a `purchaser` role (its expert chose that) |
| Size | 119 lines TS (71 triggers, 48 handlers) + chart | 0 code lines, 13 `when` rules in the chart |
| Readability / checkability | rules split across chart, 6 trigger files and 5 handler files; messages duplicated (chart `${}` text never shown); stalls hidden in `return undefined` | each state's rules, messages and `set` in one place beside its asks; reviewer reads one file |
| Agent decisions | Events + Chart + Code (2 calls) + Paths had to agree on event names, watch lists, retry notes (`previousReason` constants copied between trigger and handler); Paths had to fabricate code | Events/Chart decide rules once; Paths only writes answers |
| Rework / faults | 1 chart-fault round, 893 s dead end, 21 calls, 1269 s, $3.14 | no chart-fault round, 17 calls, 322 s, $1.85 |

The code style did produce more paths (every decline) and explicit `noQuestion`/`unchanged` events, but these came from the chart-fault round, not from the style. Each agent call in code style carries more decisions (event semantics plus TypeScript plus agreement across files) and the Paths stage cannot verify anything on its own. **Tables is better for this scenario**: same fidelity, fewer faults (no stall), a quarter of the time, 60 % of the cost, and a library one file long that a reviewer can check rule by rule. Code style should stay for leaves that genuinely compute or spawn, not for form routing.

## Findings

1. **skill, high**: style code runs Paths beside Code in a sandbox without code, while WritePaths.md says Code runs after it and to run check.sh → 893 s dead end, agent wrote throwaway code. Fix: `formalize/processes/Paths/prompts/WritePaths.md` ("Style `code`", "Running them"): in style code run no check and write no code (Verify runs the paths after Code); or sequence Code before Paths in `formalize/processes/Formalize/process.fsm.json` (Build) and copy Code's files into Paths' inputs.
2. **skill, high**: ListStates invents "differs from the version sent back" (`logs/model/states.json:40`), and the Paths chart-fault fix entrenched it as a self-loop, so the robustness case fails. Fix: `formalize/processes/States/prompts/ListStates.md` (no conditions on a person's answer the source does not state); `formalize/processes/Paths/prompts/WritePaths.md` rule 3 (the repeat resubmits pre-filled values unchanged and must reach the reviewer's next form; a chartFault keeping the person in the loop on an unchanged answer is the wrong fix).
3. **skill, medium**: in code style a blank answer has no event and the trigger returns `undefined`: run stalls forever. Fix: `formalize/processes/Formalize/prompts/Events.md` (style code: an invalid-answer self-loop for every field-testing form) and `formalize/processes/Code/prompts/WriteCode.md` + CheckCode (never return undefined for an answered form).
4. **skill, low**: handlers duplicate the chart's ask messages. Fix: `WriteCode.md`, pass no message when the chart's suffices (or let the engine render `${}` for a handler-opened form).
5. **engine, low**: the Paths agent used a fixed `/tmp/scratch` (`rm -rf` first); parallel runs can collide. Fix: a per-call scratch inside the sandbox.

No `FRICTION:` lines exist in this export (no LOG.md); the agent's own texts quoted above stand in for them.
