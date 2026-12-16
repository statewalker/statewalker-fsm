# Evaluation: i10 / s1-purchase-request

Evaluator: a fresh-context sub-agent. Everything below was rerun on copies with a frozen copy of the skill's scripts
(`/tmp/claude-0/s/095379950585/scratchpad/eval-i10/s1-purchase-request/{scripts,a,b,c}`,
`FSM_CLI=packages/fsm.process/scripts/cli.mjs`). Nothing in `RESULT.md` was taken on trust.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` and `check.sh b`: `validate: ok; build: ok`; `a/logs/check/validate.txt` is the single line `valid: PurchaseRequest` (no warning, no error). |
| C2 | 3 | 15/15 `PASS` on both copies (`a.out`, `b.out`). Every expected path is there: small ordered (`ordered-small`), large ordered (`ordered-large`), manager rejects (`manager-rejects`), finance rejects (`finance-rejects`), send back once then approve (`sendback-to-finance`: 800 → 1200, then finance), robustness (`sendback-same-twice`: same question twice, unchanged resubmission, ends `rejected` as decided). Extra probe of mine (`c/paths/probe-same-then-approve.json`: two identical send-backs, unchanged resubmissions, then approve) also `PASS (ordered)` with `Amount:withinLimit` taken, so `Amount` fires on an unchanged `request`. |
| C3 | 3 | `MAPPING.md` rows 0-6 cover every sentence of `source.md` (requester form with item/reason/amount; manager approve/reject/send back with question; edit-and-return loop; > 1000 → finance after the manager; finance approve/reject only; order number recorded; ends ordered/rejected). Chart matches the mapping (`process.fsm.json:5-16, 67-78`). Additions are all permitted: declines routed to the source's not-success end `rejected` with `status`/`rejectedBy` telling them apart (`Withdrawn`, `notOrdered`), asked-until-given re-asks for blank text / a send-back without a question (grounded in "fills in" and "with a question"), the `Approved` pass-through. No agent, no child process (the expectation's scope-creep check holds). |
| C4 | 3 | People are `asks` (`request`, `review`, `finance` as kind `approval`, `order`); the amount decision is a data trigger on `var:request` (`triggers/purchase-request.ts:47-53`); no waits, no parallel work, no agents in the source, and none in the chart. The ordering system is treated as a person acting outside the run (MAPPING "Outside resources"), no fake. |
| C5 | 3 | Descriptions are imperatives, outcomes name checkable variables (`process.fsm.json:22, 83, 119, 130, 162`); `Approval`'s outcome is produced by Manager/Amount/Finance/Approved (MAPPING "Goals"). Nits only: `Amount`'s `route` value `"manager"` for "no finance needed" is a misleading name (`:119, 125`); `Manager`'s `rejected` event folds "rejected" and "declined the form" (`:87`), told apart by `managerDecision`, which the skill allows. |
| C6 | 3 | Each trigger reads only its `watch` key (`Amount` watches and reads `var:request`; `Withdrawn`/`Approved` watch `state:visit` and read nothing); one event per call; handlers only open forms (no spawns, no counters); no loop without a person; only `@statewalker/fsm.process/triggers` is imported (`triggers/purchase-request.ts:3`). Per-visit variables are cleared when the loop moves on (`question: ""`, `reviewNote: ""`, `note: ""`, `orderNote: ""`), as code.md:128 asks. |
| C7 | 3 | Copies `a` and `b` run one after the other: all 15 `*.trace.json` files are byte-identical (`cmp`), the same ends, no children, no files. The `.txt` logs differ only in the run ids. |
| C8 | 3 | `LOG.md`: 2 validate attempts (the first the expected P1-only one), 1 `check.sh` run, all PASS, no dead end, about 4 minutes wall time. |
| C9 | n/a | No agent states (correct for this scenario). |

**Total: 24 / 24.**

## The path checks themselves

- Every path pins what makes it distinct: `route` (with `!State` negatives such as `!Finance`, `!Amount`, `!Order`), `visits` for looping paths (`sendback-same-twice`: Request 3, Manager 3), `vars` telling the same-end paths apart (`rejectedBy`, `managerDecision: "reject"` vs `"declined"`, `financeDecision`, `status: "withdrawn"` vs `"notOrdered"`), and `forms` for what a person must see (the question on `request#2/#3`, the re-ask notes). No `AMBIGUOUS` line in either run.
- The checks bite: a mutant of `ordered-small` expecting `orderNumber: "PO-1002"` fails with `vars orderNumber: "PO-1001", expected "PO-1002"` (`c/logs/check/mutant.txt`).
- Gaps (minor): no path pins what the manager sees on a re-review (`review#2` shows only the current request, not the question that was asked nor that it is a resubmission; see `sendback-same-twice.txt`), and `sendback-to-finance` does not pin `finance#1` showing the edited amount. `ordered-small` has no `forms` check (its route alone distinguishes it, so it is not vacuous).

