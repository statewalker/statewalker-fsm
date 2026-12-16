# Evaluation: i13 / s1-purchase-request

Evaluator reran everything on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i13/s1-purchase-request/{a,b}`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh a`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: PurchaseRequest`, no warnings. |
| C2 Every path runs | 3 | Both copies 13/13 PASS, no AMBIGUOUS line. Every expected path present: small-ordered, large-ordered, manager-rejects, finance-rejects, sendback-ordered, and the robustness path sendback-repeat-unchanged (route `Manager -sendBack-> Request -submitted-> … -sendBack-> … -approve-> … -ordered->`, `visits` Manager 3, request unchanged at 300 EUR). Extra: threshold-exact-1000, blank question, 5 decline paths. |
| C3 Fidelity | 3 | Every source sentence has a MAPPING row (stages 0–6a) and a chart state: `Request`, `Approval/Manager` (3 outcomes, process.fsm.json:235-241), loop `["Approval","sendBack","Request"]` (:27-30) with the question shown on the edit form (handler `Request`, form `request#2` checked), `Approval/Amount` strict `>` (triggers:49), `Approval/Finance` approve/reject only after the manager (:137-175), `Order` records `orderNumber`. Ends `ordered`/`rejected` only. Declines routed to `rejected` (the source's end) and the blank-question re-ask are allowed rows, not inventions. No agent, no child process (no scope creep). |
| C4 Right primitives | 3 | People are `asks` (`questions` with `decision` enum for the manager, `approval` kind for finance), the amount is a trigger (`Amount`, watches `var:request`, `var:financeThresholdEur`), threshold a parameter (process.json). No waits, agents or parallel work in the source, none drawn. |
| C5 Goals and events | 2 | Descriptions are imperatives; composite outcome traced to children (MAPPING "Goals"). Gaps: `Amount` outcome "request.amountEur is compared with financeThresholdEur." (process.fsm.json:261) is an activity, not a checkable fact (should be "route is finance when the amount is above the threshold, else managerOnly"); `Manager`/`Finance` `rejected` events describe two facts ("rejected it or declined the form", :196, :298); event names mix `approve` with `rejected`. |
| C6 Code | 3 | Each trigger reads only its `watch` keys and returns one event; no spawns, no counters; the two loops (send-back, blank question) have a person in them; only `@statewalker/fsm.process/triggers` imported (triggers/purchase-request.ts:1). Minor: `orderNumber` of spaces becomes `""` and still ends `ordered` (triggers:74), listed untested in RESULT.md. |
| C7 Reproducible | 3 | Copies a and b: identical `summary.txt`; all 13 `trace.json` identical after dropping ids/times (ends, steps, visits, `children: {}`, vars). |
| C8 Effort | 3 | LOG.md: 2 direct validate runs (01 P1 only, 02 valid), 2 check.sh runs (both 13/13), ~5 minutes, no dead end. |
| C9 Real agent | n/a | No agent states. |

Total: 23 / 24.

## Expectations

- Requester form item/reason/amount: process.fsm.json:82-106. ✓
- Manager 3 outcomes: enum `approve`/`reject`/`sendBack` + `question`. ✓
- Finance approve/reject: `approval` kind, events `approve`/`rejected`. ✓
- Order number: `order` form, `orderNumber` required. ✓
- amount > 1000 → finance, ≤ 1000 → order: paths large-ordered, small-ordered, threshold-exact-1000. ✓
- Loop with question visible: sendback-ordered `forms.request#2: "Is there a cheaper model?"`. ✓
- Ends: ordered (two routes), rejected by manager, by finance. ✓
- No agent/sub-process. ✓
- Robustness (twice, same question, unchanged request): sendback-repeat-unchanged PASS, Manager visited 3 times. ✓

## Path checks

No AMBIGUOUS line. Each path pins its distinctive route and `status`. Weak checks (vacuous but harmless, other checks distinguish the path): `vars.note: ""` in sendback-blank-question and `vars.status: "ordered"` in small/large-ordered hold on every `ordered` path; no path checks that the edit form is pre-filled with the previous request (`default`), only its message.

## Findings

1. **skill, medium** — reference/chart.md:46 says the `approval` kind has "its `reject` read as a decline". The session could not tell whether a reject arrives as `status: "declined"` or as `{ decision: "reject" }` (LOG: "FRICTION: chart.md says the `approval` kind has 'its `reject` read as a decline', which is ambiguous…"); finance-rejects shows it arrives as an answered `{ decision: "reject" }`. Fix: rewrite the row: "`approval`: answered `{ decision: "approve" | "reject", comment? }`; a reject is an answer, not a decline (`status: "declined"` comes only from Decline)".
2. **skill, medium** — patterns.md:21 ("each trigger assigns a variable telling them apart") vs testing.md:44 ("forms whose declines reach the same end with the same variables set … share one path"). The session gave every decline its own `status`, so no two share and it wrote 5 decline paths (LOG: "FRICTION: testing.md, Declines … every decline gets a distinct `status`, so no two share, and every form needs its own decline path"). Fix in patterns.md:21: "assign one value for every decline that ends alike (`status: "declined"`), distinct only from the reject; do not name the form in it unless the source tells deciders apart" — and in testing.md:44 give an example where two forms' declines share one path.
3. **skill, low** — SKILL.md:39 (rule 5) and chart.md:39 say to route `failed`/`timedOut` "where the source, or common sense, says" but are silent for a forms-only process (LOG: "FRICTION: SKILL rule 5 … is silent for a forms-only process with no agent and no timeout"). Fix: add to SKILL.md rule 5: "A process with no agent, no timer and no child draws no engine-event routes; say so in RESULT.md."
4. **skill, low** — C5 gap: chart.md has no rule for a data decision's outcome; the session wrote "X is compared with Y". Fix in chart.md (outcomes): "a decision leaf's outcome names the variable it sets and its values (`route` is `finance` above the threshold, else `managerOnly`); an event merging a reject and a decline is described by the one fact they share ('the manager did not approve')".
5. **skill, low** — chart.md:53 "a field `minLength: 1` requires needs no check" leaves a text of spaces (`orderNumber: "  "`) accepted (LOG FRICTION at 14:09:05). Fix: say whether spaces matter for a required record field (accept, or add `pattern`/re-ask) so sessions stop deliberating.
