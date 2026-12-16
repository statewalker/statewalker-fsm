# LOG: eval i9, s1-purchase-request

| time | action | command | result |
| --- | --- | --- | --- |
| 10:52:00 | Start; read SKILL.md and the source | `cat SKILL.md source.md` | source: 5 numbered steps, ends ordered / rejected |
| 10:52:11 | Install dependencies | `pnpm install` | done in 5.4s (bin warnings for unbuilt apps only) |
| 10:52:40 | Read reference/chart.md, patterns.md, code.md, testing.md, example/Talk, check.sh | `cat …` | Talk example has nearly this shape (chair + committee by length) |
| 10:53:00 | Step 1: wrote MAPPING.md (stages, ends, declines, loops, people, Goals) | Write MAPPING.md | 1 process, 7 leaves, 2 ends, 4 loops |
| 10:53:28 | Step 2: wrote process.json, process.fsm.json; validate | `node packages/fsm.process/scripts/cli.mjs validate processes` → logs/01-validate-chart.txt | 7 × P1 only (no triggers yet), as the skill expects |
| 10:53:40 | Step 3: Goals section in MAPPING.md | edit | every fact has a child |
| 10:53:53 | Step 4: triggers/purchase.ts, handlers/main/purchase.ts; validate | `… validate processes` → logs/02-validate-code.txt | `valid: Purchase`, no warnings |
| 10:54:21 | Step 5: 11 path files; check.sh | `CHECK_LIMIT=90 check.sh .` → logs/03-check.txt | 11/11 PASS, no AMBIGUOUS |
| 10:55:02 | Added paths/order-declined.json; full check.sh | `check.sh .` → logs/04-check.txt | 12/12 PASS, no AMBIGUOUS |
| 10:55:40 | Step 5b: no agent states | none | "none: no agent states" in RESULT.md |
| 10:55:54 | Step 6: RESULT.md | Write | done |

FRICTION: Step 5 "one decline per place declines lead to (forms whose declines go the same way share one path)" vs. "one path file per … declined form of MAPPING.md" (SKILL.md step 5): the two say different things when all four forms' declines lead to the same `Rejected` leaf. Did: one path for the requester's withdraw (different event, `withdrawn`) and one for the purchaser's (`notOrdered`, otherwise untested transition); manager / finance declines share `reject` with the tested rejects and are listed in RESULT.md.

FRICTION: patterns.md "a decline that fits no end the source names goes to the source's end that is not a success … with a variable saying so" gives no event shape: the root's end is an event, so a withdrawal ending on `withdrawn` is a third root end the source does not name. Did: a pass-through leaf `Rejected` (marked `(engine)` in MAPPING.md) that every non-order exit routes into, so the root ends on exactly the two events the source names; `rejectedBy`/`rejectAnswer` tell them apart.

FRICTION: `ctx.previousReason` is one channel for two different reasons on the same form (the manager's question after a send-back, and the trigger's own "unusable" reason on an asked-until-given loop). code.md's last bullet says to use a variable for a form's own re-ask message, but only for "a form whose trigger sends reasons to others"; Request's own unusable reason and the manager's question both arrive as previousReason, so the handler cannot word them differently. Did: kept one prefix ("Edit the request to answer: …"); the unusable re-ask reads slightly oddly; noted in RESULT.md.

FRICTION (minor): SKILL.md step 2 "Done when validate reports only P1 errors" and the `outputs` rule (P4: a leaf with a handler declares an output) were clear; but chart.md says route engine events (`failed`, `timedOut`) in each leaf's parent, while nothing in a form-only process can fail; validate gave no M1/M6 warning without them, so no `failed` routes were added. Silent on whether a form-only process needs them.

FRICTION (minor): the skill asks every agent state to have a `timedOut` route but says nothing about a person never answering (no deadline in the source). Did: no `deadline`/`after` on any form, since the source names none.

## Totals

- validate attempts: 2 standalone (+2 inside check.sh)
- check.sh attempts: 2 (both all-PASS)
- real-agent runs: 0 (no agent states)
- wall time: 10:52:00 → 10:56:30, about 5 minutes
