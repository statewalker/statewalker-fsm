# Evaluation: i2 / s1-purchase-request

The evaluator reran everything on copies in its scratchpad (`eval-i2/s1-purchase-request/{a2,b2,c}`). The session worked under skill v2 (`a6b8b0a`). During the evaluation the skill moved to v3 (`4ed56f9`, `d578457`, written 22:47–22:48). v3's `check.sh` also runs the new `route.mjs`. It was frozen in a copy and used for both reruns, so a2 and b2 ran the same script. A first run of copy b, made with the live script, died mid-run when the file was rewritten under it (see the findings).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `logs/check/validate.txt`: `valid: Purchase`, no warning or error; `build.txt`: `Purchase 0f6684e8…` (both copies). |
| C2 Every path runs | 3 | Expected paths: small (`small-ordered`, plus `boundary-1000-ordered`), large (`large-ordered`), manager rejects (`manager-reject`), finance rejects (`finance-reject`), send back once then approve (`sendback-unchanged-small-ordered`, `sendback-edited-ordered`), robustness: twice, same question, unchanged resubmission (`sendback-twice-unchanged-reject`). All 8 print `PASS` on a2 and on b2. The routes printed by `route.mjs` match each path's intent: `manager-reject` ends after `Manager`; `finance-reject` passes `Route > Finance`; the twice path enters `Request > Approval > Manager` three times. |
| C3 Fidelity | 3 | Every source sentence has a row (`MAPPING.md:9-16`): form (item, reason, amount), manager with 3 outcomes, send-back loop, data decision `> 1000`, finance approve/reject with no send back, order number. The ends (`MAPPING.md:22-24`) match the source. `Approval`, `Route` and `Approved` are marked `(engine)` with the sentence they serve. No agent, no child, nothing invented. The manager's question reaches the requester's next form (`logs/check/sendback-twice-unchanged-reject.txt:28,51`: `Your manager sent the request back: "Which model?"`). |
| C4 Right primitives | 2 | People are `asks` (`process.fsm.json:26,73,110,133`); the amount is a trigger (`triggers/purchase.ts:37-43`); no waits, children or agents, all correct. −1: no ask maps a declined form to an event. Verified: declining `details` leaves `status: running`, `root: Purchase/Request` for ever. v2's `chart.md` ("Cancel: the trigger maps `status: "declined"` to an event") already covered this; the session chose not to (RESULT.md ambiguity 4). |
| C5 Goals and events | 3 | Every description is an imperative ("Take…", "Fill in…", "Review…", "Decide whether…", "Approve or reject…", "Order…"). Every outcome is a checkable fact. Each event names one fact (`process.fsm.json:64-66,94-95`). The Goals section (`MAPPING.md:36-49`) gives each composite fact a child. Minor: `Approved`'s outcome ("has every approval") is a fact its siblings produce; `Approved` only forwards it. |
| C6 Code | 3 | Each trigger reads only its `watch` key and returns one event. No handler state, spawn or increment: handlers only open forms. The only import is `@statewalker/fsm-process.core/triggers` (`triggers/purchase.ts:2`); the handlers import nothing. Strings are kept in constants (`FINANCE_LIMIT`, `ROUTE_*`). The send-back loop is unbounded: every round needs a person and the source sets no limit, which `patterns.md` allows (see the scenario finding). |
| C7 Reproducible | 3 | Copies a2 and b2 give identical PASS lists and identical `route:` lines for all 8 paths. Each run has 1 instance (no children). `inspect` output is identical except the timestamp; the run folders have the same non-git files, with `orderNumber` `PO-1002` in both large-ordered runs. |
| C8 Effort | 3 | `LOG.md:116,118,120`: 2 standalone validates, 1 check.sh (8/8 first time), no dead end, 22:35:27 → 22:37:41 (2 min 14 s). |
| **Total** | **23 / 24** | |
| C9 Real agent | n/a | No agent states. |

## Expectations

- People's steps: requester form, manager 3-way, finance approve/reject, order number: met (see C3).
- Data decision > 1000 → finance; ≤ 1000 → order: met; the 1000 boundary is tested (`boundary-1000-ordered`, route skips `Finance`).
- Loop: send back → requester sees the question → manager again: met.
- Ends: ordered (both routes), rejected by manager, rejected by finance: met (`reject` from both, told apart by route).
- Minimum paths: all present and passing.
- No agent and no child: met.
- Robustness (sent back twice with the same question, resubmitted unchanged): `sendback-twice-unchanged-reject` passes. The question is shown on both re-visits.

## Findings

1. **skill, high**: no decline handling, so any declined form hangs the run (verified). The session flagged it (`LOG.md:127`, "FRICTION: … it is silent on a declined form that the source does not mention: unrouted, the run just waits forever"). v3 now says to route declines to a `cancelled` end. Also needed: `testing.md` should require a decline path for each cancel end. A decline answer ends at once; the session wrongly thought it would wait 300 s. The validator or `check.sh` should also flag asks whose trigger ignores `declined`.
2. **engine, medium**: a form cannot be pre-filled, so "editing the request" means re-typing it (`LOG.md:126`, "FRICTION: … the skill gives no way to pre-fill a form with the previous answer (`ctx.form` overrides list only `message` and `display`)"). Fix: add initial values to `ctx.form` and document the pre-fill pattern in `code.md`.
3. **engine, medium**: rule 1 (`required: false` on revisited states) is not checked by `validate` (`LOG.md:128`). Fix: a validator warning for outputs of leaves in a cycle that are not marked `required: false`.
4. **skill, low (fixed in v3)**: v2 gave no trigger for the `Approved` router leaf (`LOG.md:125`) and no format for the Goals step (`LOG.md:124`). v3 fixes both (`code.md:54`, SKILL.md step 3). The next iteration should show no such FRICTION lines.
5. **scenario, low**: C6's "loops are bounded" conflicts with unbounded human loops that `patterns.md` allows. Fix: C6 should require bounds only on loops without a person.
6. **engine (eval infrastructure), low**: the skill's `check.sh` was rewritten while an evaluation was running it, and the run died with a bash syntax error. Fix: freeze the skill during evaluations, or have evaluators run a copy of the scripts.
