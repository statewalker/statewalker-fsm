# Evaluation: s16-tenancy-deposit, g1 (Formalize3)

Total **22 / 24**. C9 does not apply: the process has no agent states. Everything was rerun on two fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: DepositReturn`, exit 0, no warnings. `cli build`: exit 0. The seven wording lines come from the MAPPING lint, not from validate. |
| C2 | 3 | 51 of 51 paths pass: 46 with `check.sh` on the folder as delivered, and the 5 that a deadline ends on a copy with shortened timers (`compiler/short.ts … deadlines`). As delivered, those 5 are NOT ENDED and `check.sh` exits 1, because the timers last 10 or 14 days. Every minimum path is covered (table below). |
| C3 | 3 | Every stage, person, wait and decision of the source is in the chart, and the background is in "Out of scope". The five open points were asked. The county court for a protected deposit (`MoneyClaim`) comes from the owner's answer and is marked `(assumed)`, without N208, the fee or the 3-times award. |
| C4 | 2 | People are `asks`, routing is `Protection` and `Unpaid`, waits are timers (14d, 10d). Fault: the evidence of an earlier round is shown as current after a silent deadline (below). |
| C5 | 2 | Descriptions are imperatives and outcomes name cells. Three outcomes are false when a deadline passes, and `decided` carries runs with no decision (below). |
| C6 | 3 | No hand-written code. The CEL rules read their form and declared cells, in order. Nothing is counted or spawned; the only loops go through a person. |
| C7 | 3 | 51 traces compared between the two copies (end, steps, visits, children, files, variables): 0 differ. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 320 s machine time without the expert's wait, $1.328, 2 agent calls, 1 question round (`LOG.md`). |
| C9 | n/a | No agent states, so no real-agent run, tier, effort or "Where this state sits" section to judge. |

## Expectations

| Expected | Result |
| --- | --- |
| Protection first, asking the schemes when unsure | Met: `Protection`, `CheckProtection`. The three schemes are one role, noted as a departure. |
| Agreement, 10 days, a question when unpaid | Met: `ReturnDeposit` (10d), question `agreedNotPaid`. |
| Service only if both agree, evidence from both, final decision | Met: `ServiceConsent`, two evidence steps, `ServiceDecision:decided` leaves the process. Only "no decision" returns to the tenant. |
| Landlord unreachable | Met: `RaiseDispute` with the scheme alone, "as soon as possible" in the message. |
| Not protected: letter, advice, N208, 387 pounds, orders | Met, with fee help and the fee claimed back. |
| Start-of-tenancy duties are background | Met: out of scope. |
| Ends | Paid (`returned`) and not paid are distinct. Won and lost court claims share `decided`; the cells tell them apart. |

| Minimum path | Path file |
| --- | --- |
| agreed and paid | `returned` |
| decided by the scheme | `landlord-evidence-no-landlord-evidence`, `landlord-evidence-landlord-evidence-late` |
| a side refuses the service | `service-consent-service-refused` |
| landlord unreachable | `dispute-review-refund-agreed`, `decided` |
| not protected, settled after the letter | `letter-reply-offered-sets-2` |
| court won, lost | `court-decision-decided`, `court-decision-decided-2` |

## The main defect, reproduced

Probe, with only `LandlordEvidence`'s timer shortened: evidence "OLD INVOICE" given, the service declines to decide, the tenant asks for the service again, the landlord stays silent. Route: `… landlordEvidenceGiven noDecision serviceAsked consented tenantEvidenceGiven landlordEvidenceLate decided`. The second `serviceDecision` form reads:

> Tenant's evidence: photos
> Landlord's evidence: OLD INVOICE

The assumption in the model says the service then decides "without the landlord's evidence". Declining the form writes "none given"; the deadline writes nothing, because `deadline` in `model.schema.json` has no `set`. For the same reason `letterAnswer` and `serviceConsent` are undefined at the end of the paths `letter-reply-letter-unanswered` and `service-consent-no-reply`.

## Hierarchy

| Composite | Judgement |
| --- | --- |
| `DisputeResolution` | A real phase; shares both sides' evidence; outputs `standing`, `decidedAmount`, `decision`. |
| `NoContact` | A real phase, but it also takes agreed amounts left unpaid by a landlord who can be contacted. Its description says so; its name does not. |
| `Letter` | A real phase; its outcome is false when the letter is unanswered. |
| `CourtClaim` | A real phase: advice, claim, order. |
| `MoneyClaim` | A real phase, from the owner's answer. |

Each has a description, an outcome and declared `outputs` that its leaves write.

## Path checks

Each path pins route, visits, form texts and variables, and `check.sh` prints no `AMBIGUOUS` line. The checks are not vacuous, with one exception: `check-protection-not-held` and `-2` have identical checks. The three `court-decision-decided*` paths have the same route and differ only in `vars`. No path has evidence from both sides and then a decision; I wrote one and it passes. One of the 11 withdraw forms is answered on a path.

## What the model could not express

- What an expired form records (the defect above; **not** listed among the departures).
- Asking three schemes separately: one role answers for all (departure).
- The 10 days and the 3-times limit as parameters (departure).

The library also lacks an upper bound on the amounts (a deposit of 900 can end with 5000 returned) and an end that tells an award from a refusal.

## Top three changes to the compiler

1. `model.schema.json`, `compiler/model.ts`, `compiler/chart.ts:217`, `writer/GUIDE.md`: give `deadline` a `set`, and ask for the cells the decline sets. Would raise C4 and C5.
2. `compiler/docs.ts`, `compiler/model.ts` (`normalizeEvents`), `compiler/routes.ts`: keep the writer's event name and description for each answer that goes to an end. Today `MAPPING.md:105` says the court "ordered the landlord to repay the deposit" for lost claims too. Would raise C5.
3. `compiler/completeness.ts`, `writer/GUIDE.md`: report a deadline that leaves unset a cell every answer sets, and an answer routed to an end whose description it contradicts (`Refund` declined, or a court that does not take the claim, ending `decided`). Would raise C5.

## Findings

1. **skill, high.** Formalize3: a form's deadline cannot set a cell, so what an expired form should record is missing or stale. Reproduced (probe: evidence given, service declines to decide, service asked again, landlord silent): landlordEvidenceLate fires and the serviceDecision form still shows "Landlord's evidence: OLD INVOICE" from the first round; the decline of the same form does write "none given". On expiry letterAnswer and serviceConsent also stay undefined (traces of letter-reply-letter-unanswered and service-consent-no-reply), though the outcomes of LetterReply, ServiceConsent and the phase Letter say they hold the landlord's answer.
   Fix: formalize3/model.schema.json: add `set` to step.deadline; compiler/model.ts (type, line 148) and compiler/chart.ts:217 (rules.push for s.deadline): emit it; writer/GUIDE.md, form: 'a deadline sets the same cells as the decline'.
2. **skill, high.** Formalize3: normalizeEvents (compiler/model.ts) renames every event sent to an end after the end, so the writer's repaymentOrdered, schemePaymentOrdered and noOrder are all `decided` in the chart, and `describe` in compiler/docs.ts takes the first description. MAPPING.md:105 therefore says `CourtDecision` `decided`: "The court ordered the landlord to repay the deposit." for a lost claim too. Path names (court-decision-decided, -2, -3) and their `covers` text do not tell won from lost, and their routes are equal; only the pinned `decision` and `decidedAmount` do.
   Fix: compiler/docs.ts: one MAPPING row per answer (its own description and original event name); compiler/model.ts normalizeEvents: keep the original name on the answer; compiler/routes.ts: name the path and its `why` from it.
3. **skill, medium.** Formalize3: nothing compares a step's outcome with its deadline route or finds a cell that a later round reads stale. data.txt and the rules layer both passed this model.
   Fix: compiler/completeness.ts: report a form with a deadline whose event leaves unset a cell that every answer sets, above all where that cell is read afterwards.
4. **skill, medium.** The end `decided` ("The dispute resolution service or the court made its decision on the deposit", success: true) also takes runs with no such decision: Refund declined (the agreed refund is not paid), CourtDecision and MoneyDecision declined ("The court did not take the claim."). It also takes won and lost claims alike.
   Fix: writer/GUIDE.md, ends: an answer that contradicts the end's description may not route to it; ask which end takes a refusal to act or an unpaid award.
5. **skill, low.** Amounts are not bounded by the deposit: my probes end `returned` with returnedAmount 5000 and `decided` with decidedAmount 5000 on a deposit of 900.
   Fix: writer/GUIDE.md, form: a number that may not exceed another cell needs a `when` (answer.amount <= vars.depositAmount) and a `message`.
6. **skill, low.** Generated paths: check-protection-not-held and -2 have identical checks (answered or declined cannot be told apart); no path has both sides' evidence and then a decision (my own path of it passes); only one of the 11 withdraw forms is answered on a path; sampled answers are implausible (offer of £1, "Reason 1", a refusal explained by "The landlord did not answer the scheme either.").
   Fix: compiler/routes.ts: prefer the first answers on the shortest route through each phase; compiler/artifacts.ts: give an optional field an example related to its cells, and skip a declined twin whose sets are the same.
7. **engine, low.** scripts/mapping.mjs prints 7 wording lines that ask for no change here: 'joins two facts' for "The tenant and the landlord agreed how much is returned." (one shared fact), and four deadline events whose subject is the late person.
   Fix: scripts/mapping.mjs: accept 'X and Y agreed'; accept a deadline description naming who did not act.
8. **engine, low.** The skill's check.sh, run on the folder as delivered, exits 1: 5 deadline paths are NOT ENDED, since their timers last 10 or 14 days. They pass only in the copy made by compiler/short.ts.
   Fix: compiler/docs.ts or formalize3/check.sh: say in RESULT.md how to rerun the deadline paths (short.ts <work> <copy> deadlines, then check.sh <copy>).

The session has no `FRICTION:` lines to quote: its `LOG.md` is written by the driver.
