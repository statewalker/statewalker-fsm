# Evaluation: i17 / s1-purchase-request (skill v19)

Rerun by the evaluator on two copies (`$SCRATCH/eval-i17/s1-purchase-request/{a,b}`) with a frozen copy of `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

```
validate: ok; build: ok            (both copies; validate.txt: "valid: PurchaseRequest", no warnings)
PASS blank-then-declined (rejected)   PASS exactly-1000 (ordered)
PASS large-ordered (ordered)          PASS manager-rejects (rejected)
PASS orderer-declines (rejected)      PASS requester-withdraws (rejected)
PASS sendback-twice-finance-rejects (rejected)   PASS small-ordered (ordered)
check.sh --mapping a  ->  MAPPING.md: ok
```

No `AMBIGUOUS` line, no `MAPPING.md` line. The 8 traces have the same md5 in copies a and b.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt`: `valid: PurchaseRequest`, no warnings; `validate: ok; build: ok` on both copies. |
| C2 | 3 | Every expected path is covered and passes: small ordered (`small-ordered`), large ordered by both (`large-ordered`), manager rejects (`manager-rejects`), finance rejects and send-back then approve (`sendback-twice-finance-rejects`: route `ManagerReview:sendBack … ManagerReview:approve, Amount:above, Finance:rejected`), robustness (same path: request #2 resubmitted unchanged after the same question, `visits.ManagerReview: 3`). Extras: boundary `exactly-1000`, requester's and orderer's declines, blank answers. No path sends back and then reaches `ordered`, but each half is shown. |
| C3 | 3 | MAPPING.md:9-17 covers every sentence; chart has `Request`, `ManagerReview` (3 outcomes), `Amount` (> 1000), `Finance` (approve/reject only, process.fsm.json:61-68), `Order`, ends `ordered`/`rejected`. Nothing invented beyond what the skill prescribes (blank re-asks, decline routes per people.md "Declines"); `orderer` is marked `(assumed)` (MAPPING.md:44, RESULT.md). No agent, no child. |
| C4 | 3 | People are `asks` (questions forms, finance an `approval`); the amount is a data decision (`Amount` trigger, triggers:216-219); send-back is a transition back across the composite's exit with `facts.reason` (triggers:210, process.fsm.json:11); no timers or children needed. |
| C5 | 2 | Descriptions are imperatives, events name their sender and one fact; the reject/decline shared event is worded by the shared fact ("The manager did not approve the request.", fsm.json:79), as chart.md asks. Gaps: `ManagerReview`'s and `Finance`'s outcomes ("managerDecision is approve, reject or sendBack", fsm.json:75, 118) are false on the decline route (the trigger sets only `status`); `Amount`'s outcome says `route` reads "manager" when no finance is needed (fsm.json:106, triggers:218), but that branch goes to ordering, not to the manager; `Request.unusable` "an item or a reason of spaces only" is one fact (a blank field) phrased with "or". Goals (MAPPING.md:47-52) name a child for every fact. |
| C6 | 3 | Triggers read only their `watch` keys, return one event each; handlers set values only, no spawns; only `@statewalker/fsm.process/triggers` imported (triggers:2); the loops all go through a person. (Minor: after a send-back, a blank resubmission re-asks with only the note, since `previousReason` is cleared by the `unusable` step and the handler does not fall back to the assigned `question` variable, handlers:253-258; code.md "Reasons between visits" already says to read an assigned variable there. Not tested by any path.) |
| C7 | 3 | Both copies: same 8 PASS lines; `*.trace.json` byte-identical (md5 equal for every path); no children, no files. |
| C8 | 3 | LOG.md:13,15: 2 direct validate runs (the first the expected P1-only run), 2 full check.sh, 2 `--mapping`; ~4 min wall time (LOG.md:35); no dead end (the only rerun removed an empty `files: {}`, LOG.md:18). |
| C9 | n/a | No agent states (RESULT.md: "none: no agent states"). |

Total: 23 / 24.

## Path checks

Each path pins what makes it distinct: the four `rejected` paths differ by `vars.status` (`declined`, `managerRejected`, `cancelled`, `withdrawn`, `financeRejected`), the three `ordered` paths by `Finance:approve` (large), `vars.request.amountEur: 1000` + `!Finance` (boundary) and `orderNumber`. The loop paths pin `visits` and the forms that carry the note or question (`request#2` holds the question and `Laptop` pre-filled, `request#1` does not; `order#1` without the note, `order#2/#3` with it). `forms.review` / `forms.finance` pin that approvers see the request. No vacuous check found; `small-ordered`'s `visits.Request: 1` is weak but the route's `!Finance` already distinguishes it.

## Cast

`MAPPING.md` has a `Cast` (lines 37-45) with every role the source names or implies: requester, manager, finance, orderer (`assumed`, "whoever orders"), and `(decision, check)` for `Amount`/`Approved`. Each state's participants and each event's sender are listed; the chart's `roles` match (root lists all four, fsm.json:3), and it names roles, never people. Every form's `addressee.roles` is the role whose answer ends the state (`requester`, `manager`, `finance`, `orderer`). Event descriptions name the sender. No `failed`/`timedOut` is routed, correctly (no agent, child or timeout). The one gap: the requester is the one starting the run, which is said in the Stages table (MAPPING.md:9) but not marked in the Cast (no `initiator`/starts-the-run note there). The cast rules cost little: one minor FRICTION (the "whoever orders" wording, LOG.md:28).

## Findings

1. **skill, high**: SKILL.md step 3's "done when" requires `check.sh --mapping` to print `MAPPING.md: ok`, but `mapping.mjs` reports `no path file paths/<p>.json` for every row naming a path, and testing.md/people.md ask rows to name paths that are only written in step 5. Step 3 cannot be done as ordered (logs/02-mapping.txt: 12 such lines). Session: "FRICTION: Step 3's "done when" requires `check.sh --mapping` to print `MAPPING.md: ok`, but the lint also checks that every MAPPING row naming a path has its path file … So step 3 cannot be done as ordered." Fix: in `scripts/mapping.mjs`, under `--mapping`, report a missing path file only when `paths/` already has files (or add `--no-paths`), and in SKILL.md step 3 say "(rows naming paths not yet written are reported as `no path file`; they must be gone by step 5)".
2. **skill, medium**: the shared-end rule leaves the event name and the `status` values open. chart.md "Ends" says causes "share it, `status` naming the cause" and people.md "Declines" says "the same value for that cause in every form", while `Talk` names its decline event `decline`. The session had to decide whether the shared event is the end's word (`rejected`) or the act's, and whether a requester's and an orderer's decline get their own status (`withdrawn`, `cancelled`) or the shared `declined`. Session: "FRICTION: … The skill doesn't say whether the shared end event should be named after the source's end ("rejected") or the act ("decline")." and "a withdrawn request ends `rejected` with `status: withdrawn`, which reads oddly". Fix: in chart.md "Ends" add "every leaf into a shared end returns the end's event (`rejected`), its description the leaf's own fact"; in people.md "Declines" replace "the same value for that cause in every form" with "one value per cause: an approver's decline `declined`, the starter's `withdrawn`, a later step's `cancelled`", matching what Talk does.
3. **skill, low**: SKILL.md "Branches" lists "is whoever answered earlier" for people.md, which the session confused with an unnamed actor ("whoever orders"). Session: "FRICTION (minor): … "whoever orders" sounds like people.md's "whoever answered earlier" but isn't the same thing". Fix: in SKILL.md step 1's Cast bullet add "an actor the source leaves unnamed ("whoever orders") is an assumed role named by the act (`orderer`); `answeredBy` is only for a step addressed to the person who answered an earlier one", and mark the role starting the run as such in the Cast.
4. **skill, low**: the count of validate runs for RESULT.md is unclear (session: "FRICTION (minor): … check.sh runs `validate` itself, so "number of validate runs" is unclear"). Fix: SKILL.md step 6: "the number of direct `validate` runs and of `check.sh` runs (validate inside check.sh is not counted)", as criteria.md C8 already reads it.
5. **session, low**: leaf outcomes of `ManagerReview`/`Finance` false on decline; `route: "manager"` misnamed; the question is lost on a blank resubmission after a send-back (see C5, C6).
