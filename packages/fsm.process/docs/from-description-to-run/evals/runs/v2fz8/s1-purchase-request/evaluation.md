# Evaluation: s1-purchase-request, Formalize v2

**Total 20 / 24.** C9: not applicable (the library has no agent state).

Paths are relative to the work folder `evals/runs/v2/s1-purchase-request/`. `chart` is `library/PurchaseRequest/process.fsm.json`. `jobs/` is the Formalize run's own record, `fzi/v2/s1-purchase-request/home/runs/f631f95b…/instances/root/jobs/`.

## How this was judged

- I did not rerun anything. The reruns were made beforehand, and I read their outputs: `s1-purchase-request/check-a.txt`, `check-b.txt` and each copy's `logs/check/`.
- One slip: I ran a single read-only `ls` before switching to file tools only, as the brief required. It changed nothing.
- Layout: the library is in `library/` (`processes/` resolves to the same files). `mapping.md` stands for `MAPPING.md` and `report.md` for `RESULT.md`. There is no `LOG.md`, as announced. `logs/shared/` is missing; the model, inventory and design are at the top level of the work folder instead.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `logs/check/validate.txt` holds only `valid: PurchaseRequest`, with no warning. The `MAPPING.md` lines come from the mapping lint, not from `validate`. |
| C2 | 2 | 5 of the 6 expected paths are covered and pass (83%). The robustness path is missing, and this library cannot pass it (below). |
| C3 | 2 | Every stage, person, decision, loop and end is present. One invented rule: a request resubmitted unchanged never goes back to the manager (`chart:213`). |
| C4 | 3 | People are `asks`, the amount decision is a rule, there is no invented agent or child, and every composite declares outputs its leaves write. |
| C5 | 2 | Descriptions, outcomes and event descriptions are sound. `mapping.md` has no Goals section tying each outcome to its producer and end; the lint says so. |
| C6 | 3 | Rule tables only, no program code. Rules within a table exclude each other. Every loop waits for a person. |
| C7 | 3 | Both copies have the same bundle hash (`73080581…`) and, on all 8 paths, the same route, visits, variables and `children: {}`. |
| C8 | 2 | 3 direct validate attempts, but one dead end: a 10-minute command killed by its timeout. |

### C2: paths

| Expected | Path file | Result (a / b) |
| --- | --- | --- |
| small, approved, ordered | `ordered-up-to-1000` | pass / pass |
| large, both approve, ordered | `ordered-above-1000` | pass / pass |
| manager rejects | `rejected-by-manager` | pass / pass |
| finance rejects | `rejected-by-finance` | pass / pass |
| send back, then approve | `requester-answers-late`, `sent-back-four-times` | pass / pass |
| send back twice with the same question, second resubmission unchanged, manager reached again | none | **not possible** |

`sent-back-four-times` repeats the question exactly, but alternates two different edits (640 and 1450 euros), so it never tries an unchanged resubmission. `requester-answers-late` does try one, and records the opposite of what is expected:

> `ManagerReview -sentBack-> AnswerQuestion -reask-> AnswerQuestion -reask-> AnswerQuestion -answered-> ManagerReview`

The first `reask` is a decline; the second is the unchanged request.

Two extra paths, `decisions-wait` and `order-waits-until-it-can-be-placed`, also pass.

**With the repository's current scripts** (`s1-purchase-request-repo-scripts/check-a.txt`) the check exits 1 before running any path:

- `routes: ok`: 14 pairs, 6 covering routes. The chart's wiring is confirmed.
- 5 `DECLINE` lines, one per form: a declined form is asked again without end. This is deliberate and recorded in `report.md:46`, but it goes against the skill's `reference/people.md`, "Declines", which sends a decline to an end.
- 1 `NO CASE` for `approvedAbove1000`. The rule itself works: four passing paths take that event. The generated cases never combine an approval with an amount above 1000, and the library gives no `processes/cases.json`.
- `paths-needed`: 5 crossings, all covered. It would keep 2 of the 8 paths.

So the newer check adds one real design question (declines) and one missing test case, but no broken route.

### C3: the invented rule

