# Evaluation: fz1 / s1-purchase-request (Formalize HFSM export)

Evaluator reruns are in `/tmp/claude-0/s/095379950585/scratchpad/eval-fz1/s1-purchase-request/`. The scripts are a frozen copy of `.claude/skills/fsm-process-from-description/scripts`, run with `FSM_CLI=…/packages/fsm.process/scripts/cli.mjs`. Copies `a` and `b` of the work folder were each checked with `check.sh <copy>`. Copy `c` holds the robustness path I added.

**Scores:** C1 3 · C2 2 · C3 3 · C4 3 · C5 2 · C6 3 · C7 3 · C8 2. **Total 21/24.** C9 n/a: the process has no agent state.

## Scores and evidence

**C1 Valid and built: 3.** On both copies `check.sh` printed `validate: ok; build: ok`, and `logs/check/validate.txt` holds `valid: PurchaseRequest` with no warnings. The exported `logs/validate.txt` has seven `P1 … has no trigger` errors. These date from the chart-only run, before the triggers file existed, so they do not count.

**C2 Every path runs: 2.** All 16 paths `PASS` on both copies, and every end and loop has a path:

| Expected path | Path file | Result |
| --- | --- | --- |
| small, approved and ordered | `ordered-within-limit` | PASS (ordered) |
| large, approved by both and ordered | `ordered-above-limit` | PASS (ordered) |
| manager rejects | `manager-rejects` | PASS (rejected) |
| finance rejects | `finance-rejects` | PASS (rejected) |
| sent back once, then approved | `sendback-once` | PASS (ordered) |

The robustness path from `expectations.md` is **missing**: sent back twice with the same question, the request resubmitted unchanged the second time. `sendback-twice.json` uses two different questions ("Who will use it?", "Can it be rented instead?") and changes the request each time. I wrote that path (`c/paths/robust-same-question.json`: "Which model?" twice, second edit identical, then approve) and it ran `PASS robust-same-question (ordered)`; the manager's third form carried "the requester did not change the request". So the behaviour is right, but the session never ran it. Covered: 5 of 6 expected paths, at least ¾, so 2.

**Path checks.** check.sh printed no `AMBIGUOUS` lines. Each path's `route` pins its distinguishing transition. The declines use `!X:other` negations. The threshold paths pin `CheckAmount:withinLimit` / `aboveLimit` at 1000 and 1000.01, and `threshold-parameter` sets `params`. The `vars` checks such as `managerDecision: approved` in `finance-declines` and `orderer-declines` are shared by more than one path, but the routes tell them apart. Nothing checks the text of `status` (RESULT.md "Untested" says so). `sendback-bound` (1000 rounds) adds nothing a two-round path does not show: it covers a bound the chart does not have, and it takes about 100 s of the 142 s check (file times 03:58:02 to 03:59:44).

**C3 Fidelity: 3.** Every source sentence maps to a state (MAPPING.md "Stages"): FillInRequest, ManagerReview with three outcomes, the AnswerQuestion loop, CheckAmount (strict "above"), FinanceReview with no send-back, and OrderRequest with the order number. Both of the source's ends are there. Nothing is invented:
- The `orderer` role was asked (cast:who-orders) and answered.
- The declined forms all go to `rejected`, an end the source names.
- `Rejected` is the shared end's check state.
- The threshold parameter defaults to 1000.
- No agent and no child process (no scope creep).

**C4 Right primitives: 3.** The four people's steps are `asks`: three `questions` forms and the finance `approval`. The amount decision is a trigger on `var:amountEuros`/`var:financeThresholdEuros`. There are no waits, children or agents, and none are needed. The edit form opens pre-filled with the request (`handlers/main/purchase-request.ts:35-41`) and shows the question. The reviewers' forms show the request (handlers :19-51).

**C5 Goals and events: 2.** Descriptions are imperatives, events name one fact each, and MAPPING.md "Goals" ties both root outcomes to the leaves. Gaps:
- `aboveLimit` / `withinLimit` say "1000 euros" whatever `financeThresholdEuros` is (`process.fsm.json:267-268`).
- AnswerQuestion's outcome "request differs from the version sent back" (:173) does not hold on the robustness route. The trigger only adds a note (triggers :31-32), and MAPPING.md admits the fact is "flagged, not enforced".

**C6 Code: 3.** Each trigger reads only its `watch` keys and returns one event. The handlers only open forms ("change nothing", handlers :2). There are no counters and no spawn keys. Only `@statewalker/fsm.process/triggers` is imported. The only loop runs through people, so it needs no bound. One questionable choice: a blank order number throws (triggers :91), so the run ends `failed` and the orderer cannot correct it (documented in RESULT.md).

**C7 Reproducible: 3.** `a` and `b` gave identical `summary.txt` (`diff`: same). The `vars:` lines of all 16 path outputs are identical, `sendback-bound` has 2003 form lines in both, and there are no children.

