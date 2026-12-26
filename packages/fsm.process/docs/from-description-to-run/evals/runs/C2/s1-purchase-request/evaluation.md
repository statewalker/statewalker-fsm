# Evaluation: s1-purchase-request, alternative C (C2 iteration)

Evaluator reran everything on copies in `/tmp/claude-0/s/123476035823/scratchpad/eval/C2/s1-purchase-request/{a,b,c}` with a frozen copy of the skill's scripts (`…/scripts/check.sh`), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. Copy `c` holds five evaluator-written paths (not the session's) to probe what the generated paths do not run.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`; `cli validate --strict a/processes` → `valid: PurchaseRequest`, no warnings. |
| C2 | 2 | 9 generated paths, all `PASS` on both copies. Of the 5 minimum paths: small ordered (`smoke-…-ordered-2`, via an extra order re-ask), large ordered (`smoke-…-ordered`, amount 1001), manager rejects (`-rejected-6`, `-rejected`: by **declining** the form; the `reject` choice is proved only by the `cases.json` case "reject" → rejected), finance rejects (`-rejected-4`, by declining; the `reject` choice only in `cases.json`). **Send back once then approve: no path, and `logs/check/static.txt` lists no covering route `sentBack → resubmitted → approved → …`**, so the layers do not cover it. Robustness path (send back twice, resubmit unchanged, end as decided): `-rejected-7` sends back twice but the requester declines the second edit; `-rejected` resubmits unchanged once then the manager declines. Partly covered. 4 of 5 minimum (+ robustness partly) ≈ ¾ → 2. Evaluator paths in copy `c` (`x-sendback-approve`, `x-twice-unchanged`, `x-mgr-reject`, `x-fin-reject`, `x-edit-across`) all PASS, so the library itself handles every expected path. |
| C3 | 3 | MAPPING.md maps every sentence: FillRequest, ReviewRequest (3 outcomes), AnswerQuestion (loop back), CheckAmount (>1000 strict), ApproveFinance (2 outcomes, no send-back), PlaceOrder (order number), ends `ordered`/`rejected`. Additions are declared and justified: spaces-only re-asks ("An unusable answer is not in the source", RESULT.md), `status`, `financeThreshold` param, decline routes from owner answers q1/q2. Nothing invented beyond that (no agent, no child). |
| C4 | 3 | People are `asks` with roles (requester, manager, finance, orderer); the amount decision is a CEL table leaf `CheckAmount` (`vars.amount > params.financeThreshold`); no timers/children/agents needed or added. Hierarchy: flat chart of 6 leaves under the root, which carries description, outcome and `outputs` (`status`, `orderNumber`) written by its leaves (PlaceOrder, every `rejected` rule). Right for this source. No agent states, so no tier/effort to judge. |
| C5 | 3 | Descriptions are imperatives ("Ask the requester's manager to approve…"); outcomes checkable ("orderNumber holds… status is ordered; or status is cancelled, with no orderNumber"); each event description one fact. MAPPING "Goals" ties each root outcome clause to the leaves producing it. Small naming stretch: the requester's give-up and the orderer's decline are events named `rejected` (described correctly as "gave up"/"declined to order"), per owner answers that they end at `rejected`. |
| C6 | 3 | No process code: every leaf is a CEL table. `when` reads only the leaf's forms, declared inputs and `params.financeThreshold` (declared input of CheckAmount); one event per evaluation; no counters; the only loops (question loop, re-asks) all pass through a person. |
| C7 | 3 | Copies `a` and `b`: all 9 `*.trace.json` identical after normalising ids/timestamps (script output `True` ×9); ends, vars (`status`: ordered, ordered, withdrawn, withdrawn, rejectedByFinance, cancelled, rejectedByManager, withdrawn, rejectedByManager), no children, no files. |
| C8 | 3 | `logs/metrics.json`: machineSec 251 (wall 260 − expert 9), 7 calls, `reworkCalls: 0`; Designer ran its own check once (`logs/self-check/`, RESULT "The Designer ran the check once"), the Check stage once, Reviewer accepted first time; cost $1.27. 1 validate attempt, no dead end. |
| C9 | n/a | No agent states. |

Total: 23 / 24.

## Expectations

- People's steps: requester form item/reason/amount (FillRequest, `minimum: 0.01`), manager 3-way enum + question, finance 2-way enum, order number form. Met.
- Data decision >1000 → finance, ≤1000 → order: `CheckAmount`, cases at 1000 (withinLimit), 1000.01, 999.99, 2500 in `processes/cases.json`. Met.
- Loop with the question shown: AnswerQuestion message `"Your manager asks: ${vars.question}"`, form defaults from the request; evaluator run shows `form edit#1: Your manager asks: Why?` and `edit#2` alike. Met, but no session path asserts it (NEEDED ×4 in `logs/check/static.txt`).
- Ends: ordered via both routes; rejected by manager / finance, told apart by `status` (trace vars), not by paths.
- Minimum paths: 4/5 run by generated paths; send-back-then-approve not run.
- No agents, no sub-processes: met.
- Robustness: partly run by generated paths; fully passes in evaluator path `x-twice-unchanged` (visits ReviewRequest 3, ends rejectedByManager).

## Path checks

Each path pins its route with `!State` steps and `visits`; `check.sh` printed no `AMBIGUOUS` line on the session's paths. But no path carries `vars` or `forms`: the 7 `rejected` paths are told apart only by route, `status` is never asserted, and all answers are `"x"`/`1`/`1001`, so no path proves a shown value. `check.sh` also reports `unproved … ApproveFinance:reask`, a pair the enum form cannot actually produce.

## Owner answers

- q1 (requester gives up → rejected, no withdrawn end): honoured — `FillRequest`/`AnswerQuestion` `rejected` on decline, status `withdrawn` (traces `-rejected-2`, `-3`, `-7`).
- q2 (orderer declines → rejected, no order number, goes back to nobody): honoured — `PlaceOrder` `rejected` on decline, status `cancelled`, `orderNumber` unset (trace `-rejected-5`).

## Findings

See `evaluation.json`. No `LOG.md`, so no `FRICTION:` lines to quote; the session's own RESULT.md "Untested" section names the same gaps (question loop run once; no edit across the threshold; no form content asserted).

1. (high, static.mjs loop selection) Loop paths end at the nearest end, so "send back then approve" and "send back twice then decide" are never generated.
2. (high, static.mjs case recording) One case per leaf×event, first settled wins → the decline disjunct shadows the reject choice; paths pin no output vars.
3. (medium) NEEDED crossings can never be closed under "no hand paths": generate distinct field values and `forms` checks.
4. (low, routes.mjs) Schema-unreachable `ApproveFinance:reask` reported as unproved.
5. (low, Design.md) FillRequest re-ask has no `defaults` (Reviewer's minor finding, left open).

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: for each cycle, generate routes that take it once and twice and then reach each non-failure end (at least the success end).
2. `alternatives/C-roles/tools/static.mjs`: one smoke path per distinct rule case (each `when` disjunct, answered before declined, every hand case of `cases.json`), and copy the trace's end outputs into `vars`.
3. `alternatives/C-roles/tools/static.mjs` (or `processes/Roles/prompts/Design.md`): distinct generated field values plus `forms` checks for interpolated vars, closing the NEEDED crossings, or allow hand paths for them.
