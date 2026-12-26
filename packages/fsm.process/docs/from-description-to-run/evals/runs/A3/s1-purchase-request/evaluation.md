# Evaluation: A3 (skill v22, alternative A), s1-purchase-request

Evaluator: a fresh context, rerunning on copies with the frozen scripts `scratchpad/skill-v22/scripts` (copied to `/tmp/claude-0/s/950942491383/scratchpad/eval/A3/eval/s1-purchase-request/scripts`) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. The copies are `…/a` and `…/b` (the work folder with `.home` and `logs/check` removed). The extra robustness copy is `…/c`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict a/processes` → `valid: PurchaseRequest`, no warnings; `cli build a/processes --home tmphome` → `PurchaseRequest 996258ba…`, rc 0. check.sh: `validate: ok; build: ok`. |
| C2 | 2 | `check.sh a` (rc 0): `routes: ok (15 pairs, 7 covering routes)`, `cases: ok (5 table leaves, 275 cases, 7 from cases.json)`, `dataflow: ok`, `proof: PurchaseRequest 2/2 ends`, and `PASS` for all 12 paths. Expected paths: small approved+ordered: run by `gen-ordered-5` (1000 EUR, no finance) and `smoke` (999 EUR); large approved by both + ordered: run by `gen-ordered-1` (1001); manager rejects: run by `gen-rejected-4` (and the decline by `gen-rejected-3`); finance rejects: run by `gen-rejected-5` (and the decline by `gen-rejected-1`); send back once then approve: run by `smoke` and `gen-ordered-2`. **Robustness (send back twice, unchanged resubmit): no path.** The evaluator wrote `c/paths/robust-sendback-twice.json` (2 send-backs with the same question and identical answers, 1500 EUR) → `PASS robust-sendback-twice (ordered)`, route `…ManagerReview -sentBack-> Request -submitted-> ManagerReview -sentBack-> Request -submitted-> ManagerReview -approved-> AmountCheck -aboveThreshold-> FinanceReview -approved-> Order -ordered->`. So the chart is right, but 5 of 6 expected paths are covered (≥ ¾). Only the layers prove the `rejected` end through `Request:rejected` (proof.md); a path also runs it (`gen-rejected-2`). No path runs `FinanceReview:reask`, which no answer the form allows can reach. |
| C3 | 3 | Every source sentence maps to a state in MAPPING.md (form `request` item/purpose/amount; `ManagerReview` with approve/reject/send-back plus a question; `AmountCheck` `> financeThreshold` (default 1000, strictly above: cases.json 1000 → within, 1000.01 → above); `FinanceReview` approve/reject with no send-back; `Order` orderNumber; ends `ordered`, `rejected`). The chart matches MAPPING. Declined forms go to the source's `rejected` end with a `status` (allowed by the rubric). The re-ask on blank text is the engine's. Nothing is invented: no agent, no child. |
| C4 | 3 | People are `asks` with addressee roles; the amount decision is a table leaf (`AmountCheck`, no form); no children, timers or agents are needed and none were added. The hierarchy is flat (5 leaves under the root), which fits a single loop and branch. The root has a description, an outcome and `outputs` (`status`, `orderNumber`), which the leaves' `set` write. Agent tiers: none (no agent states). The question flows through `set: {question}` into the reopened form, and the generated smoke path shows it (`form request#2: Your manager sent this request back with a question: …`). Path checks: they pin the route and visits, but `vars` holds only an echo of `amount` (1000 in 5 paths) and four paths pin no vars; no path pins `status`/`orderNumber` or a `forms` message. There are no `AMBIGUOUS` lines. This weakness is the generator's (see the findings), not the session's. |
| C5 | 3 | The descriptions are imperatives ("Fill in…", "Review the request…", "Decide from the amount…", "Approve or reject…", "Order what was approved…"). The outcomes are checkable facts on variables (`orderNumber holds…`, `status says…`). Each event description names one fact. The root's outcome is produced by the leaves' `set`s (MAPPING "Goals"). |
| C6 | 3 | Tables only: no triggers or handlers, no imports. The single loop runs through a person (the manager), so it may stay unbounded; the source gives no limit. |
| C7 | 3 | `check.sh a` and `check.sh b`, run one after the other: identical PASS/FAIL lines. Every `logs/check/*.trace.json` is identical after removing timestamps and ids (route, visits, `children: {}`, `files: {}`, vars). |
| C8 | 3 | LOG.md: 1 direct `validate --strict` (logs/01-validate.txt), 1 `check.sh --mapping`, and 2 full checks, both passing; the second followed a wording fix. No dead end. `logs/metrics.json`: wallSec 267, $1.57, 54 turns. (metrics.json says checkRuns 5, LOG.md says 3.) |
| C9 | n/a | No agent states, so there is no real-agent path, and none is expected. |

**Total: 23 / 24.**

## Expectations

- Requester form (item, reason, amount): yes (`item`, `purpose`, `amount`, required, `minimum: 0`).
- Manager with 3 outcomes: yes (`decision` enum `approve`/`reject`/`send-back`, plus `question`; a send-back without a question is re-asked: cases.json).
- Finance approve/reject only: yes (`kind: approval`).
- Order number entry: yes.
- amount > 1000 → finance, ≤ 1000 → order: yes (cases 1000 → withinThreshold, 1000.01 → aboveThreshold; paths at 1000 and 1001).
- Loop: send back → requester sees the question → manager again: yes (smoke.txt `form request#2` shows the question; the second review shows "You sent it back asking: …").
- Ends: ordered (small and large), rejected by the manager, rejected by finance: all are run, and `status` distinguishes them (`rejected by finance` in the gen-rejected-5 trace).
- No agents or sub-processes: yes.
- Robustness (2× send-back, unchanged): it behaves correctly when the evaluator runs it, but no path in the session runs it.

## Findings

See `evaluation.json` for the full list. The main ones:

1. **skill (medium)**: no generated path goes around a person loop twice with identical answers, and the skill forbids hand-written paths. The fix: make the generator (`scripts/shared/`, `static.mjs`) emit a two-iteration loop path, and say so in `reference/testing.md` step 8.
2. **skill (medium)**: generated paths pin only the route, the visits and an input echo (`vars: {amount}`). They do not pin `status`/`orderNumber`, and they have no `forms` check, although `reference/chart.md:23` says a generated path's forms check pins the send-back question. The fix: have the generators check the root's outputs set on the route, and the reopened form's message.
3. **skill (low)**: the shared generator's `gen-*.json` files lack `"generated": true`, so `check.sh:90`'s cleanup and the take-over rule in `testing.md:14` do not work. The session wrote: "FRICTION: testing.md says the gen-*.json paths hold "generated": true … The files written have no such key".
4. **skill (low)**: `FinanceReview:reask` is reported as `unproved`/`not generated` although no answer can reach it, which forces a "Contested" entry (FRICTION 3).
5. **skill (low)**: `tables.md` says nothing on `number`/CEL double (FRICTION 5), and SKILL.md says nothing on standins when there are no agents (FRICTION 6).
6. **engine (low)**: `docs/authoring.md:73-75` overstates the reason appended on a send-back revisit, which contradicts chart.md (FRICTION 1). This run shows nothing appended when the rule gives no `reason`.
