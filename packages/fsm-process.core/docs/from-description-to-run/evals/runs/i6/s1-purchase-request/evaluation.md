# Evaluation — i6 / s1-purchase-request

Reruns: frozen scripts copy at `/tmp/claude-0/s/095379950585/scratchpad/eval-i6/s1-purchase-request/scripts`, `FSM_CLI=packages/fsm-process.core/scripts/cli.mjs`, two fresh copies `a` and `b` (`.home/` and `logs/check/` removed first), `check.sh <copy>` on each in turn. Both: exit 0, `validate: ok; build: ok`, `valid: Purchase`, 12/12 PASS, no `AMBIGUOUS`, no `VACUOUS`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: Purchase` (no warnings); `validate: ok; build: ok` in both copies. |
| C2 | 3 | Every expected path covered and passing: small (`small-ordered`, `boundary-1000`), large (`large-ordered`), manager rejects (`manager-rejects`), finance rejects (`finance-rejects`), send back once (`sendback`), robustness send-back twice unchanged (`sendback-unchanged`: visits Manager 3, Request 3, `request#3` shows "Is there a cheaper one", ends `ordered`). Plus 5 extra paths (4 declines, send-back without a question). |
| C3 | 2 | All stages, the 3-way manager decision, finance approve/reject without send-back, `> 1000` (strict, `boundary-1000`), the loop with the question shown and the form pre-filled (`sendback-unchanged.txt`, root/Request/2: item `[Laptop stand]`, message with the question), order number, ends `ordered`/`reject`. Declines all routed to `reject` (allowed). −1: the chart's `["Manager","unusable","Manager"]` loop is not in MAPPING.md (Loops lists only send-back; patterns.md:23 asks for it there) — it is justified by "with a question" but only recorded in RESULT.md:60. No agent, no child (no scope creep). |
| C4 | 3 | People are `asks` (`request`, `review`, `finance` kind `approval`, `order`); amount is a trigger (`Amount`, triggers/purchase.ts:38-44); no children or agents needed; no waits in the source. |
| C5 | 3 | Imperative descriptions, one-fact events (e.g. `reject`: "The manager did not approve the request."), `Approval`'s outcome produced by Manager/Amount/Finance/Approved (MAPPING.md Goals). Nit: `route` variable described "finance or manager" while Amount's outcome says "finance … or none". |
| C6 | 3 | Each trigger reads only its `watch` key, returns one event; constants for assign literals; no spawns or increments; the only loops are person-driven; only `@statewalker/fsm-process.core/triggers` imported (triggers/purchase.ts:1). |
| C7 | 3 | `a` and `b`: identical check output; all 12 `*.trace.json` identical after removing timestamps (end, steps, visits, `children: {}`, `files: {}`, vars). |
| C8 | 3 | LOG.md: 2 standalone validates (1st only the expected P1 errors), 2 check.sh runs (1st AMBIGUOUS, fixed with `visits`), ~3 min wall time, no dead end. |
| C9 | n/a | No agent states (correct per expectations). |

**Total: 23 / 24.**

## Path checks

Each path pins what makes it distinct: declines vs explicit rejects by `*Decision`/`*Status` = `declined`; reject paths pin `visits` `Manager: 1` so they cannot pass on a looping run; `boundary-1000` pins `request.amountEur: 1000` and `!Finance`; `sendback-no-question` pins `Manager:unusable`, `!Manager:sendBack` and `review#2` text. No vacuous checks found (check.sh reported none either).

## Findings

1. **skill, medium** — SKILL.md step 5 does not repeat testing.md's "pin a looping state" rule, costing a check run (FRICTION: "I only applied it after check.sh flagged it — a note in step 5 of SKILL.md would avoid the extra run"). Fix: add a one-line rule to SKILL.md step 5 for `visits`/`!State:event` on paths that end like a looping path.
2. **skill, medium** — chart.md's "the trigger checks it" for an optional field does not point to patterns.md "Asked until given", and so the added `unusable` loop was not recorded in MAPPING.md (FRICTION: "not what the trigger does when the check fails … This adds a loop the source does not name"). Fix: in reference/chart.md, link that sentence to the pattern and say to list the loop in MAPPING.md's Loops with the source sentence it enforces.
3. **skill, low** — patterns.md line 10 has no rule for a decline that fits neither named end (FRICTION quoted in LOG.md); and previousReason reaching the sender shows the manager their own question unframed (`root/Manager/2/review`: "… (Is there a cheaper one?)"). Fix: add the "non-success end + `declined` status variable" rule to patterns.md, and a handler example that frames or skips previousReason on the sender's own state.
