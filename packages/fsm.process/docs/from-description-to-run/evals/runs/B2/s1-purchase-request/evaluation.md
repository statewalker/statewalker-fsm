# Evaluation: B2 / s1-purchase-request (alternative B, hybrid)

Evaluator: fresh context. Everything below was rerun on copies under
`/tmp/claude-0/s/447329204693/scratchpad/eval/B2/s1-purchase-request/` (`a`, `b`, plus `c` with three evaluator paths), using a frozen copy of the skill's scripts (`…/scripts`) and `FSM_CLI=<wt>/packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes --strict` → `valid: PurchaseRequest` (no warning); `cli build a/processes --home …/h1` → `PurchaseRequest 373e2e05…`. `check.sh --static a` → `static: ok, 0 warning(s) (1 processes, 6/6 states reached, 2 ends witnessed; 5 table leaves, 318 cases; 14 reads checked)`. `check.sh --mapping a` → `MAPPING.md: ok`. |
| C2 | 3 | `check.sh a` (and `b`): 12/12 PASS, 6 `ended (ordered)`, 6 `ended (rejected)`. Expected paths: small approved+ordered → `gen-ordered-2..5` (amount 1000, `AmountCheck:withinThreshold`); large approved by both+ordered → `gen-ordered-1`, `sendback-finance`; manager rejects → `gen-rejected-3` (`status: rejectedByManager`); finance rejects → `gen-rejected-1` (`rejectedByFinance`); send back once then approve → `gen-ordered-2`; robustness (same question twice, unchanged resubmission) → `sendback-finance` (question "Which model?" twice, the first resubmission unchanged, `visits {Request:3, ManagerReview:4}`). Caveat (finding 1): both reject ends are reached only by a form *decline*; the manager's explicit `decision: "reject"` and finance's `reject` are run by no session path and no `cases.json` row. The evaluator's paths `ev-mgr-reject`, `ev-fin-reject` and `ev-sendback-twice-unchanged` (copy `c`) all PASS, so the chart is right; the gap is in the checks. |
| C3 | 3 | Every source step maps to a state (`MAPPING.md` Stages table; chart `process.fsm.json:70-131`): Request, ManagerReview (3 outcomes), send-back loop `ManagerReview sentBack → Request` (l.91-94), AmountCheck on "above" (l.399, `>`), FinanceReview with no send-back transition (l.111-119), Order recording `orderNumber`. Ends `ordered`/`rejected` = the source's two ends. Additions are allowed by the rubric: declines routed to `rejected` with a `status` cause; `orderer` role for "whoever orders"; `financeThreshold` parameter defaulting to 1000. "Anyone on the team" marked out of scope as the host's access rule, with reason. No agent, no child, no wait invented. |
| C4 | 3 | People are `asks` (4 forms, `kind: questions`/`approval`); the amount decision is a table leaf on data (`AmountCheck`, l.384-407); no code, no agent, no child (none needed, per expectations). Flat chart: no composites, so no hierarchy to judge; the root has a description, an outcome and declared `outputs` (`orderNumber`, `status`) that the leaves write. No agent states, so no `agent.tier`/`agent.effort` to list and no "Where this state sits" prompt to quote. Re-entry shows the question (`message` l.210) and prefills the last request (`defaults` l.244-248); `sendback-finance` pins it with `forms."request#2": ["Which model?", "A laptop"]`. |
| C5 | 3 | Descriptions are imperatives ("Ask the requester…", "Compare the amount…"); outcomes are checkable facts ("orderNumber holds the number of the order placed, or status is orderCancelled"); events name one fact each ("The manager asked the requester a question."). The root's outcome is the union of `Order`'s and the four `status` writers'. Minor: `ManagerReview`/`FinanceReview` `rejected` covers both "chose reject" and "declined the form" under one description ("did not approve"), acceptable. |
| C6 | 3 | No handler or trigger code at all (5 table leaves). Rules are pure (`cases: ok … 318 cases`, no `NONDET`/`IMPURE`); `set` only assigns fixed values or trimmed answers (no increments). Unbounded loops all go through a person (send-back, re-asks), allowed. No imports. |
| C7 | 3 | `check.sh a` then `check.sh b`: every `logs/check/*.txt` identical after normalising run ids and timings; every `*.trace.json` identical in `end`, `visits`, `children` (0), `files`, `vars`, `errors`. |
| C8 | 3 | `LOG.md`: "validate by hand 1", no dead end, about 3 minutes. `logs/shell/metrics.json`: `wallSec 198`, `agentCalls 2`, `reworkCalls 0`, `designTurns 1`, `questionRounds 0`; Verify `passed`. |
| C9 | n/a | No agent states. |

**Total: 24 / 24.**

## Path checks

