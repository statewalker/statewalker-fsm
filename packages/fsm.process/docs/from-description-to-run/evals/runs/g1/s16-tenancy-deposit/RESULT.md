# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2399 lines) into 57 files (11676 lines). 51 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: DepositReturn
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/DepositReturn/process.fsm.json: LandlordAnswer.agreed "The tenant and the landlord agreed how much is returned." joins two facts ("and the landlord agreed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/DepositReturn/process.fsm.json: TenantReply.agreed "The tenant and the landlord agreed how much is returned." joins two facts ("and the landlord agreed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/DepositReturn/process.fsm.json: OfferReply.agreed "The tenant and the landlord agreed how much is returned." joins two facts ("and the landlord agreed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/DepositReturn/process.fsm.json: LandlordAnswer.noReply "The landlord did not reply within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/DepositReturn/process.fsm.json: ServiceConsent.noReply "The landlord did not reply within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/DepositReturn/process.fsm.json: LandlordEvidence.landlordEvidenceLate "The landlord sent no evidence within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/DepositReturn/process.fsm.json: LetterReply.letterUnanswered "The landlord did not answer the letter within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
routes: ok (DepositReturn 89 pairs, 45 covering routes; 9 ms)
cases: ok (23 table leaves, 7216 cases, 38 from cases.json; 359 ms)
  unreached DepositReturn/CheckProtection: rule 5 (reask) holds only where an earlier rule holds first in 114 cases
  paths-needed: 19 crossings, 19 covered, 0 no path checks; keep 1 of 46 paths: unpaid-unpaid-unprotected-asked-again
  branches: 6 decision branches, 6 taken by a path
PASS       apply-to-court-given-up (givenUp)
PASS       check-protection-given-up (givenUp)
PASS       check-protection-held (decided)
PASS       check-protection-not-held-2 (returned)
PASS       check-protection-not-held (returned)
PASS       claim-money-given-up (givenUp)
PASS       court-decision-decided-2 (decided)
PASS       court-decision-decided-3 (decided)
PASS       court-decision-decided (decided)
PASS       decided (decided)
PASS       dispute-review-not-considered-2 (decided)
PASS       dispute-review-not-considered-asked-again (decided)
PASS       dispute-review-not-considered (decided)
PASS       dispute-review-refund-agreed (returned)
PASS       given-up (givenUp)
PASS       landlord-answer-disagreed (returned)
PASS       landlord-evidence-no-landlord-evidence (decided)
PASS       legal-advice-given-up (givenUp)
PASS       letter-reply-offer-refused-2 (decided)
PASS       letter-reply-offer-refused (decided)
PASS       letter-reply-offered-sets-2 (returned)
PASS       money-decision-decided (decided)
PASS       offer-reply-given-up (givenUp)
PASS       offer-reply-offer-turned-down (decided)
PASS       protection-protection-unsure-unpaid-unpaid-protected (decided)
PASS       protection-protection-unsure-unpaid-unpaid-unprotected (decided)
PASS       raise-dispute-given-up (givenUp)
PASS       refund-decided (decided)
PASS       returned (returned)
PASS       service-consent-service-refused-2 (returned)
PASS       service-consent-service-refused (returned)
PASS       service-decision-no-decision-asked-again (returned)
PASS       service-decision-no-decision (returned)
PASS       tenant-evidence-given-up (givenUp)
PASS       tenant-reply-agreed (returned)
PASS       tenant-reply-asked-again-sets (returned)
PASS       tenant-reply-asked-again (returned)
PASS       tenant-reply-court-chosen (decided)
PASS       tenant-reply-given-up (givenUp)
PASS       unpaid-reply-court-chosen (decided)
PASS       unpaid-reply-dispute-chosen (decided)
PASS       unpaid-reply-given-up (givenUp)
PASS       unpaid-unpaid-protected-returned (returned)
PASS       unpaid-unpaid-unprotected-asked-again (decided)
PASS       unpaid-unpaid-unprotected (decided)
PASS       write-letter-given-up (givenUp)
  unproved  DepositReturn: 26 of 89 pair(s) no path's trace takes, each on a covering route: CheckProtection:reask, LandlordAnswer:noReply, LandlordAnswer:givenUp, Letter/LetterReply:letterUnanswered, Letter/LetterReply:givenUp, Letter/LetterReply:reask, NoContact/DisputeReview:givenUp, NoContact/DisputeReview:reask, ReturnDeposit:overdue, ReturnDeposit:givenUp, ReturnDeposit:reask, TenantReply:reask …
(the paths a deadline ends, the timers shortened:)
PASS       landlord-answer-no-reply (decided)
PASS       landlord-evidence-landlord-evidence-late (decided)
PASS       letter-reply-letter-unanswered (decided)
PASS       return-deposit-overdue (decided)
PASS       service-consent-no-reply (decided)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   DepositReturn/DisputeReview: refundRefused → the end decided: sent as decided
EVENT   DepositReturn/Refund: refunded → the end returned: sent as returned
EVENT   DepositReturn/Refund: refundUnpaid → the end decided: sent as decided
EVENT   DepositReturn/CourtDecision: repaymentOrdered → the end decided: sent as decided
EVENT   DepositReturn/CourtDecision: schemePaymentOrdered → the end decided: sent as decided
EVENT   DepositReturn/CourtDecision: noOrder → the end decided: sent as decided
EVENT   DepositReturn/MoneyDecision: courtDecided → the end decided: sent as decided
EVENT   DepositReturn/MoneyDecision: claimNotTaken → the end decided: sent as decided
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `returned` | `returned` | the shortest route to the end `returned` |
| `decided` | `decided` | the shortest route to the end `decided` |
| `given-up` | `givenUp` | the shortest route to the end `givenUp` |
| `check-protection-held` | `decided` | `CheckProtection` sends `held` back to `Protection` once |
| `landlord-answer-no-reply` | `decided` | `LandlordAnswer` sends `noReply` back to `RaiseDispute` once |
| `tenant-reply-agreed` | `returned` | `TenantReply` sends `agreed` back to `ReturnDeposit` once |
| `tenant-reply-asked-again` | `returned` | `TenantReply` sends `askedAgain` back to `LandlordAnswer` twice, the second round with the same answers |
| `service-consent-service-refused` | `returned` | `ServiceConsent` sends `serviceRefused` back to `TenantReply` twice, the second round with the same answers |
| `service-consent-no-reply` | `decided` | `ServiceConsent` sends `noReply` back to `RaiseDispute` once |
| `service-decision-no-decision` | `returned` | `ServiceDecision` sends `noDecision` back to `TenantReply` twice, the second round with the same answers |
| `unpaid-unpaid-unprotected` | `decided` | `Unpaid` sends `unpaidUnprotected` back to `LegalAdvice` once |
| `unpaid-reply-dispute-chosen` | `decided` | `UnpaidReply` sends `disputeChosen` back to `RaiseDispute` once |
| `unpaid-reply-court-chosen` | `decided` | `UnpaidReply` sends `courtChosen` back to `ClaimMoney` once |
| `check-protection-given-up` | `givenUp` | `CheckProtection` is cancelled: `givenUp` |
| `landlord-evidence-landlord-evidence-late` | `decided` | `LandlordEvidence`'s deadline passes: `landlordEvidenceLate` |
| `return-deposit-overdue` | `decided` | `ReturnDeposit`'s deadline passes: `overdue` |
| `letter-reply-letter-unanswered` | `decided` | `LetterReply`'s deadline passes: `letterUnanswered` |
| `check-protection-not-held` | `returned` | `CheckProtection` sends `notHeld` |
| `check-protection-not-held-2` | `returned` | `CheckProtection` sends `notHeld`, declined |
| `landlord-answer-disagreed` | `returned` | `LandlordAnswer` sends `disagreed`, declined |
| `tenant-reply-court-chosen` | `decided` | `TenantReply` sends `courtChosen` |
| `tenant-reply-given-up` | `givenUp` | `TenantReply` sends `givenUp`, declined |
| `service-consent-service-refused-2` | `returned` | `ServiceConsent` sends `serviceRefused`, declined |
| `tenant-evidence-given-up` | `givenUp` | `TenantEvidence` sends `givenUp`, declined |
| `landlord-evidence-no-landlord-evidence` | `decided` | `LandlordEvidence` sends `noLandlordEvidence`, declined |
| `unpaid-reply-given-up` | `givenUp` | `UnpaidReply` sends `givenUp`, declined |
| `raise-dispute-given-up` | `givenUp` | `RaiseDispute` sends `givenUp`, declined |
| `dispute-review-refund-agreed` | `returned` | `DisputeReview` sends `refundAgreed` |
| `dispute-review-not-considered` | `decided` | `DisputeReview` sends `notConsidered` |
| `dispute-review-not-considered-2` | `decided` | `DisputeReview` sends `notConsidered`, declined |
| `refund-decided` | `decided` | `Refund` sends `decided`, declined |
| `write-letter-given-up` | `givenUp` | `WriteLetter` sends `givenUp`, declined |
| `letter-reply-offer-refused` | `decided` | `LetterReply` sends `offerRefused` |
| `letter-reply-offer-refused-2` | `decided` | `LetterReply` sends `offerRefused`, declined |
| `offer-reply-offer-turned-down` | `decided` | `OfferReply` sends `offerTurnedDown` |
| `offer-reply-given-up` | `givenUp` | `OfferReply` sends `givenUp`, declined |
| `legal-advice-given-up` | `givenUp` | `LegalAdvice` sends `givenUp`, declined |
| `apply-to-court-given-up` | `givenUp` | `ApplyToCourt` sends `givenUp`, declined |
| `court-decision-decided` | `decided` | `CourtDecision` sends `decided` |
| `court-decision-decided-2` | `decided` | `CourtDecision` sends `decided` |
| `court-decision-decided-3` | `decided` | `CourtDecision` sends `decided`, declined |
| `claim-money-given-up` | `givenUp` | `ClaimMoney` sends `givenUp`, declined |
| `money-decision-decided` | `decided` | `MoneyDecision` sends `decided`, declined |
| `tenant-reply-asked-again-sets` | `returned` | `TenantReply` sets `claimAmount` by the then side of `has(answer.claimAmount)` |
| `letter-reply-offered-sets-2` | `returned` | `LetterReply` sets `offeredAmount` by the else side of `has(answer.amount)` |
| `protection-protection-unsure-unpaid-unpaid-unprotected` | `decided` | `Protection` sends `protectionUnsure`, then `Unpaid` sends `unpaidUnprotected` |
| `protection-protection-unsure-unpaid-unpaid-protected` | `decided` | `Protection` sends `protectionUnsure`, then `Unpaid` sends `unpaidProtected` |
| `unpaid-unpaid-protected-returned` | `returned` | `Unpaid` sends `unpaidProtected`, then the end `returned` |
| `service-decision-no-decision-asked-again` | `returned` | `ServiceDecision` sends `noDecision` back to `TenantReply` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskForDeposit`, `LandlordAnswer`, `TenantEvidence`, `LandlordEvidence` (speculative) |
| `unpaid-unpaid-unprotected-asked-again` | `decided` | `Unpaid` sends `unpaidUnprotected` back to `LegalAdvice` once; asked again first (a needed answer left blank, a cancel declined): `WriteLetter`, `LegalAdvice`, `ApplyToCourt` (speculative) |
| `dispute-review-not-considered-asked-again` | `decided` | `DisputeReview` sends `notConsidered`; asked again first (a needed answer left blank, a cancel declined): `RaiseDispute`, `ClaimMoney`, `MoneyDecision` (speculative) |

Notes:
- path letter-reply-offered-sets dropped: not realizable by the generated data (LetterReply sends nothing, not offered)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `landlordSilence` | How long may the landlord stay silent before the run treats them as impossible to contact (or, for an unprotected deposit, as not settling)? | 14 days. After 14 days with no reply to a written request, the tenant may treat the landlord as not responding: raise a dispute if the deposit is protected, or move towards a court claim if it is not. This is common practice (a usual period for a letter before a claim), not something the text says. Scheme rules and time limits can differ, so the tenant should check with the scheme. | fact | The 14-day deadlines of LandlordAnswer and ServiceConsent (to RaiseDispute) and of LetterReply (to LegalAdvice); RaiseDispute's message says to check the scheme's rules. |
| `serviceNotUsed` | For a protected deposit, what happens when the landlord does not agree to use the dispute resolution service, or the service makes no decision? | Back to the tenant, who can accept the landlord's amount, ask again, give up, or apply to the county court to have it decided. The text says the service is optional and needs both parties to agree. That the court remains open for a protected deposit is practitioner knowledge, not text. It is a claim for the money owed, not the unprotected-deposit claim in [1.3], so that claim's form, fee and up-to-3-times award should not be carried over. | fact | ServiceConsent and ServiceDecision go back to TenantReply, whose choice "go to court" leads to the phase MoneyClaim, apart from CourtClaim. |
| `agreedNotPaid` | What happens when the landlord does not return the agreed amount within 10 days? | Protected: back to the tenant, who can raise a dispute with the scheme. Unprotected: on to the court claim, after writing to the landlord. The text sets the 10 days but not what follows; this choice sends each case to the remedy the text already gives for that kind of deposit. | assume | Unpaid: protected to UnpaidReply, which leads to RaiseDispute; unprotected to LegalAdvice, always after WriteLetter. |
| `refundRefused` | When the landlord cannot be contacted and the dispute resolution service does not agree to the refund, or the dispute is raised too late, what follows? | If the dispute resolution service considers the case and does not agree to a refund, the run ends decided with nothing refunded, because the text says 'the decision made about your deposit will be final'. If the dispute is rejected as too late, nothing has been decided: treat it like the service not being used, so the tenant can still apply to the county court or give up. The text settles the first point; the second is practitioner knowledge. | fact | DisputeReview: refundRefused ends decided; notConsidered leads to ClaimMoney, where the tenant applies or gives up. |
| `decidedPayment` | Does a run end at the service's or the court's decision, or only once the money it orders is paid? | At the decision. The text says a run goes 'until it is returned, decided or given up', so a decision ends it. Chasing or enforcing payment is outside this process. | fact | ServiceDecision, CourtDecision and MoneyDecision lead straight to the end decided; enforcement is in outOfScope. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The three schemes are one role: one form answers whether any of them holds the deposit: A role stands for whoever answers, not for one of three organisations; the scheme cell names which one it is. (source: "Contact a tenancy deposit scheme (TDP) if you’re not sure whether your deposit has been protected.")
- The 10 days for the return and the 3-times compensation limit stand in the forms, not in parameters: A form's deadline and a field's maximum are fixed values in the model. (source: "The court may also order the landlord to pay you up to 3 times the deposit")

## Assumptions and ambiguities

- The tenancy is an assured periodic tenancy, so the deposit had to be protected: The court claim applies when the landlord should have used a scheme. (source: "if you think your landlord has not used a TDP scheme when they should have")
- The tenant writes to the landlord before every court claim: One chapter says it can be cheaper, another that the tenant should. (source: "You should write to your landlord and your letting agent (if you have one) before you make a claim.")
- A scheme that does not confirm protection counts as the deposit not being protected: The source gives no third answer. (source: "if you’re not sure whether your deposit has been protected")
- The tenant's evidence is asked for first, then the landlord's; the service decides without the landlord's evidence when none comes within 14 days: The source gives neither order nor time limit. (source: "You’ll both be asked to provide evidence")
- The landlord confirms the return of the money, and the scheme the refund: The source names who pays, not who confirms. (source: "Your landlord must return your deposit")
- The run ends decided when the scheme does not pay a refund the service agreed to: The source has the scheme pay; the decision still stands. (source: "The TDP scheme will refund your deposit")
- The tenant may give up at any point: Giving up is an end of the run, with no point named after which it is closed. (source: "until it is returned, decided or given up")
- A protected deposit can also be claimed in the county court, as money owed, without Form N208, the £387 fee or the up-to-3-times award: The owner's practitioner knowledge (serviceNotUsed, refundRefused); the source gives a court claim only for an unprotected deposit. (source: "You do not have to use the service")
- A dispute the service does not take at all is treated like one raised too late: Nothing has been decided in either case. (source: "There may be a limit on the time you have to raise a dispute.")
- The 14 days of silence are common practice, not the source's words: The owner's answer landlordSilence. (source: "If you cannot contact the landlord")

## Out of scope

- The landlord's duty to protect the deposit within 30 days, and what makes a scheme compulsory: It falls before the run; the run only asks whether the deposit is protected. (source: "Your landlord or letting agent must put your deposit in the scheme within 30 days of getting it.")
- The information the landlord must give within 30 days of receiving the deposit: It falls at the start of the tenancy, before the run. (source: "Once your landlord has received your deposit, they have 30 days to tell you")
- Valuable items taken as a deposit outside an assured periodic tenancy: They are not protected by a scheme, and the guide describes no way to get them back. (source: "If you do not rent your home on an APT, your landlord can accept valuable items")
- Scotland, Northern Ireland and Wales: The run is a tenant's in England. (source: "There are separate TDP schemes in Scotland and Northern Ireland.")
- Holding deposits: They need no protection until they become the deposit, before the run. (source: "Your landlord does not have to protect a holding deposit")
- Deposits paid by a third party: The scheme duty is the same, so no route changes. (source: "Your landlord must use a TDP scheme even if your deposit is paid by someone else")
- The court letting the tenant stay in the property: It is about leaving the home, not about the deposit's return. (source: "The court may decide that you will not have to leave the property when the tenancy ends")
- The schemes' telephone numbers and email, the call charges and the reference list: Contact details and provenance, not work; the source holds them. (source: "Find out about call charges.")
- Chasing or enforcing the payment a decision orders: The owner's answer decidedPayment: a decision ends the run. (source: "until it is returned, decided or given up")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2399 lines of JSON; 1 process(es), 23 leaves (0 agent), 29 states with composites;
- library: 57 generated files, 11676 lines; 51 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% DepositReturn
sequenceDiagram
  participant DepositReturn as DepositReturn
  actor role_tenant as tenant
  actor role_scheme as scheme
  actor role_landlord as landlord
  actor role_letting_agent as letting agent
  actor role_dispute_service as dispute service
  actor role_court as court
  DepositReturn->>role_tenant: AskForDeposit: asks askForDeposit
  role_tenant-->>DepositReturn: answers askForDeposit
  DepositReturn->>role_scheme: CheckProtection: asks checkProtection
  role_scheme-->>DepositReturn: answers checkProtection
  DepositReturn->>role_tenant: CheckProtection: asks withdrawCheckProtection
  role_tenant-->>DepositReturn: answers withdrawCheckProtection
  Note over DepositReturn: Letter
  DepositReturn->>role_tenant: WriteLetter: asks writeLetter
  role_tenant-->>DepositReturn: answers writeLetter
  DepositReturn->>role_landlord: LetterReply: asks letterReply (or letting agent)
  role_landlord-->>DepositReturn: answers letterReply
  DepositReturn->>role_tenant: LetterReply: asks withdrawLetterReply
  role_tenant-->>DepositReturn: answers withdrawLetterReply
  DepositReturn->>role_tenant: OfferReply: asks offerReply
  role_tenant-->>DepositReturn: answers offerReply
  Note over DepositReturn: NoContact
  DepositReturn->>role_tenant: RaiseDispute: asks raiseDispute
  role_tenant-->>DepositReturn: answers raiseDispute
  DepositReturn->>role_dispute_service: DisputeReview: asks disputeReview
  role_dispute_service-->>DepositReturn: answers disputeReview
  DepositReturn->>role_tenant: DisputeReview: asks withdrawDisputeReview
  role_tenant-->>DepositReturn: answers withdrawDisputeReview
  DepositReturn->>role_scheme: Refund: asks refund
  role_scheme-->>DepositReturn: answers refund
  DepositReturn->>role_tenant: Refund: asks withdrawRefund
  role_tenant-->>DepositReturn: answers withdrawRefund
  DepositReturn->>role_landlord: LandlordAnswer: asks landlordAnswer (or letting agent)
  role_landlord-->>DepositReturn: answers landlordAnswer
  DepositReturn->>role_tenant: LandlordAnswer: asks withdrawLandlordAnswer
  role_tenant-->>DepositReturn: answers withdrawLandlordAnswer
  Note over DepositReturn: CourtClaim
  DepositReturn->>role_tenant: LegalAdvice: asks legalAdvice
  role_tenant-->>DepositReturn: answers legalAdvice
  DepositReturn->>role_tenant: ApplyToCourt: asks applyToCourt
  role_tenant-->>DepositReturn: answers applyToCourt
  DepositReturn->>role_court: CourtDecision: asks courtDecision
  role_court-->>DepositReturn: answers courtDecision
  DepositReturn->>role_tenant: CourtDecision: asks withdrawCourtDecision
  role_tenant-->>DepositReturn: answers withdrawCourtDecision
  DepositReturn->>role_landlord: ReturnDeposit: asks returnDeposit (or letting agent)
  role_landlord-->>DepositReturn: answers returnDeposit
  DepositReturn->>role_tenant: ReturnDeposit: asks withdrawReturnDeposit
  role_tenant-->>DepositReturn: answers withdrawReturnDeposit
  Note over DepositReturn: MoneyClaim
  DepositReturn->>role_tenant: ClaimMoney: asks claimMoney
  role_tenant-->>DepositReturn: answers claimMoney
  DepositReturn->>role_court: MoneyDecision: asks moneyDecision
  role_court-->>DepositReturn: answers moneyDecision
  DepositReturn->>role_tenant: MoneyDecision: asks withdrawMoneyDecision
  role_tenant-->>DepositReturn: answers withdrawMoneyDecision
  DepositReturn->>role_tenant: TenantReply: asks tenantReply
  role_tenant-->>DepositReturn: answers tenantReply
  Note over DepositReturn: DisputeResolution
  DepositReturn->>role_landlord: ServiceConsent: asks serviceConsent (or letting agent)
  role_landlord-->>DepositReturn: answers serviceConsent
  DepositReturn->>role_tenant: ServiceConsent: asks withdrawServiceConsent
  role_tenant-->>DepositReturn: answers withdrawServiceConsent
  DepositReturn->>role_tenant: TenantEvidence: asks tenantEvidence
  role_tenant-->>DepositReturn: answers tenantEvidence
  DepositReturn->>role_landlord: LandlordEvidence: asks landlordEvidence (or letting agent)
  role_landlord-->>DepositReturn: answers landlordEvidence
  DepositReturn->>role_tenant: LandlordEvidence: asks withdrawLandlordEvidence
  role_tenant-->>DepositReturn: answers withdrawLandlordEvidence
  DepositReturn->>role_dispute_service: ServiceDecision: asks serviceDecision
  role_dispute_service-->>DepositReturn: answers serviceDecision
  DepositReturn->>role_tenant: ServiceDecision: asks withdrawServiceDecision
  role_tenant-->>DepositReturn: answers withdrawServiceDecision
  Note over DepositReturn: again: LandlordEvidence —noLandlordEvidence→ ServiceDecision
  Note over DepositReturn: again: LandlordEvidence —landlordEvidenceLate→ ServiceDecision
  DepositReturn->>role_tenant: UnpaidReply: asks unpaidReply
  role_tenant-->>DepositReturn: answers unpaidReply
  Note over DepositReturn: again: CheckProtection —held→ Protection
  Note over DepositReturn: again: CheckProtection —notHeld→ Letter
  Note over DepositReturn: again: Letter —letterUnanswered→ CourtClaim
  Note over DepositReturn: again: Letter —offerTurnedDown→ CourtClaim
  Note over DepositReturn: again: LandlordAnswer —agreed→ ReturnDeposit
  Note over DepositReturn: again: LandlordAnswer —noReply→ NoContact
  Note over DepositReturn: again: ReturnDeposit —overdue→ Unpaid
  Note over DepositReturn: again: TenantReply —agreed→ ReturnDeposit
  Note over DepositReturn: again: TenantReply —askedAgain→ LandlordAnswer
  Note over DepositReturn: again: TenantReply —courtChosen→ MoneyClaim
  Note over DepositReturn: again: Unpaid —unpaidUnprotected→ CourtClaim
  Note over DepositReturn: again: DisputeResolution —serviceRefused→ TenantReply
  Note over DepositReturn: again: DisputeResolution —noReply→ NoContact
  Note over DepositReturn: again: DisputeResolution —noDecision→ TenantReply
  Note over DepositReturn: again: UnpaidReply —disputeChosen→ NoContact
  Note over DepositReturn: again: UnpaidReply —courtChosen→ MoneyClaim
```

