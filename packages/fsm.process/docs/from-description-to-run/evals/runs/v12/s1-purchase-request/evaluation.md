# Evaluation: s1-purchase-request, v12 (a Formalize export)

**Total: 15 / 24. C9: not applicable (no agent states).**

The chart is faithful to the source, and by reading its rules are sound. It has never been run. One data-scope warning (D5) on `FinanceApproval` stopped `check.sh` before the build, so the export has no `paths/` and proves no end. Formalize still ended `formalized` with `verified` true.

## What was rerun, and what was not

- I had no shell. The rerun was made for me on two fresh copies, with the frozen v12 scripts and CLI (commit 99553df8).
- `check-a.txt` and `check-b.txt` are the same:

  ```
  VALIDATE FAILED (logs/check/validate.txt):
  warning D5 PurchaseRequest PurchaseRequest/FinanceApproval: "FinanceApproval" groups states that share no cell (5 cross it): ungroup them, or group the states that share data
  exit 1
  ```

- `a/logs/check/validate.txt` and `b/logs/check/validate.txt` hold that warning, then `valid: PurchaseRequest`.
- `check.sh` exits at that point (frozen `check.sh:68-70`), so the rerun reached neither the build, the route and rule layers, nor any path. The "8/8 states reached, 2 ends witnessed, 363 cases" line comes from the run's own `logs/check/static.txt`. I did not reproduce it.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `valid: PurchaseRequest` with one warning, D5, on both copies: "warnings only". The build is unconfirmed: the check stops before it, and the export has no build output. |
| C2 | 0 | The export has no `paths/`. None of the six expected paths (five minimum, one robustness) has an answers file. `logs/check/summary.txt:6`: `paths: not generated (validate --strict fails: check.sh would not run the paths)`. |
| C3 | 3 | Every step, decision, person and loop of the source is in the chart, and both ends are the source's. Nothing in the process flow is invented: declined forms go to `rejected`, an end the source names, with the role kept in `rejectedBy`. No agent and no child process. |
| C4 | 2 | The primitives are right, but the only composite fails the data-scope rule. See "Primitives and hierarchy". |
| C5 | 3 | Descriptions are imperatives ("Fill in what to buy, why, and how much it costs in euros."). Outcomes are checkable ("The amount is compared with financeThresholdEur."). Event descriptions name one fact each. MAPPING.md's Goals ties the root's and the composite's outcomes to the states that produce them. |
| C6 | 3 | Tables only, no code files (6 table leaves, 13 rules), judged by reading. Each rule reads its own form or `vars.amountEur` and `params.financeThresholdEur`. `write` has one fixed path (`request.md`). No spawns, no counters. The only loop, `ManagerReview` to `AnswerQuestion`, has people in it. |
| C7 | 0 | No path ran, so no end, child count or final files can be compared. Both copies refuse in the same way, which does not show that runs reproduce. |
| C8 | 2 | `logs/metrics.json`: wall 288 s, expert wait 12 s, machine 276 s (4.6 min), 13 agent calls, 0 rework calls, $1.42. Validate, Check and Verify ran once each. Cast and States ran a second time to take in the answers. It is not a 3 because the run accepted a failing check and exported no path: a dead end left to the owner. |
| C9 | n/a | `logs/coverage.json`: `"agentStates": []`. |

C2 and C7 are 0 for one cause, the D5. They follow the scoring of `runs/v12/s4-code-review-skill`, which stopped the same way.

## Primitives and hierarchy (C4)

**Right:**

- The five people's steps are `asks` with an addressee.
- `AmountCheck` is a decision on data: `vars.amountEur > params.financeThresholdEur`, then `true` (`process.fsm.json:546,551`). Exactly 1000 euros goes to `Order`, as the source says.
- The threshold is a parameter with default 1000.
- `FinanceReview` offers only `approve` and `reject`.
- The requester sees the manager's question in the form's message (`:412`), and the fields are pre-filled from the last request (`:438-442`).

**Fault: `FinanceApproval` (`:468-635`).**

- It has one purpose, a description, an outcome, and an output (`rejectedBy`) that its leaf `FinanceReview` writes.
- It hides no data. `amountEur`, `item`, `reason`, `request.md` and `rejectedBy` all cross its border.
- `request.md` is one of those five without need: `AnswerQuestion`, `FinanceApproval`, `FinanceReview` and `Order` declare it as an input, and no rule or form text of theirs reads it.

**Agent states:** none, so there is no tier or effort to list. No job files exist under `.home`, so there is no "Where this state sits" section to quote.

## Expectations

