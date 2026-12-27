# Evaluation: s13-money-claim, g1 (Formalize3)

**Total 21 / 24. C9: not applicable** (no agent states). Everything below was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate --strict`: `valid: MoneyClaim`, no warning; `check.sh`: `validate: ok; build: ok`, `routes: ok`, `cases: ok`, on both copies. |
| C2 Every path runs | 3 | 96 of 96 paths pass on each copy (93 as they are, 3 deadline paths with shortened timers; see "How it was rerun"). Every minimum path of `expectations.md` has one (table below), and every event of every leaf's table is in some path's route. |
| C3 Fidelity | 2 | Rules, branches and figures follow the source. Lost: (a) a payment is not recordable while the claim is disputed, from `Questionnaire` to `AppealDecision`, although it can come at any time ([1.5]); (b) a claim lost or struck out ends `notCollectable`, the same end as a judgment with nothing left to collect. The expectations want "lost" and "settled" distinct. The source's first paragraph names only three ends and the expert chose this reading, so (a) and (b) together cost one point. |
| C4 Right primitives | 2 | People are `asks`, data decisions are tables, waits are timers (`at respondBy`, `21d`, `7d`), the fee and `claim.md` are code. No spawn or agent is needed and none is invented. The hierarchy is the gap: 22 children at the root, 19 of them leaves; the stages after the claim have no composite. |
| C5 Goals and events | 2 | Imperative descriptions, outcomes on named cells, one fact per event. But `Enforcing`'s outcome "owed what is still unpaid" (`process.fsm.json:4228`) is false whenever it succeeds: no success event sets `owed`. |
| C6 Code | 3 | No handlers: CEL tables with one event per rule, `set` without increments, no triggers file. Every loop passes through a person's form. |
| C7 Reproducible | 3 | 96 paths compared between the copies (end, steps, visits, children, files, vars, forms, instance count, final data files): 0 differ. |
| C8 Effort | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, no dead end; 871 s machine time without the expert's wait, $2.405, 2 agent calls, 1 question round. |
| C9 Real agent | n/a | No agent state, so no tier or effort to judge and no "Where this state sits" prompt section to quote. The expectations call agent work optional; leaving it out is right. |

## How it was rerun

- A plain `check.sh` on the work folder cannot pass as it stands: `response-response-overdue`, `appeal-not-collectable` and `bailiff-request-bailiff-time-over` wait for real deadlines (a date in 2027, 21 days, 7 days). My first plain run of each copy was stopped at 280 s, before it finished; those partial copies were discarded.
- I then split each copy as the driver does (`formalize3/compiler/short.ts`): 93 paths with the library's own timers (the split changed nothing in `processes/`), and the 3 deadline paths with timers of 1500 ms. Copy `a`: `rc 0`, 91 s. Copy `b`: `rc 0`, 85 s. Deadline paths: `rc 0` on both.

## Minimum paths

| expected | path |
| --- | --- |
| paid after the reminder or the claim | `paid`, `tell-paid-paid` |
| no response, judgment | `response-no-response`, `response-response-overdue` |
| compulsory mediation: agreed, not agreed, missed | `basis-commercial-mediation-kind-mediation-required`, `mediation-mediation-failed`, `explain-absence-absence-explained` |
| optional mediation refused | `mediation-offer-no-mediation` |
| hearing won, lost, struck out | `prepare-hearing-lawyer-engaged`, `appeal-given-up`, `not-collectable` |
| appeal won, lost, not made in time | `appeal-decision-appeal-won`, `appeal-decision-not-collectable`, `appeal-not-collectable` |
| enforcement: bailiffs, wages, account, property | `bailiff-visit-visit-collected`, `order-result-order-short`, `choose-enforcement-account-chosen`, `choose-enforcement-property-chosen` |
| Breathing Space before the claim, before enforcement | `breathing-before-claim-claim-protection-over`, `breathing-before-enforcement-debtor-protection-over` |
| a claim by post, online | `channel-by-post-arm-1`, `channel-by-web` |

## The money rules

The generated paths do not prove them, so I ran 12 paths of my own (not added to the work folder). All pass:

- the guide's examples: £1,000, 50 days, 8%: £11; with a base rate of 0.5%: £11.50;
- a public authority with a lower contract rate still pays the statutory one; the 30-day rule (80 days since the invoice: 50 overdue);
- recovery charge £40 at £999.99, £70 at £1,000, £100 at £10,000;
- fees: £300 → £35, £5,000 → £205, £10,000 → £455, £10,000.01 → £500 (rounded down), £200,000 → £10,000, blank → £10,000.

The two interest rates of the two guides are told apart by `Basis`, and `MAPPING.md` states the assumptions around them.

## The path checks

- `check.sh` prints no `AMBIGUOUS` line; every path pins its route, and most also their visits, files, variables and forms.
- **Vacuous on interest.** Every answer to `personalInterest` and `commercialCharges` fills the optional `contractRate` with 1, so the default rate is never used; no path claims interest from a person. Proof: with `usualRate` and `statutoryRate` both changed from 8 to 80, all 21 paths that answer an interest form still pass.
- **One reason for the post.** The paths that go by post do so for 3 defendants, an amount not exact, or both. The other exclusions (several claimants, address, government department, different rates) are only reached by the generated cases, which do not check the event expected.
- `claim.md` checks pin the headings and the debt line, not the interest, the total or the fee (the variables do).

## What the model could not express

Declared departures:

1. **Payment at any moment.** The schema has one stop at any point (`cancel`), used for giving up. In between, the business has to report an agreement or wait for the next step that asks.
2. **Interest that keeps building.** Reckoned once before the claim; the court's figure is entered later. Reasonable.
3. **No date of today in the rules.** The business enters a number of days instead of the invoice, delivery and agreed dates, so the "whichever is later" rule is left to the person.

Not declared as departures:

- the ends "lost" and "settled" (above);
- an estimated amount drops the statutory interest and the fixed recovery charge of a commercial debt. It is listed as an assumption; the form never asks.
- Breathing Space before enforcement is one option of `ChooseEnforcement`, where before the claim it is a question of its own: nothing asks before a warrant is applied for.

## Top three changes to Formalize3

1. **`formalize3/compiler/artifacts.ts` (`baseAnswer`, line 285):** leave an optional field without an `example` empty in the base answer, and generate one extra path with it filled where the answer's `set` tests `has(answer.x)`. Today any optional field named in `set` is always filled, so the default branch is never run.
2. **`formalize3/model.schema.json` (`cancel`), with `compiler/chart.ts` and `writer/GUIDE.md` (line 15):** allow a list of stops at any point, each with its own event, end or target step, and first and last step. "Paid" could then be offered on every waiting form from `Response` on.
3. **`formalize3/writer/GUIDE.md` (lines 12 and 13) and `compiler/completeness.ts` (`no-phase`, line 239):** flag a process with many steps outside any phase, not only one with no phase at all, and tell the writer that losing the case and failing to collect are different results, to be asked about as separate ends.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| engine (compiler) | high | Default interest rates untested; a tenfold error passes 21 of 21 paths. | `compiler/artifacts.ts` `baseAnswer`, change 1 |
| engine (schema) | medium | Payment cannot be recorded during the dispute. | `model.schema.json` `cancel`, change 2 |
| skill (writer's guide) | medium | 19 leaves at the root; response, mediation and hearing have no phase, and nothing flagged it. | `writer/GUIDE.md`, `compiler/completeness.ts`, change 3 |
| skill (writer's guide) | medium | Lost, struck out and nothing left to collect share the end `notCollectable`; the caller cannot tell them apart from the end. | `writer/GUIDE.md` line 13 |
| engine (compiler) | medium | `owed` is stale after a success: `bailiff-visit-visit-collected` ends `paid` with `owed` 599, `choose-enforcement-account-chosen` with 1161.5. | A check in `compiler/completeness.ts`: a cell named by a phase's outcome and written on some of its exits but not on others is a finding |
| engine (generated paths) | low | `paths/` cannot be run by a plain `check.sh`: three paths wait days. | State it in `RESULT.md` (`compiler/compile.ts` `--report`) with the `short.ts` command, or mark the three paths so `check.sh` shortens their timers |
| scenario | low | The expectations ask for five distinct ends; the source's first paragraph names three. | Name "settled" and "lost" in `source.md`, or accept three ends |

There are no `FRICTION:` lines: this folder has no session log of the skill's kind.