`chart:213` accepts an answer only if the item, the reason or the amount changed. The source says the requester "answers the question by editing the request, and then it goes back to the manager"; it does not say an unchanged form is refused. A requester whose request already answers the question must alter something to get out of the form, because a decline is asked again too.

The rule first appears in `WriteLibrary`, not in the design:

- `design/phases/ManagerApproval.json:97` calls `answered` "the only event of the state", and its `assumptions` are empty.
- `jobs/agent.WriteLibrary.1.json` returns it under `newAssumptions`: "a request submitted unchanged is asked again".
- The prompt of that step says "add no state, event, rule or end of your own".

It is disclosed in `report.md:48`, but the owner was never asked.

Smaller gap: `mapping.md:6` lists only the finance states for "above 1000 euros", while the decision is made by `ManagerReview`'s rules.

### C4: primitives and hierarchy

- `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` and `PlaceOrder` are forms with the right addressee roles. The manager sees the request, the requester sees the question with the form pre-filled, and finance sees the manager's decision.
- `ManagerApproval` is a real region: the review loop.
- `FillInRequest`, `FinanceApproval` and `OrderRequest` each wrap one leaf and repeat its outcome almost word for word. They are real phases, so no point is lost, but they add three states and no information.
- **Agent states: none**, so there is no tier or effort to list. `report.md:10` agrees (`promptWords: 0`).
- No run of the library has an agent job file, so there is no "Where this state sits" section to quote from it.

### C5: goals

The outcomes are checkable, for example "managerDecision is approve or reject" and "financeDecision is approve or reject". `ManagerReview`'s outcome ends with "an approval is told apart by amount: above 1000 euros, or not", which describes routing rather than a result.

### C8: effort

| Measure | Value |
| --- | --- |
| Wall time / expert's wait / machine time | 1672 s / 17 s / 1655 s (27.6 min) |
| Agent calls | 29, of which 8 rework |
| Direct validate attempts | 3 (`WriteLibrary` 1, `ValidateLibrary` 2) |
| Path check rounds (`ProveDataPaths`) | 3 |
| Cost | $5.32 |

- **A false fault caused 7 of the 8 rework calls.** `CheckCoverage` reported "No path shows: answer q2" (who orders). That answer only sets a form's addressee, which no path can show. The mend added "To the person or team responsible for ordering:" to the form text, plus a check for that same fixed text in one path. The pass from the send-back to the second `CheckCoverage` took 900 s, 54% of the machine time.
- **The dead end is inside that pass.** The second `ProveRules` took 769 s. Its hand-written driver played every sample through separate CLI processes and hit its limit (`Exit code 124`, `timeout 590`). A second try failed on a missing build; the third passed.
- **The eighth rework** was `ProveDataPaths`, which reported `pathsPassed` without the `pathRuns` its rule needs. The output is declared `required: false`, so nothing refused the answer earlier.

## Are the path checks telling?

Mostly. Each path has its own route or visit counts, and no `AMBIGUOUS` line was printed. Two checks tell nothing, because every path that reaches the order form would pass them:

- `ordered-up-to-1000`: `forms.order` "To the person or team responsible for ordering". This is the whole proof of q2.
- `order-waits-until-it-can-be-placed`: `forms.order` "leave this form open". Its `PlaceOrder: 3` visits are the real check.

The "waits" paths show a declined form being asked again, not time passing. `requester-answers-late` is misnamed for the same reason.

## Does the library honour the expert's answers?

All five are honoured; none was overridden.

| Question | Answer | In the library |
| --- | --- | --- |
| q1 | no limit on send-backs | no counter; four rounds run in `sent-back-four-times`. The suggested limit of 3 was correctly dropped. |
| q2 | a separate person or team orders | `PlaceOrder` has its own role, `whoever orders` |
| q3 | an approved request waits until it can be ordered | a declined order form is asked again (`PlaceOrder` 3 visits) |
| q4 | waits until the requester answers | no timer, no withdrawal. The "must change" rule narrows what counts as an answer, which the expert was not asked about. |
| q5 | no time limit for the manager or finance | no timer; both forms are asked again after a decline |

