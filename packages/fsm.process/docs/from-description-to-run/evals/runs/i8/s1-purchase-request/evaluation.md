# Evaluation: i8 / s1-purchase-request

Evaluator reran everything on copies with a frozen copy of the skill scripts
(`/tmp/claude-0/s/095379950585/scratchpad/eval-i8/s1-purchase-request/{scripts,a,b}`, `FSM_CLI` = the repository CLI).

## Reruns

- `check.sh a` and then `check.sh b`: both `validate: ok; build: ok` and **15/15 PASS**, no `AMBIGUOUS` line, no `NOT ENDED`.
- `cli validate a/processes` → `valid: PurchaseRequest`, no warning.
- `a/logs/check/summary.txt` and `b/logs/check/summary.txt` are identical; every `*.trace.json` (end, steps, visits, children `{}`, files, vars, forms) is byte-identical between `a` and `b` once run ids are masked.
- Probe (copy `c`, not part of the session): an answer breaking the form schema (`item: ""`, `amountEur: -5`) is refused by the engine (`refused: invalid: value.item must have at least 1 characters; value.amountEur must be at least 0`, `c/logs/check/probe.txt:14`); the runner then never sends the next answer and the path ends `NOT ENDED … no end within 300s`.
- C9: not applicable (no agent states, as `expectations.md` requires).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `valid: PurchaseRequest`, no warnings; `build: ok` in both copies. |
| C2 Every path runs | 3 | Every expected path is present and passes: small `small-ordered` (+ boundary `limit-1000-ordered`), large `large-finance-ordered`, manager rejects `manager-rejects`, finance rejects `finance-rejects`, send back once then approve `sendback-raised-amount` (route `Manager:sendBack, Request:submitted, Manager:approve`), robustness `sendback-same-twice` (same question "Which model?" twice, identical resubmission, `visits Manager 3`, ends `ordered`). |
| C3 Fidelity | 3 | `MAPPING.md` rows 1–6 cover every source sentence; chart matches (`process.fsm.json:6-16`, `57-68`). Manager 3 outcomes (`:98` enum), loop to requester with the question shown and the request pre-filled (`handlers/main/purchase-request.ts:12-15`, checked by `forms request#2`/`request#3`), finance after manager only above 1000 (`triggers:61`), finance approve/reject only (`kind: approval`, `:137`), order number (`:170-178`). No agent, no child. Additions (`unusable`/`unclear`/`noOrderNumber` asked-until-given loops, `Approved`/`Rejected` pass-through leaves) are marked "(engine)" in MAPPING and follow patterns.md:24; declines go to the named end `rejected` (patterns.md:10). |
| C4 Right primitives | 3 | People are `asks` with roles; amount is a data trigger (`Amount`, watches `var:request`); no timers/children/agents needed. |
| C5 Goals and events | 3 | Descriptions are imperatives ("Ask the requester…", "Route by amount…"); outcomes are checkable variable facts; events name one fact (`rejected` folds the decline as chart.md:35 prescribes). Nit: `Rejected`'s outcome ("status … and rejectedBy names who", `:185`) is produced by its predecessors, not by the leaf; MAPPING Goals says so. |
| C6 Code | 3 | Each trigger reads only its `watch` key, returns one event, assigns fixed values (no counters); only `@statewalker/fsm.process/triggers` is imported (`triggers/purchase-request.ts:1`); all loops are person-driven. Nit: schema `amountEur minimum: 0` (`:46`) while the trigger requires `> 0` (`triggers:21`); `item`/`reason` emptiness re-checks in the trigger are dead code for `""` (the engine refuses it) and live only for whitespace. |
| C7 Reproducible | 3 | Two fresh runs: identical summaries and byte-identical traces (end, visits, children, vars, forms). |
| C8 Effort | 3 | `LOG.md`: 2 direct validates (the first chart-only, P1 as step 2 expects), 3 `check.sh` runs (one a deliberate negative sanity check), ~5 min wall time, no dead end. |

**Total: 24 / 24.** C9: n/a.

## The path checks themselves

Each path pins what makes it distinct: `!Finance` + `route: manager-only` (small, limit), `Amount:overLimit` + `financeDecision` (large/finance), `managerDecision: declined|reject`, `financeDecision: declined|reject`, `status: withdrawn|notOrdered` + `rejectedBy`, visit counts for loops, and `forms` for what the requester was shown (`request#2` the question, `request#3` the pre-filled unchanged request). Weak but not vacuous: `status: ordered` alone passes every `ordered` path (each such path has a distinguishing route/visit check beside it); `forms financeReview: "Laptop"` only checks the item name appears. `finance-rejects`/`finance-declines` do not check that finance was shown the request summary.

## Findings

1. **skill, medium** — The skill never says the engine enforces a form's `schema`. The session (LOG `FRICTION: The skill is silent on whether the engine enforces a form's schema (minLength, minimum) on answers … Did instead: re-checked every field in the triggers`) duplicated checks; the evaluator measured that the engine refuses a breaking answer (`refused: invalid: value.item must have at least 1 characters …`). Fix: in `reference/chart.md` (the asks table, line 44) state "the engine refuses an answer that breaks the schema (`required`, `minLength`, `minimum`, `enum`); a trigger checks only what the schema cannot say (whitespace-only text, a strict bound, a field one choice needs)"; in `reference/testing.md` (line 29) say a path cannot feed a schema-breaking answer (it is refused and the run waits).
2. **engine, medium** — A refused answer in a path file stalls the run: the driver does not send the next answer and `check.sh` only reports `NOT ENDED … no end within 300s` after the whole limit, without naming the refusal. Fix: in the answers driver (`run-path`/the CLI's answers mode) stop at the first `refused:` line, and in `scripts/check.sh` report `REFUSED <name>: answers[<i>] <message>` at once.
3. **skill, low** — A `forms` check holds one text per form opening (LOG `FRICTION: A forms check holds one text per key … the message (the manager's question) and the pre-filled value … cannot both be checked`). Fix: `scripts/trace.mjs` (line ~196) accept an array of texts per key, like `files`; document it in `reference/testing.md:26`.
4. **skill, low** — `reference/chart.md:38` says to route `failed`/`timedOut` in every leaf's parent, but a process of only forms and data triggers never raises them and `validate` gives no M1/M6 (LOG `FRICTION: … the skill does not say that routing them is unnecessary there`). Fix: add to chart.md:38 "only states with an agent, a child, a timer or a `timeout` can raise them; a form-and-trigger process routes none".
5. **skill, low** — How a decline that "fits no end" reaches a root end event (LOG `FRICTION: Ends are root events … The skill does not say how a fact like "withdrawn" ends the root on rejected`). The session's pass-through leaf works. Fix: `reference/patterns.md:10` add "route the decline's own event (`withdrawn`) to a pass-through leaf (`Rejected`) that sends the end event", with the example.
6. **skill, low** — testing.md:29's "a loop repeated with exactly the same answer" is unclear for asked-until-given loops (LOG FRICTION). Fix: say asked-until-given loops need only the bad-answer-once path.
