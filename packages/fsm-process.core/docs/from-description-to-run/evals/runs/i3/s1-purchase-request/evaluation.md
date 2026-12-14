# Evaluation — i3 / s1-purchase-request

Evaluator: a fresh-context sub-agent. Everything below was rerun from a copy of the skill's `scripts/` (the copy's `cli=` line had to be pointed at the repository's `cli.mjs`, see finding F4), on two fresh copies of the work folder (`a`, `b`), one after the other.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate a/processes` → `valid: Purchase`, exit 0, no `warning`/`error` lines; `cli build a/processes --home <tmp>` exit 0. Same inside `check.sh` (`validate: ok; build: ok`, both copies). |
| C2 Every path runs | 3 | All expected ends and the loop have a path, and all 11 paths PASS on both copies: small ordered (`small-ordered`, `boundary-1000-ordered`), large ordered (`large-ordered`), manager rejects (`manager-rejected`), finance rejects (`finance-rejected`), send back once then approve (`sendback-edited-ordered`), robustness path send back twice unchanged (`sendback-unchanged-twice`: route `Request > Approval > Manager > Request > Approval > Manager > Request > Approval > Manager`, ends `rejected` as decided). Plus four decline paths (`cancelled`). Caveat on routes below. |
| C3 Fidelity | 3 | `MAPPING.md:9-16` quotes every source step: form (item, reason, amount) `process.fsm.json:31-46`; manager decision with 3 outcomes `:84-96`; loop `Approval --sendBack--> Request` `:10`, `Request --submitted--> Approval` `:7`; `> 1000` data decision `triggers/purchase.ts:36-42`; finance approve/reject only (kind `approval`, no send back) `:121-127`; order number `:147-157`. Ends `ordered`/`rejected` as in the source. Additions are justified and documented: `cancelled` (skill's patterns.md, `MAPPING.md:24`) and the pass-through `Approved` leaf (`MAPPING.md:14`). No agent, no child process. |
| C4 Right primitives | 3 | Every person is an `asks` form with an `addressee` role (requester, manager, finance, purchasing); the amount decision is a trigger on `var:request` (`triggers/purchase.ts:36`); no per-item or parallel work, so no children (right for this source); no agents, no waits (none in the source). |
| C5 Goals and events | 3 | Descriptions are imperatives ("Have the requester's manager review…", "Decide from the amount…"); outcomes are checkable; each event description names one fact. `MAPPING.md:36-50` maps each composite outcome fact to a child. Cosmetic only: event keys mix tenses (`approve` vs `rejected`, `process.fsm.json:54-57`), and `Route`'s output `route` is described as "manager or finance" (`:108`) while its events are `small`/`large`; the variable is never read. |
| C6 Code | 3 | Each trigger reads only its `watch` key (`triggers/purchase.ts:13-62`) and returns one event; handlers only call `ctx.form` with fixed ids (`handlers/main/purchase.ts:10-25`, idempotent); the one loop has a person in it, so unbounded is allowed; the only import is `@statewalker/fsm-process.core/triggers` (`triggers/purchase.ts:2`). |
| C7 Reproducible | 3 | Copies `a` and `b`: identical end event and printed route for all 11 paths (`diff` of the routes: none), 1 instance per run in both (no children), identical final root variables in every `snapshot.json` (`diff`: none), identical file counts per run. |
| C8 Effort | 3 | `LOG.md:12,15,17,32-34`: 2 standalone validates (the first, chart-only, with the expected P1s) + 1 inside check.sh, 1 check.sh run with 11/11 PASS, about 2 min 15 s, no dead end. (Log timestamps are slightly out of order, `LOG.md:8-9,18-19`.) |
| C9 Real agent | n/a | The process has no agent states. |

**Total: 24 / 24.**

## Expectations

- People's steps: requester form (item, reason, amountEur), manager decision (`approve`/`reject`/`sendBack` + `question`), finance approval, order number entry: all present (see C3).
- Decision from data: `amount > 1000` → `large` (Finance), else `small` (`triggers/purchase.ts:39-41`); `boundary-1000-ordered` shows 1000 € skipping Finance (route `… Manager > Route > Approved > Order`).
- Loop: the second `Request` visit shows the question: `logs/check/sendback-unchanged-twice.txt:28,51` "Your manager sent the request back with a question: "Which model?". …". The edited values are used (`sendback-edited-ordered` final `request.amountEur` 1350).
- Ends: ordered (both routes), rejected by manager, rejected by finance: all run.
- No agent, no sub-process: met (1 instance per run).
- Robustness path: met (`sendback-unchanged-twice`, unchanged resubmission accepted twice, ends `rejected`).

## Declines

Every form's decline is routed to `cancelled`: `Request` (`process.fsm.json:8`), `Manager` and `Finance` (`:57,62`, bubbling out through `Approval --cancelled--> ""` `:12`), `Order` (`:14`); one path per form, all PASS.

## Do the routes tell paths with the same end apart?

`route.mjs` checks a subsequence ("others may come between"), so a route only tells a path apart if no other branch's run also contains it. Checked against the actual routes of every other path with the same end:

| End | Path | Route given | Distinguishes? |
| --- | --- | --- | --- |
| ordered | `large-ordered` | Manager, Route, Finance, Approved, Order | yes |
| ordered | `sendback-edited-ordered` | Request, Manager, Request, Manager, … | yes |
| ordered | `small-ordered` | Request, Manager, Route, Approved, Order | **no**: also a subsequence of the large route; a bug sending 80 € to Finance would still PASS |
| ordered | `boundary-1000-ordered` | Manager, Route, Approved, Order | **no**, same reason: the boundary path cannot prove "no Finance" (the session says so, `LOG.md:24`) |
| rejected | `finance-rejected` | Manager, Route, Finance | yes |
| rejected | `sendback-unchanged-twice` | Manager, Request, Manager, Request, Manager | yes |
| rejected | `manager-rejected` | Request, Manager | **no**: contained in the finance-rejected route |
| cancelled | `finance-cancelled` | Finance | yes |
| cancelled | `order-cancelled` | Approved, Order | yes |
| cancelled | `manager-cancelled` | Manager | **no**: contained in finance- and order-cancelled |
| cancelled | `requester-cancelled` | Request | **no**: contained in every route |

Five of eleven routes cannot fail for a wrong branch. With the current tool no route can express "Finance not entered", so this is the tool's gap more than the session's (finding F1). The routes printed in the logs, which I read, are all the correct branches.

## Findings

**F1 (skill, high): a `route` cannot tell the shorter branch apart.** `scripts/route.mjs:22` matches the route as a subsequence, so the manager-only branch (small, boundary, manager-rejected, manager-cancelled, requester-cancelled) can never be told from the branch that adds Finance/Route/Order. Session: "FRICTION: `route` in a path file can only assert states that WERE entered, not that a state was NOT entered. The boundary path (1000 € → no Finance) cannot be checked by check.sh; I read the printed route … by hand." (`LOG.md:24`). Fix: in `scripts/route.mjs` add an optional `"absent": ["Finance"]` (states that must not be entered), or an `"exact": true` that compares the whole entered list; document it in `reference/testing.md:18` with the rule "give each path a route (and `absent`) that no other path with the same end satisfies", and make `check.sh` print a warning when one path's route is satisfied by another same-end path's printed route.

**F2 (skill, medium): `ctx.previousReason` across a composite exit is undocumented.** `reference/patterns.md:22` ("Sent back") shows only a sibling back-edge. Session: "FRICTION: patterns.md … is silent on whether that holds when the send-back event bubbles out of a composite (`Approval/Manager --sendBack--> Purchase/Request`). Did instead: also assign the question to a `question` variable" (`LOG.md:25`). I checked: with the fallback removed (`handlers/main/purchase.ts:11` → `ctx.previousReason` only) `sendback-unchanged-twice` still PASSes and shows the question twice, so the engine does carry it. Fix: add one sentence to `reference/patterns.md` "Sent back": "the reason reaches the target's next visit also when the event leaves a composite (`Approval/Manager --sendBack-->` bubbling to `Request`); no extra variable is needed".

**F3 (skill, medium): re-opening a form with the previous answer.** `reference/code.md` documents `ctx.form(id, { message, display })` only. Session: "FRICTION: 'answers the question by editing the request' — the skill (code.md) shows … overrides only; it is silent on pre-filling a `questions` form with the previous answer. Did instead: … the requester re-enters the whole request." (`LOG.md:23`). Fix: in `reference/code.md` say whether a form can be pre-filled (a `default`/`values` override, or schema `default`s from a variable) and, if not, give the pattern the session used (previous values quoted in the message) as the recommended one, in `reference/patterns.md` "Sent back".

**F4 (skill, low): `check.sh` cannot run from a copy.** `scripts/check.sh:10` finds `cli.mjs` at `$(dirname "$0")/../../../..`, so the copy the evaluation protocol asks for (`scratchpad/.../scripts/`) resolves to a wrong path and fails; I had to rewrite that line in my copy. Fix: let `check.sh` take the CLI from `$FSM_CLI` when set (fallback to the relative path), and mention it in the evaluator instructions.

**F5 (skill, low): one cancel path or one per form.** Session: "FRICTION (minor): testing.md 'One path per cancel end' vs. patterns.md 'every form can be declined' … unclear whether one path or four." (`LOG.md:26`). Fix: `reference/testing.md:22`: "one decline path per form (each with a route that names its state)", or say one per end is enough.

**F6 (skill, low): goal check has no command.** `LOG.md:27`. Fix: in `SKILL.md` step 3, say it is a manual check against `MAPPING.md` (or have `validate` list composites whose outcome no child names).

No engine or scenario findings: the CLI and validator behaved as documented, and the expectations were clear and fair.