| Expectation | In the chart | Run |
| --- | --- | --- |
| Requester form, three-way manager decision, finance decision, order number | yes | no |
| Above 1000 to finance, 1000 or less to ordering | yes | no |
| Send back, the requester sees the question, back to the manager | yes | no |
| Small request approved and ordered | yes | no |
| Large request approved by both and ordered | yes | no |
| Manager rejects | yes | no |
| Finance rejects | yes | no |
| Send back once, then approve | yes | no |
| Robustness: the same question twice, the second resubmission unchanged | should pass, by reading: `resubmitted` tests only that the item and reason are not blank (`:449`), never that something changed | no |
| No agent states, no child processes | yes | not applicable |

**Path checks:** there are no path files, so there is nothing to judge as distinct or vacuous, and no `AMBIGUOUS` line could appear.

## Expert answers

Both are honoured. None was overridden.

| Question | Answer | In the library |
| --- | --- | --- |
| `cast:who-orders` | a separate orderer (assumed) | role `orderer` on `Order`; listed as an assumption in RESULT.md |
| `states:decline-after:Order` | the same `rejected` end (fact) | `Order` `rejected` to the end, `rejectedBy` = "orderer" (`:127-130`, `:711-717`), not the form's default `notOrdered` |

## How the D5 got through

1. **Plan** wrote stage "4. finance approval" with `"shares": ["amountEur"]` (`model/plan.json:24` in the run's home). `FillRequest`, `ManagerReview`, `AnswerQuestion` and `Order` use `amountEur` too, so the stage shares nothing of its own. Plan.md defines `shares` as what "two or more of its states use". It does not say that no state outside the stage may use it.
2. **WritePhase** saw the fault and kept it. `logs/merge.json:13`: "`validate --strict` warns D5 on the `FinanceApproval` composite (advisory), which is kept because the plan lists it as a stage of two states." Its prompt says that a stage listed with `shares` is a composite.
3. **Validate** recorded the warning as "advisory, left for the owner" and sent nothing back.
4. **Check** treated the same warning as fatal, so no path was generated.
5. **Verify** recorded `paths: not generated` as one more advisory and set `verified: true`.

RESULT.md is honest about this. It opens with "**The static check counts 1 error and no path was run.**"

## Already changed in the repository since this run

Read in the current files, not run:

- `scripts/static.mjs:187-196` and `scripts/check.sh:90-94` let the paths run when validate gives only warnings.
- `Detail/triggers/detail.ts` (`innerD5`) and `scopeRouting` in `Formalize/triggers/formalize.ts` send a D5 inside a phase back to Detail.
- `Verify` needs a passing path for every end before it sets `verified`.

Two causes remain: Plan.md's meaning of `shares`, and WritePhase.md's rule that such a stage is a composite. The validator's newer D5 rule (`src/definitions/scopes.ts:878-903`) should still warn here: one declared output against four crossing cells.

## Findings

There are no `FRICTION:` lines, since the export has no `LOG.md`. The WritePhase note quoted above is the nearest record.

1. **skill, high: one warning was advisory in Formalize and fatal in the check.** It cost every path. **Fix:** keep the current gate in `scripts/static.mjs` and `scripts/check.sh` (errors only), and add a test library with a single D5 whose paths must still run.
2. **skill, high: `verified` with no path run.** **Fix:** keep the v1.3 rule in `formalize/processes/Formalize/triggers/formalize.ts` (`Verify`), and rerun s1 on it.
3. **skill, high: Plan names a widely used variable as shared by a stage.** **Fix:** in `formalize/processes/Formalize/prompts/Plan.md`, define `shares` as the cells two or more of the stage's states use and no state outside it uses. Use this case as the example: `amountEur` is not shared by finance approval.
4. **skill, medium: WritePhase.md contradicts itself.** Line 77 says a stage with `shares` is a composite, then asks for the D5 test. Line 82 still says a warning inside the phase may go to RESULT.md, while the check now sends it back. **Fix:** in `formalize/processes/Detail/prompts/WritePhase.md`, say that the D5 test wins over the plan's stage, and remove the old sentence from line 82.
5. **skill, low: inputs declared and never read.** Four states declare `request.md`, and nothing in them uses it. **Fix:** have WritePhase.md declare a file as a form state's input only when a rule or form text reads it, or the person is meant to open it.

## Top three changes to Formalize

1. **`formalize/processes/Formalize/prompts/Plan.md`, with a check of the plan in `Formalize/triggers/formalize.ts`:** `shares` holds only cells no state outside the stage uses. This stops the fault where it starts. Not done yet.
2. **`formalize/processes/Detail/prompts/WritePhase.md`:** the D5 test decides whether a stage is a composite, whatever the plan lists. The trigger now sends the fault back, but the prompt still invites it, at the cost of a round.
3. **`formalize/processes/Formalize/triggers/formalize.ts` (`Verify`):** no `verified` without a passing path per end. Already in v1.3. In this run it would have forced a fix or ended `unverified`.

With the composite flattened, C1 and C4 could reach 3, and C2 and C7 could be scored on real runs.