## Findings

There are no `FRICTION:` lines to quote, since there is no session log. The evidence is the engine record.

1. **skill, high: an unchanged resubmission is refused.** `reference/people.md` asks for "one path repeating a whole round exactly (same answers and question)", but never says such a resubmission must be accepted. Its "Asked until given" pattern invites the stricter rule.
   Fix: in `reference/people.md`, under "Asked until given", add: "A form sent back for editing is answered once it is submitted with its needed fields filled, changed or not; only blank or invalid text is asked again."
2. **skill, high: `WriteLibrary` can add behaviour as an "assumption".**
   Fix: in Formalize v2 `prompts/WriteLibrary.md`, state that a rule may not refuse an answer the design accepts, except for blank or invalid fields, and that a stricter condition goes back as a question for the owner.
3. **skill, high: coverage demands a path for answers no path can show.**
   Fix: in Formalize v2 `prompts/CheckCoverage.md` and `prompts/WritePaths.md`, let an answer that only sets a role, an addressee or wording be shown by naming the chart state that holds it. In `Formalize/process.fsm.json`, accept that on the `CheckCoverage` rules and send a pure path gap to `WritePaths`, not `WriteLibrary`.
4. **skill, high: `ProveRules` writes its own test driver on every visit.**
   Fix: in Formalize v2 `prompts/ProveRules.md`, use the skill's `check.sh --cases` and `processes/cases.json`, and skip tables unchanged since the last pass. This needs the current scripts; the frozen snapshot does not have them.
5. **skill, medium: the delivered mapping lacks what the skill's lint checks.** `mapping.md` has only `Step | States | Paths`, so the lint reports it missing, with all 18 chart keys absent and no Goals.
   Fix: in Formalize v2 `prompts/WriteReport.md`, write `MAPPING.md` in the shape of the skill's `example/MAPPING.md`, with a row per decision, person and end and a Goals section, then run `check.sh --mapping`. Update the file name in `CopyToTarget.md` and `process.fsm.json`.
6. **skill, medium: declines are asked again without end.** Expert answers cover the wait at four forms, but nobody was asked about the first one, where a requester who changes their mind cannot leave.
   Fix: in Formalize v2 `prompts/ModelProcess.md`, list "a person declines this form" as a gap for each form whose outcome the source does not give.
7. **engine, medium: a stale send-back reason reaches later states.** The second `WriteLibrary` and the second `ProveRules` were both told "A pass needs: pathRuns listing every path file; passed true for each", left over from `ProveDataPaths`. The real reason was only in the `fault` variable.
   Fix: clear the reason when a state is left by a normal event, or have `SendBackFault` set it from `fault.reason`.
8. **engine, low: the `NO CASE` for `approvedAbove1000` stops the current check although four paths take that event.**
   Fix: in the skill's `scripts/cases.mjs`, build the boundary cases of a compared variable together with each form answer the same rule reads, or report it as a warning when a path covers the event.
9. **skill, low: the export carries run leftovers** (`.home/` with its git objects, `.fsm-process/`). `CopyToTarget` took 127 s and 43,677 output tokens, the most of any step.
   Fix: in Formalize v2 `prompts/CopyToTarget.md`, copy only the source, model, design, library, paths, mapping, report and `logs/check/`.
10. **skill, low: single-leaf phases become composites.**
    Fix: in Formalize v2 `prompts/WriteLibrary.md`, write a phase with one state as that state.

## Top three changes to Formalize v2

1. **`Formalize/prompts/WriteLibrary.md`**: forbid rules stricter than the design (finding 2), and have `WritePaths.md` always include one round repeated exactly, form unchanged. Raises C2 and C3.
2. **`Formalize/prompts/CheckCoverage.md`** (with its rules in `Formalize/process.fsm.json`): stop asking for a path where the chart is the proof, and send path gaps to `WritePaths` (finding 3). Without the false fault this run would have had 1 rework call instead of 8 and no dead end. Raises C8.
3. **`Formalize/prompts/WriteReport.md`**: deliver a `MAPPING.md` with Goals that passes the skill's lint (finding 5). Raises C5.
