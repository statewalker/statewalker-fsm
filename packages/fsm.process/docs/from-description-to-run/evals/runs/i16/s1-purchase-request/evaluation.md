# Evaluation: s1-purchase-request, iteration 16

Evaluator rerun: scripts frozen to `/tmp/claude-0/s/095379950585/scratchpad/eval-i16/s1-purchase-request/scripts`, two copies `a` and `b` (their `.home/` and `logs/check/` removed first), `check.sh` run on each in turn with `FSM_CLI` set.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: PurchaseRequest`, no warnings; `check.sh` on both copies → `validate: ok; build: ok`. |
| C2 | 3 | 11/11 PASS on both copies. Every expected path is covered: small ordered (`small-ordered`), large ordered (`large-ordered`), manager rejects (`manager-rejects`), finance rejects (`finance-rejects`), send-back then approve plus the robustness path (`sendback-twice`: same question twice, rounds 2 and 3 identical answers, `visits Manager: 3`, trace line 96). Extra: blank re-asks, the 1000 boundary, four decline paths. |
| C3 | 3 | Every stage of the source has a row (`MAPPING.md:9-15`) and a state; the data decision `Amount` (`>` limit, 1000 exactly goes to ordering, `at-limit-blank-order`); finance has no send-back (`approval` form); the unnamed orderer is the assumed role `purchaser` (`MAPPING.md:25`, `RESULT.md:38`), as people.md prescribes. No agent, child or wait invented. Declines go to the source's one non-success end `rejected` with `status` (allowed by the rubric). Cast complete (see below). |
| C4 | 3 | People are `asks` (`questions` with schema for request/review/order, `approval` for finance), the amount decision is a handler-less trigger with exhaustive events, the send-back loop is a transition back with `facts.reason` (`triggers/purchase-request.ts:24-25`) shown in the reopened, pre-filled form (`handlers/main/purchase-request.ts:12-17`). No agent, child or timer, none needed. |
| C5 | 2 | Descriptions are imperatives, outcomes checkable (`Amount` names value and threshold), each event names its sender. Gap: three event descriptions fold two facts with "or": `Manager.rejected` "The manager rejected the request or declined the form.", `Finance.rejected` likewise, and the root/state outcomes are fine. SKILL.md step 3 asks for the shared fact ("a reject and a decline folded: the fact they share"), as the example does ("The chair did not accept the proposal."). Also the chart's `Finance` message and `Amount` description hard-code "1000 euros" while the limit is the parameter `financeLimitEur` (the handler overrides the message, so it does not show at run time). |
| C6 | 3 | Each trigger reads only its `watch` keys (`Amount` watches and reads `var:request`, `var:financeLimitEur`), returns one event or `undefined`; handlers only open forms (idempotent); every loop has a person in it (unbounded, the source names no limit; leavable by declining); only `@statewalker/fsm.process/triggers` is imported. |
| C7 | 3 | Copies `a` and `b`: same 11 results, identical `route:`/`visits:`/`children:`/`vars:` lines for every path (diffed). No files or children in this process. |
| C8 | 3 | `LOG.md`: 4 direct validates, of which 01 is the step-2 chart-only run (P1 ×5, expected) → 3 counted; 2 `check.sh` runs, both 11/11; no dead end; about 5 minutes wall time (`LOG.md:5`→`:31`). |
| C9 | n/a | No agent states. `RESULT.md:25` says so correctly. |

Total: 23 / 24.

## Expectations

- People's steps: requester form with item, reason, amount (`process.fsm.json` `Request.asks.request`), manager choice of 3 (`review.decision` enum approve/reject/sendBack + `question`), finance approve/reject (`approval`), order number entry (`Order`). Met.
- Data decision `amount > 1000` → finance, ≤ 1000 → ordering: `Amount` trigger; `at-limit-blank-order` pins 1000 → `!Finance`. Met.
- Loop manager send-back → requester sees the question → manager: `sendback-twice` `forms` `request#2`/`request#3` contain the question; met.
- Ends ordered (small and large), rejected by manager, rejected by finance: all present and run.
- No agent or child: met.
- Robustness (two identical send-backs, second resubmission unchanged): `sendback-twice` answers 3 and 5 identical, Manager reached a third time and the run ends `ordered`. Met.