## Expectations

| Expectation | Met | Evidence |
| --- | --- | --- |
| Requester form (item, reason, amount) | yes | `process.fsm.json:35-48` |
| Manager decision, 3 outcomes | yes | `:101-113`, trigger `:31-44` |
| Finance approve/reject only | yes | kind `approval`, `:143-149` |
| Order number entry | yes | `:177-188` |
| amount > 1000 → finance, ≤ 1000 → order | yes | `Amount` trigger; `boundary-1000` (1000 → withinLimit), `ordered-large` (1500.5 → overLimit) |
| Send-back loop with the question shown | yes | `sendback-to-finance` pins `request#2` containing the question |
| Ends: ordered (small and large), rejected by manager, by finance | yes | the 4 paths above |
| Minimum paths | yes | all 5, PASS twice |
| No agent, no child | yes | chart |
| Robustness: twice the same question, unchanged resubmission | yes | `sendback-same-twice` PASS (and my approve variant PASS) |

## Findings

1. **skill, medium**: `reference/patterns.md:24` tells the asked-until-given loop to return `facts: { reason }` "shown in the next form's message", while `reference/code.md:128` says a form asked again by its own trigger shows its message "from a variable, never from `previousReason`". The session hit this (FRICTION: "the reason is lost when the same form is then re-asked for its own reason … the skill is silent on whether it survives a self-loop") and resolved it the code.md way. Fix: in patterns.md:24 replace "`facts: { reason }` shown in the next form's message" with "a variable its trigger assigns (`assign: { note }`, cleared on its other events), shown in the next form's message (code.md)".
2. **skill, medium**: the testing rules for asked-until-given loops conflict in count: patterns.md:24 asks for "a path that answers badly once", patterns.md:42 and testing.md:29 ask for one that gives "exactly the same answer twice". Session FRICTION: "the skill does not say whether an asked-until-given loop's 'same answer twice' path may be merged with its 'answers badly once' path. I merged them". Fix: in testing.md:29 (and patterns.md:24) say "for an asked-until-given loop one path that gives the same unusable answer twice, then a usable one, covers both".
3. **skill, low**: SKILL.md step 3 ("one bullet per fact of each composite's outcome (the root's, when there is no composite)") leaves open whether the root's facts are wanted when composites exist. Session FRICTION: "with one composite, it is unclear whether the root's facts are wanted too. I wrote both." Fix: "one bullet per fact of the root's outcome and of each composite's outcome".
4. **skill, low**: the answer shape of an `approval` form (`answer.value.decision`) is only in chart.md's table; the session had to read the Expense example (FRICTION: "an `approval` ask's answer shape … is given only in chart.md's table"). Fix: add a three-line `approval` trigger to `reference/code.md`'s trigger examples.
5. **skill, low**: patterns.md:10 has no case for a decline by a person who acts in an outside system (the purchaser declining the order form). FRICTION: "patterns.md gives no rule for a decline by the person who acts in an outside system". The session's choice (`rejected`, `status: "notOrdered"`) is the one the existing rule implies; fix: add "(a person who acts outside the run and declines did not act: the not-success end, with `status` saying nothing was done)".
6. **skill, low**: the skill does not say a re-review after a send-back should show the reviewer what was asked; here `review#2` shows only the request. Fix: in patterns.md's send-back pattern, "the reviewer's next form shows the question it asked (the variable is still set) beside the edited request", and pin it in the same-answer path's `forms`.
7. **scenario, low**: `expectations.md` does not say whether asked-until-given re-asks for blank fields (added by the skill's rules) count as loops or inventions under C3; state that they are allowed so evaluators score alike.

No engine finding: validate, build, run, trace and `AMBIGUOUS` detection behaved as documented.