- `check.sh a` prints two `AMBIGUOUS` lines: `gen-ordered-1: its checks also pass on sendback-finance` and `gen-rejected-2: its checks also pass on question-withdrawn`. Both are generated paths that pin only a `route` (no `visits`, no `!State`, no `vars`). The shell's Check never showed these lines: it runs `check.sh --static --paths`, not `check.sh <work>` over the final `paths/` (`RESULT.md`, "Shell" section).
- The generated `rejected` paths pin no `vars.status`, so the cause of each rejection (the thing that tells `rejectedByManager` from `withdrawn`) is pinned by the route alone. The session's three trial paths are good: `sendback-finance` pins visits, forms text (question shown, prefill, the re-ask message `managerReview#2: "Write the question the requester must answer."`) and vars; `at-threshold-cancelled` pins `!FinanceReview` at exactly 1000; `question-withdrawn` pins `!AmountCheck` and `status: withdrawn`.
- Generated paths answer with placeholders (`item: "x"`, `orderNumber: "x"`), fine for coverage.
- `unproved FinanceReview:reask`: correct, an `approval` form has no answer outside its two rules (`RESULT.md`).

## Expectations

| expectation | met |
| --- | --- |
| requester form item/reason/amount | yes, `Request.asks.request`, all `required`, `minLength 1`, `amount ≥ 0` |
| manager 3 outcomes | yes, `decision` enum `approve/reject/sendBack` + `question` |
| finance approve/reject, no send-back | yes, `kind: approval`, no transition back |
| order number entry | yes, `Order.asks.order.orderNumber` |
| amount > 1000 → finance; ≤ 1000 → order | yes, `cases.json` "exactly the threshold" → `withinThreshold`, "a cent above" → `aboveThreshold`; `at-threshold-cancelled` |
| send-back loop shows the question | yes, pinned in `sendback-finance` forms |
| ends: ordered ×2 routes, rejected by manager, by finance | yes (reject ends only through declines in session paths; explicit choice verified by evaluator paths) |
| no agents, no children | yes |
| robustness: sent back twice, same question, unchanged | yes, `sendback-finance`; evaluator's `ev-sendback-twice-unchanged` (unchanged both times, `visits {Request:3, ManagerReview:3}`, `forms request#3: "Which model?"`) PASS |

## Expert answers

No question round (`questionRounds 0`, no `logs/shell/r<n>-*` files): nothing to honour.

## Findings

1. **skill (medium)**: the path generator exercises a decline whenever an event's rule reads one, so the explicit reject choices (`decision: "reject"`) are never run. `scripts/smoke.mjs:528-533`: `const declines = /\.status\s*==\s*"declined"/.test(rule.when)` then only `{status:"declined"}` is tried. Here `ManagerReview:rejected` and `FinanceReview:rejected` are `declined || decision == "reject"` (process.fsm.json:376, 472), and `gen-rejected-1/3` only decline. Fix: in `smoke.mjs`, when the rule's `when` is a disjunction with an `answered` branch, generate the answered branch first (or both as two paths), and in `reference/testing.md` say that a rule merging a decline with a choice needs a `cases.json` row for the choice.
2. **skill (medium)**: `reference/tables.md:25` gives `"defaults": { "item": "vars.item" }`, and does not say what it gives on a first visit, when `vars.item` is absent (the evaluator did not test the bare form). The session had to read the engine: "FRICTION: tables.md does not say what a form's `defaults` do when the variable is absent on a first visit. Used `has(vars.x) ? dyn(vars.x) : dyn(null)`, after reading in the engine that a null default is dropped." Fix: change the example in `tables.md:25` to `has(vars.item) ? dyn(vars.item) : dyn(null)` and say a null default is dropped. Same line: say that a re-asked form gets the failing rule's `message` appended ("FRICTION: tables.md does not say that a re-asked form has the rule's `message` appended by itself; found in `packages/fsm.process/docs/authoring.md`").
3. **skill (low)**: `reference/tables.md:29` "Set only what something later reads" contradicts `reference/people.md:34` (every decline sets a `status` naming its cause, which no state reads). "FRICTION: tables.md says "Set only what something later reads", while people.md asks for a `status` naming a decline's cause, which no state reads." Fix: `tables.md:29` → "Set only what something later reads, or a root output (such as the decline's `status`)".
4. **skill (low)**: generated paths pin a route only, so `check.sh` reports them `AMBIGUOUS` and the `rejected` ones never pin `vars.status`. Fix: in `smoke.mjs` (`--paths`), add `visits` for each state on the route and the `vars` the end's `set` writes (e.g. `status`) to every generated path.
5. **engine (low)**: `check.sh <work> --static` (flags after the folder) is taken as agent mode `--static`, prints nothing and hangs (>5 min, killed). `scripts/check.sh:52-53`: `agent=${2:-scripted}` accepts any word. Fix: refuse an `agent` outside `scripted|claude|codex` that is not a path name, with the usage line.

## Top changes to the hybrid that would raise the checks' value

(The score is already full; these would have caught what the evaluator had to add.)

1. **Check stage**, `alternatives/B-hybrid/processes/Hybrid/prompts/Check.md`: after generating paths, also run `bash <checkScript> <target>` on the final `paths/` and quote its `AMBIGUOUS` and `unproved` lines under Advice, so the design session and reviewer see vacuous checks.
2. **Code check / generator**, `.claude/skills/fsm-process-from-description/scripts/smoke.mjs:528-533`: one generated path per disjunct of a mixed decline/choice rule (finding 1), so `decision: reject` is run.
3. **Verify prompt**, `alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`: ask the reviewer to list, for each person's choice in the source (each enum value), the path or `cases.json` row that runs it; a missing one is a send-back. That would have flagged the untested explicit rejects.