## Path checks

Each path pins what makes it distinct: `!Finance` vs `Amount:aboveLimit`, `visits` on looping states, `vars.status` separating reject/decline/withdraw on the `rejected` end, the deciding state's event in `route` (`Manager:rejected` vs `Finance:rejected`). No `AMBIGUOUS` line. Weak spots, none fatal:
- `purchaser-declines` has `"files": {}`: an empty check, tells nothing.
- `large-ordered` `forms.finance` includes "The manager approved", which the chart's own message holds (testing.md: a forms text the chart's message does not hold); `Laptop` and `1800` carry the check.
- `at-limit-blank-order` `vars.route: "order"` is held by every within-limit path; the path is separated by `visits.Order: 3` and the boundary amount.
- No path re-asks the request after a send-back with a blank item: the re-ask would show the note and lose the manager's question (`Request` handler uses `previousReason`, absent after `unusable`). Not required by the source; noted.

## Cast

`MAPPING.md:64-74` has a `Cast`: requester, manager, finance, purchaser (assumed), and the `(decision)` `Amount`, each with its states and the events it sends; the root lists all four roles (`process.fsm.json` `roles`). The chart names roles only. Each form's `addressee.roles` is the role whose answer ends the state (requester, manager, finance, purchaser). Every event description names its sender ("The requester…", "The amount read…", "The purchaser…"). No engine failures (`failed`, `timedOut`) are routed or declared, correctly for a process without agent, child or timer. Cost: three of the session's five `FRICTION:` lines concern declines and senders (`LOG.md:13-15`), but they cost no attempt: the session decided and moved on in seconds; the only visible effect is the "or declined" event wording (C5).

## Findings

1. **skill, medium**: people.md "Declines" says a decline goes to the source's non-success end "never one another pattern added … with `status: "withdrawn"`", but the example the skill points to gives the speaker's decline its own `withdrawn` end (`example/processes/Talk/process.fsm.json:10,21`) though its source names no withdrawal. The session saw the conflict: "FRICTION: people.md "Declines" says a decline goes "to the source's non-success end … with status withdrawn, even when that end names an act nobody did", but an end is an event leaving the root, and chart.md/the example give the speaker's decline its own `withdrawn` end. Unclear whether a decline must reuse the end's event name." (`LOG.md:13`). Fix: make the example follow the rule (speaker's decline returns `decline` with `status: "withdrawn"`), or state in people.md when a decline earns its own end, and say explicitly that "goes to the end" means "returns that end's event", including for a step after approval (`LOG.md:14`: "do not say what to do with a decline of the step *after* approval").
2. **skill, low**: the Cast rule "What two roles can send is two events, even to one target" (SKILL.md step 1) reads as forbidding one event name in two states, while the example uses `decline` from both `Chair` and `Committee`. Session: "FRICTION: Cast rule "What two roles can send is two events, even to one target" vs the example, where `decline` is sent by both chair and committee (different states). Read it as per state" (`LOG.md:15`). Fix: in SKILL.md step 1 write "within one state, what two roles can send is two events; leaves of different roles may reuse an event name".
3. **skill, low**: the session folded reject and decline into "The manager rejected the request or declined the form." although SKILL.md step 3 asks for the shared fact. Fix: in reference/chart.md's event-description bullet add the example "a reject and its decline share one event, described by the fact they share: 'The chair did not accept the proposal.', never 'rejected or declined'". Related (testing.md): the session asked whether one path may serve the three loop rules (`LOG.md:21`); testing.md "Paths to write" already says "one path serving several rules where it shows each": move that sentence next to the loop rules in people.md "Paths".