**C8 Effort: 2.** From `logs/formalize-history.txt`, 03:43:08 to 03:56:36, **13 min 28 s**.
- There were three question rounds through Analyse/Gaps, two of them asking the outside expert.
- **Five send-backs by stage checks (reworks):** States root.4 (a question lacking a field), root.8 and root.12 ("loop I9 has no bound", twice, *after* the expert said no limit), root.12 again (a question lacking a field), and Code root.13 ("written names out/logs/validate.txt, outside out/processe…").
- Build passed first time, and Verify took one round (`verified`).
- Chart's and Code's own validate calls cannot be counted, because the history cuts each record at about 200 characters.
- The bound reworks are a dead end the library made for itself: they worked against the owner's answer.

**C9: n/a.** There is no agent state, so no real-agent path applies (RESULT.md "Next step" agrees).

## Agent calls per stage

There are 25 agent records (`agent` lines in the history):

| Stage | Agent calls |
| --- | --- |
| Intake | 1 |
| Inventory | 1 |
| Cast | 3 (one per round) |
| Data | 3 |
| Outside | 3 |
| States | 7 (2 + 2 + 3) |
| Events | 1 |
| Chart | 1 |
| Code | 2 |
| Paths | 1 |
| Verify | 1 |
| Report | 1 |

The outside expert answered two OwnerForm rounds as a separate agent, not counted here.

## Questions and answers

There is no `model/answers.json` in the export. The answers below are from `logs/s1-r*-answers.json` and RESULT.md.

| id | Question | Answer (kind) |
| --- | --- | --- |
| cast:who-orders | Who orders and records the order number? | A separate orderer role (assume) |
| Q1 | How many send-backs? (asked as "5 rounds are assumed") | **No limit**, "Do not add a round limit" (fact) |
| Q2 | Who does Order? (a duplicate of cast:who-orders) | The same: a separate orderer (assume) |
| gap:idle-role:finance | No state names finance: does it take part? | Yes: finance approves or rejects above 1000 euros (fact) |

**Is the "no limit" answer honoured?** In the chart, yes: there is no counter or guard, only `["AnswerQuestion","answered","ManagerReview"]`, and MAPPING.md's Loops row says "none". In the model, no. The States check (`formalize/processes/States/triggers/states.ts:83`) refused a loop without a whole-number bound, so the model carries `bound: 1000` and Paths wrote a 1000-round `sendback-bound` path to "reach" it. The library still adds a bound. It is not enforced at run time, but it costs two reworks and the slowest path.

## Did a stage check catch an error that skill sessions made?

None of the known skill-session errors on s1 were caught by a Formalize stage check:
- forms that do not show the request (i14): here the forms show the request anyway;
- a robustness repeat that is not exact (i12): here it is missing outright, and no check noticed;
- a decline that leaves the run waiting (i2).

The checks that fired caught Formalize's own slips:
- malformed questions;
- a file written outside `out/processes`;
- a round-2 model with no state for finance (idle-role gap). This one was routed to the owner as a question, with "drop it" as the default, rather than sent back to States.

The bound check fired *against* a correct model.

## Findings

1. **skill, high: loop bound forced against the owner's answer.**
   - `States/triggers/states.ts:83` requires a bound on every loop, and `ListStates.md:42/51/70` and `WritePaths.md:36/58/62` follow it.
   - This caused two reworks after the expert answered "No limit", a fake model bound of 1000, and a 1000-round path that takes about 100 s.
   - Fix: allow `bound: null` for a loop through a person, or one that answers.json settles. Drop `loop:<item>:bound` coverage for such loops. Stop pre-assuming "5 rounds" in Q1's text.
2. **skill, medium: robustness repeat path not written.**
   - `WritePaths.md` item 2 asks only for "looping twice".
   - Fix: add a repeat path for a loop through a person (same question, unchanged resubmission, `visits` pinned, a `forms` check on the reviewer's next form), with a `loop:<item>:repeat` cover the Paths check requires.
3. **skill, medium: idle-role gap defaults to dropping the role.**
   - The default "drop it" (`Formalize/handlers/main/formalize.ts:113`) nearly removed finance; only the expert's answer kept it.
   - Fix: when an inventory step names the role, send States back. Never default to dropping.
4. **skill, low:** Q2 duplicates cast:who-orders. Merge questions with the same subject.
5. **skill, low:** Verify runs before Report writes MAPPING.md, so the exported summary holds stale `MAPPING.md` lines. Report trusts an agent-written `logs/mapping.txt`; it should run `check.sh --mapping` itself. My rerun: the lint is clean.
6. **engine, low:** The history truncates records, and `model/` is not exported, so validate counts and the per-round models cannot be audited.
7. **skill, low:** Event descriptions hard-code the parameter's default (1000). AnswerQuestion's outcome is not enforced. A blank order number fails the run instead of asking again.

There are no `FRICTION:` lines to quote: the run has no LOG.md, and the history above stands in for it.
