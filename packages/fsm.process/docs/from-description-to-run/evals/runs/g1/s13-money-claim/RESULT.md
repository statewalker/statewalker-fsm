# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3955 lines) into 102 files (26761 lines). 96 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: MoneyClaim
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (MoneyClaim 155 pairs, 79 covering routes; 27 ms)
cases: ok (42 table leaves, 12873 cases, 84 from cases.json; 820 ms)
  paths-needed: 30 crossings, 30 covered, 0 no path checks; keep 2 of 93 paths: appeal-decision-appeal-won, apply-order-given-up
  branches: 16 decision branches, 16 taken by a path
PASS       appeal-decision-appeal-won (paid)
PASS       appeal-decision-given-up (givenUp)
PASS       appeal-decision-not-collectable (notCollectable)
PASS       appeal-given-up (givenUp)
PASS       apply-order-given-up (givenUp)
PASS       apply-warrant-given-up (givenUp)
PASS       as-given (paid)
PASS       await-order-given-up (givenUp)
PASS       await-payment-given-up (givenUp)
PASS       await-payment-judgment-wanted (paid)
PASS       bailiff-request-given-up (givenUp)
PASS       bailiff-visit-given-up (givenUp)
PASS       bailiff-visit-visit-collected (paid)
PASS       bailiff-visit-visit-short-sets-2 (paid)
PASS       bailiff-visit-visit-short (paid)
PASS       basis-commercial-channel-by-web (paid)
PASS       basis-commercial-interest-added-no-invoice-due (paid)
PASS       basis-commercial-mediation-kind-mediation-optional (paid)
PASS       basis-commercial-mediation-kind-mediation-required (paid)
PASS       basis-personal-mediation-kind-mediation-optional (paid)
PASS       basis-personal-mediation-kind-mediation-required (paid)
PASS       breathing-before-claim-claim-protection-over (paid)
PASS       breathing-before-claim-given-up (givenUp)
PASS       breathing-before-enforcement-debtor-protection-over (paid)
PASS       breathing-before-enforcement-given-up (givenUp)
PASS       channel-by-post-arm-1 (paid)
PASS       channel-by-web-mediation-kind-mediation-optional (paid)
PASS       channel-by-web-mediation-kind-mediation-required (paid)
PASS       channel-by-web (paid)
PASS       choose-court-county-chosen (paid)
PASS       choose-court-given-up (givenUp)
PASS       choose-court-high-chosen (paid)
PASS       choose-enforcement-account-chosen (paid)
PASS       choose-enforcement-given-up (givenUp)
PASS       choose-enforcement-not-collectable (notCollectable)
PASS       choose-enforcement-property-chosen (paid)
PASS       claim-facts-given-up (givenUp)
PASS       claim-online-given-up (givenUp)
PASS       claim-post-claimed-by-post-sets-2 (paid)
PASS       claim-post-claimed-by-post-sets (paid)
PASS       claim-post-given-up (givenUp)
PASS       commercial-charges-given-up (givenUp)
PASS       consider-response-given-up (givenUp)
PASS       consider-response-response-accepted (paid)
PASS       consider-response-response-rejected-asked-again (paid)
PASS       consider-response-response-rejected (paid)
PASS       explain-absence-absence-explained-sets (paid)
PASS       explain-absence-absence-explained (paid)
PASS       explain-absence-given-up (givenUp)
PASS       given-up (givenUp)
PASS       hearing-given-up (givenUp)
PASS       interest-added-invoice-due-channel-by-web (paid)
PASS       interest-added-invoice-due-mediation-kind-mediation-optional (paid)
PASS       interest-added-invoice-due-mediation-kind-mediation-required (paid)
PASS       judgment-given-up (givenUp)
PASS       lateness-late-by-law (paid)
PASS       mediation-given-up (givenUp)
PASS       mediation-mediation-failed (paid)
PASS       mediation-offer-court-mediation (paid)
PASS       mediation-offer-given-up (givenUp)
PASS       mediation-offer-independent-mediation (paid)
PASS       mediation-offer-no-mediation-asked-again (paid)
PASS       mediation-offer-no-mediation (paid)
PASS       new-invoice-given-up (givenUp)
PASS       new-invoice-invoice-sent (paid)
PASS       not-collectable (notCollectable)
PASS       not-late-yet-given-up (givenUp)
PASS       not-late-yet-late-now (paid)
PASS       order-result-given-up (givenUp)
PASS       order-result-order-short-sets-2 (paid)
PASS       order-result-order-short (paid)
PASS       paid (paid)
PASS       personal-interest-given-up (givenUp)
PASS       personal-interest-interest-settled (paid)
PASS       prepare-hearing-given-up (givenUp)
PASS       prepare-hearing-lawyer-engaged (paid)
PASS       prepare-hearing-speaker-asked (paid)
PASS       protection-given-up (givenUp)
PASS       question-debtor-given-up (givenUp)
PASS       question-debtor-means-known-asked-again (paid)
PASS       question-debtor-means-known (paid)
PASS       questionnaire-given-up (givenUp)
PASS       questionnaire-no-questionnaire (paid)
PASS       request-judgment-given-up (givenUp)
PASS       respond-by-given-up (givenUp)
PASS       response-amount-disputed (paid)
PASS       response-debt-denied-sets-2 (paid)
PASS       response-debt-denied-sets (paid)
PASS       response-given-up (givenUp)
PASS       response-no-response (paid)
PASS       tell-paid-paid (paid)
PASS       warrant-court-high-only (paid)
PASS       warrant-court-online-warrant (paid)
  unproved  MoneyClaim: 31 of 155 pair(s) no path's trace takes, each on a covering route: Reckoning/NotLateYet:reask, Reckoning/PersonalInterest:reask, Reckoning/CommercialCharges:reask, NewInvoice:reask, Claiming/Protection:reask, Claiming/ClaimFacts:reask, Claiming/BreathingBeforeClaim:reask, Claiming/ClaimOnline:reask, RespondBy:reask, Response:responseOverdue, TellPaid:reask, AwaitPayment:reask …
(the paths a deadline ends, the timers shortened:)
PASS       appeal-not-collectable (notCollectable)
PASS       bailiff-request-bailiff-time-over (paid)
PASS       response-response-overdue (paid)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   MoneyClaim/NewInvoice: invoicePaid → the end paid: sent as paid
EVENT   MoneyClaim/Hearing: struckOut → the end notCollectable: sent as notCollectable
EVENT   MoneyClaim/Appeal: appealTimeOver → the end notCollectable: sent as notCollectable
EVENT   MoneyClaim/AppealDecision: appealLost → the end notCollectable: sent as notCollectable
EVENT   MoneyClaim/ChooseEnforcement: nothingToCollect → the end notCollectable: sent as notCollectable
EVENT   MoneyClaim/TellPaid: paymentConfirmed → the end paid: sent as paid
EVENT   MoneyClaim/TellPaid: noticeSkipped → the end paid: sent as paid
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `paid` | `paid` | the shortest route to the end `paid` |
| `given-up` | `givenUp` | the shortest route to the end `givenUp` |
| `not-collectable` | `notCollectable` | the shortest route to the end `notCollectable` |
| `not-late-yet-late-now` | `paid` | `NotLateYet` sends `lateNow` back to `Basis` once |
| `personal-interest-interest-settled` | `paid` | `PersonalInterest` sends `interestSettled` back to `Reckon` once |
| `breathing-before-claim-claim-protection-over` | `paid` | `BreathingBeforeClaim` sends `claimProtectionOver` back to `ClaimFacts` once |
| `consider-response-response-accepted` | `paid` | `ConsiderResponse` sends `responseAccepted` back to `AwaitPayment` once |
| `mediation-offer-court-mediation` | `paid` | `MediationOffer` sends `courtMediation` back to `Mediation` once |
| `mediation-offer-independent-mediation` | `paid` | `MediationOffer` sends `independentMediation` back to `Mediation` once |
| `mediation-offer-no-mediation` | `paid` | `MediationOffer` sends `noMediation` back to `PrepareHearing` once |
| `mediation-mediation-failed` | `paid` | `Mediation` sends `mediationFailed` back to `PrepareHearing` once |
| `explain-absence-absence-explained` | `paid` | `ExplainAbsence` sends `absenceExplained` back to `PrepareHearing` once |
| `appeal-decision-appeal-won` | `paid` | `AppealDecision` sends `appealWon` back to `AwaitOrder` once |
| `breathing-before-enforcement-debtor-protection-over` | `paid` | `BreathingBeforeEnforcement` sends `debtorProtectionOver` back to `ChooseEnforcement` twice, the second round with the same answers |
| `question-debtor-means-known` | `paid` | `QuestionDebtor` sends `meansKnown` back to `ChooseEnforcement` twice, the second round with the same answers |
| `choose-court-county-chosen` | `paid` | `ChooseCourt` sends `countyChosen` back to `ApplyWarrant` once |
| `choose-court-high-chosen` | `paid` | `ChooseCourt` sends `highChosen` back to `ApplyWarrant` once |
| `bailiff-visit-visit-collected` | `paid` | `BailiffVisit` sends `visitCollected` back to `TellPaid` once |
| `bailiff-visit-visit-short` | `paid` | `BailiffVisit` sends `visitShort` back to `ChooseEnforcement` twice, the second round with the same answers |
| `order-result-order-short` | `paid` | `OrderResult` sends `orderShort` back to `ChooseEnforcement` twice, the second round with the same answers |
| `response-response-overdue` | `paid` | `Response`'s deadline passes: `responseOverdue` |
| `appeal-not-collectable` | `notCollectable` | `Appeal`'s deadline passes: `notCollectable` |
| `bailiff-request-bailiff-time-over` | `paid` | `BailiffRequest`'s deadline passes: `bailiffTimeOver` |
| `lateness-late-by-law` | `paid` | `Lateness` sends `lateByLaw` |
| `not-late-yet-given-up` | `givenUp` | `NotLateYet` sends `givenUp`, declined |
| `personal-interest-given-up` | `givenUp` | `PersonalInterest` sends `givenUp`, declined |
| `commercial-charges-given-up` | `givenUp` | `CommercialCharges` sends `givenUp`, declined |
| `new-invoice-invoice-sent` | `paid` | `NewInvoice` sends `invoiceSent` |
| `new-invoice-given-up` | `givenUp` | `NewInvoice` sends `givenUp`, declined |
| `protection-given-up` | `givenUp` | `Protection` sends `givenUp`, declined |
| `claim-facts-given-up` | `givenUp` | `ClaimFacts` sends `givenUp`, declined |
| `breathing-before-claim-given-up` | `givenUp` | `BreathingBeforeClaim` sends `givenUp`, declined |
| `channel-by-web` | `paid` | `Channel` sends `byWeb` |
| `claim-online-given-up` | `givenUp` | `ClaimOnline` sends `givenUp`, declined |
| `claim-post-given-up` | `givenUp` | `ClaimPost` sends `givenUp`, declined |
| `respond-by-given-up` | `givenUp` | `RespondBy` sends `givenUp`, declined |
| `response-amount-disputed` | `paid` | `Response` sends `amountDisputed` |
| `response-no-response` | `paid` | `Response` sends `noResponse` |
| `response-given-up` | `givenUp` | `Response` sends `givenUp`, declined |
| `consider-response-response-rejected` | `paid` | `ConsiderResponse` sends `responseRejected` |
| `consider-response-given-up` | `givenUp` | `ConsiderResponse` sends `givenUp`, declined |
| `await-payment-judgment-wanted` | `paid` | `AwaitPayment` sends `judgmentWanted` |
| `await-payment-given-up` | `givenUp` | `AwaitPayment` sends `givenUp`, declined |
| `questionnaire-no-questionnaire` | `paid` | `Questionnaire` sends `noQuestionnaire` |
| `questionnaire-given-up` | `givenUp` | `Questionnaire` sends `givenUp`, declined |
| `mediation-offer-given-up` | `givenUp` | `MediationOffer` sends `givenUp`, declined |
| `mediation-given-up` | `givenUp` | `Mediation` sends `givenUp`, declined |
| `explain-absence-given-up` | `givenUp` | `ExplainAbsence` sends `givenUp`, declined |
| `prepare-hearing-lawyer-engaged` | `paid` | `PrepareHearing` sends `lawyerEngaged` |
| `prepare-hearing-speaker-asked` | `paid` | `PrepareHearing` sends `speakerAsked` |
| `prepare-hearing-given-up` | `givenUp` | `PrepareHearing` sends `givenUp`, declined |
| `hearing-given-up` | `givenUp` | `Hearing` sends `givenUp`, declined |
| `appeal-given-up` | `givenUp` | `Appeal` sends `givenUp`, declined |
| `appeal-decision-not-collectable` | `notCollectable` | `AppealDecision` sends `notCollectable` |
| `appeal-decision-given-up` | `givenUp` | `AppealDecision` sends `givenUp`, declined |
| `request-judgment-given-up` | `givenUp` | `RequestJudgment` sends `givenUp`, declined |
| `judgment-given-up` | `givenUp` | `Judgment` sends `givenUp`, declined |
| `await-order-given-up` | `givenUp` | `AwaitOrder` sends `givenUp`, declined |
| `choose-enforcement-account-chosen` | `paid` | `ChooseEnforcement` sends `accountChosen` |
| `choose-enforcement-property-chosen` | `paid` | `ChooseEnforcement` sends `propertyChosen` |
| `choose-enforcement-not-collectable` | `notCollectable` | `ChooseEnforcement` sends `notCollectable` |
| `choose-enforcement-given-up` | `givenUp` | `ChooseEnforcement` sends `givenUp`, declined |
| `breathing-before-enforcement-given-up` | `givenUp` | `BreathingBeforeEnforcement` sends `givenUp`, declined |
| `question-debtor-given-up` | `givenUp` | `QuestionDebtor` sends `givenUp`, declined |
| `warrant-court-online-warrant` | `paid` | `WarrantCourt` sends `onlineWarrant` |
| `warrant-court-high-only` | `paid` | `WarrantCourt` sends `highOnly` |
| `choose-court-given-up` | `givenUp` | `ChooseCourt` sends `givenUp`, declined |
| `apply-warrant-given-up` | `givenUp` | `ApplyWarrant` sends `givenUp`, declined |
| `bailiff-request-given-up` | `givenUp` | `BailiffRequest` sends `givenUp`, declined |
| `bailiff-visit-given-up` | `givenUp` | `BailiffVisit` sends `givenUp`, declined |
| `apply-order-given-up` | `givenUp` | `ApplyOrder` sends `givenUp`, declined |
| `order-result-given-up` | `givenUp` | `OrderResult` sends `givenUp`, declined |
| `tell-paid-paid` | `paid` | `TellPaid` sends `paid`, declined |
| `channel-by-post-arm-1` | `paid` | `Channel` sends `byPost` by the arm 1 of its condition: `vars.amountKind != "exact"` |
| `claim-post-claimed-by-post-sets` | `paid` | `ClaimPost` sets `claimNumber` by the then side of `has(answer.claimNumber)` |
| `claim-post-claimed-by-post-sets-2` | `paid` | `ClaimPost` sets `claimNumber` by the else side of `has(answer.claimNumber)` |
| `response-debt-denied-sets` | `paid` | `Response` sets `responseDetail` by the then side of `has(answer.detail)` |
| `response-debt-denied-sets-2` | `paid` | `Response` sets `responseDetail` by the else side of `has(answer.detail)` |
| `explain-absence-absence-explained-sets` | `paid` | `ExplainAbsence` sets `absenceReason` by the then side of `has(answer.reason)` |
| `bailiff-visit-visit-short-sets-2` | `paid` | `BailiffVisit` sets `owed` by the else side of `has(answer.stillOwed)` |
| `order-result-order-short-sets-2` | `paid` | `OrderResult` sets `owed` by the else side of `has(answer.stillOwed)` |
| `basis-commercial-interest-added-no-invoice-due` | `paid` | `Basis` sends `commercial`, then `InterestAdded` sends `noInvoiceDue` |
| `basis-commercial-channel-by-web` | `paid` | `Basis` sends `commercial`, then `Channel` sends `byWeb` |
| `basis-personal-mediation-kind-mediation-required` | `paid` | `Basis` sends `personal`, then `MediationKind` sends `mediationRequired` |
| `basis-personal-mediation-kind-mediation-optional` | `paid` | `Basis` sends `personal`, then `MediationKind` sends `mediationOptional` |
| `basis-commercial-mediation-kind-mediation-required` | `paid` | `Basis` sends `commercial`, then `MediationKind` sends `mediationRequired` |
| `basis-commercial-mediation-kind-mediation-optional` | `paid` | `Basis` sends `commercial`, then `MediationKind` sends `mediationOptional` |
| `interest-added-invoice-due-channel-by-web` | `paid` | `InterestAdded` sends `invoiceDue`, then `Channel` sends `byWeb` |
| `interest-added-invoice-due-mediation-kind-mediation-required` | `paid` | `InterestAdded` sends `invoiceDue`, then `MediationKind` sends `mediationRequired` |
| `interest-added-invoice-due-mediation-kind-mediation-optional` | `paid` | `InterestAdded` sends `invoiceDue`, then `MediationKind` sends `mediationOptional` |
| `channel-by-web-mediation-kind-mediation-required` | `paid` | `Channel` sends `byWeb`, then `MediationKind` sends `mediationRequired` |
| `channel-by-web-mediation-kind-mediation-optional` | `paid` | `Channel` sends `byWeb`, then `MediationKind` sends `mediationOptional` |
| `as-given` | `paid` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `consider-response-response-rejected-asked-again` | `paid` | `ConsiderResponse` sends `responseRejected`; asked again first (a needed answer left blank, a cancel declined): `Debt`, `Response`, `Mediation` (speculative) |
| `mediation-offer-no-mediation-asked-again` | `paid` | `MediationOffer` sends `noMediation` back to `PrepareHearing` once; asked again first (a needed answer left blank, a cancel declined): `PrepareHearing` (speculative) |
| `question-debtor-means-known-asked-again` | `paid` | `QuestionDebtor` sends `meansKnown` back to `ChooseEnforcement` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `QuestionDebtor` (speculative) |

Notes:
- no writer of claimInterest before it is read
- no writer of severalRates before it is read
- no writer of claimTotal before it is read
- no writer of owed before it is read
- path channel-by-post-arm-2 dropped: not realizable by the generated data (Basis sends personal, not amountUnknown)
- path channel-by-post-arm-3 dropped: not realizable by the generated data (Basis sends personal, not amountUnknown)
- path channel-by-post-arm-5 dropped: not realizable by the generated data (Basis sends personal, not amountUnknown)
- path bailiff-visit-visit-short-sets dropped: not realizable by the generated data (BailiffVisit sends reask, not visitShort)
- path order-result-order-short-sets dropped: not realizable by the generated data (OrderResult sends reask, not orderShort)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `whoRecords` | Who enters what the defendant, the court, the mediator and the bailiff did: they themselves, or the business from their letters and calls? | Only the business. This is practice, not text: it is the business's own process, and the defendant, court, mediator and bailiff answer by letter, email or phone ("You'll be sent a letter or email telling you the date they need to respond by"), so the business records what they did. | fact | The only role is business: RespondBy, Response, AwaitPayment, Mediation, Hearing, AppealDecision, Judgment, AwaitOrder, QuestionDebtor, BailiffRequest, BailiffVisit and OrderResult are its forms, recording what the others did. |
| `breathingSpace` | What does the business do when told the customer is in a Breathing Space? | Wait until it is over, then go on. The text says the protection is temporary ("temporarily protected from creditors") and bars claiming and enforcing meanwhile ("You cannot make a claim", "You cannot enforce a judgment"). Resuming afterwards is practice: the pause does not by itself cancel the debt. | fact | Protection and BreathingBeforeClaim before the claim; ChooseEnforcement and BreathingBeforeEnforcement before enforcing. |
| `lostClaim` | How does the run end when the claim is lost or struck out? | The debt can no longer be collected. A lost or struck-out claim is not the business choosing to give up, and it leaves no court route to the money (subject to any appeal). | assume | Hearing struckOut, Appeal appealTimeOver and AppealDecision appealLost end at notCollectable. |
| `afterAppeal` | What follows an appeal? | Its decision is recorded: either an order to pay, or the debt can no longer be collected. This lets the run continue to payment or enforcement as the process intends, whereas ending when the business appeals would leave the outcome unknown. | assume | AppealDecision: appealWon goes to AwaitOrder, appealLost to notCollectable. |
| `whenUncollectable` | When can a debt with a judgment no longer be collected? | When the business says nothing is left to collect; it may try any way, in any order, as often as it likes. The text offers the enforcement methods as alternatives with no order or limit ("You can then decide if you want the court to take further action"), subject to each method's own conditions, such as amount limits, and a court fee each time. | assume | ChooseEnforcement: every way is offered each time; nothingToCollect ends at notCollectable. |
| `partPayment` | What happens when enforcement collects only part of the money? | The rest stays owed and the business chooses again. This is practice, not text: a part payment only reduces the judgment debt, and the balance can still be enforced. | fact | BailiffVisit visitShort and OrderResult orderShort set owed to the rest and return to ChooseEnforcement. |
| `notLateYet` | What happens when the payment turns out not to be late yet? | The run waits until the business says the payment is late. The decision to claim has only come early and the debt is still owed, so ending it as given up would be wrong. | assume | Lateness notLate goes to NotLateYet, which waits for the business. |
| `paymentWait` | How long does the business wait for an agreed or ordered payment before it acts? | As long as it decides, once any agreed or ordered payment date has passed. The text sets no extra waiting period before acting, so how patient to be is the creditor's call. | assume | AwaitPayment and AwaitOrder have no deadline; their messages say to answer once the payment date has passed. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Payment is recorded at the steps where it is awaited (the new invoice, the response, the agreement, the order, the enforcement), not at every moment: The model has one stop at any point, which is giving up; a payment in between is recorded at the next of these steps. (source: "What to do if you get paid")
- Interest that goes on building after the figures were worked out is not reckoned again; the amount the court awards is entered instead: The figures are worked out once, before the claim; the online service and the court settle the final interest. (source: "Interest can continue to build up until your claim is paid, settled or decided by the court")
- The payment date is entered as a number of days, not worked out from dates: The rules the model writes have no date of today to count from. (source: "the number of days the debt has been overdue")

## Assumptions and ambiguities

- Daily interest is rounded to the penny before it is multiplied by the days: The guide's two examples do so (22p x 50 = £11, 23p x 50 = £11.50). (source: "50 x 0.22 = 11")
- An estimated or blank amount carries no separate interest or recovery costs: The court decides the amount and the interest then, and the estimate is the amount claimed. (source: "The court will decide how much you’re owed and any interest that applies to your claim")
- An estimated amount counts as unspecified (form N227): The guide does not say which form an estimate takes; the court decides the amount. (source: "use request for judgment form N227 if you claimed an unspecified amount using a claim form")
- A blank claim is treated as one above £10,000 for mediation: It pays the highest fee and no amount shows it to be small. (source: "If your claim is more than £10,000")
- The 30-day rule also dates a debt of a private person, and a contract's rate replaces the usual 8%: The guide gives no other rule for a person. (source: "The rate is usually 8%")
- A public authority or government department is charged by the late payment rules: The guide names public authorities in them. (source: "You cannot use a lower interest rate if you have a contract with public authorities")
- An online claim with MC in its number was made in Civil Money Claims, any other in Money Claim Online: The guide tells the two apart by the number when enforcing. (source: "If your reference number has ‘MC’ in it")
- Money that arrived ends the run as paid even when the notice to the defendant is not confirmed: The debt is paid by then. (source: "Tell the defendant when you’ve received their payment")
- When the business agrees with an amount or terms the defendant names, the run waits for that payment: The guide only says what follows a disagreement. (source: "If you disagree with the response")

## Out of scope

- The Welsh version of the guide and forms, call charges and opening hours: They change no step. (source: "This guide is also available in Welsh")
- Claims in Scotland and Northern Ireland: The business is in England; the first form says so. (source: "There’s a different process to make a court claim in Scotland")
- Updating claims made before 8 October 2024 for £10,000 to £25,000: Every run makes a new claim, after that date. (source: "If you made your claim before 8 October 2024")
- The licence and the list of references: They describe the text, not the process. (source: "Contains public sector information")
- Bringing a friend, relative or solicitor to mediation: The business may do so without the process changing. (source: "You can have someone with you during your mediation appointment")
- The room of the hearing and the copy of the decision by post: The court's own arrangements; no act of the business follows. (source: "The court will also send you a copy of the decision by post")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 3955 lines of JSON; 1 process(es), 42 leaves (0 agent), 46 states with composites;
- library: 102 generated files, 26761 lines; 96 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% MoneyClaim
sequenceDiagram
  participant MoneyClaim as MoneyClaim
  actor role_business as business
  Note over MoneyClaim: Reckoning
  MoneyClaim->>role_business: Debt: asks debt
  role_business-->>MoneyClaim: answers debt
  MoneyClaim->>role_business: NotLateYet: asks notLateYet
  role_business-->>MoneyClaim: answers notLateYet
  MoneyClaim->>role_business: PersonalInterest: asks personalInterest
  role_business-->>MoneyClaim: answers personalInterest
  MoneyClaim->>role_business: CommercialCharges: asks commercialCharges
  role_business-->>MoneyClaim: answers commercialCharges
  Note over MoneyClaim: again: Lateness —lateByLaw→ Basis
  Note over MoneyClaim: again: NotLateYet —lateNow→ Basis
  Note over MoneyClaim: again: PersonalInterest —interestSettled→ Reckon
  Note over MoneyClaim: again: CommercialCharges —chargesSettled→ Reckon
  MoneyClaim->>role_business: NewInvoice: asks newInvoice
  role_business-->>MoneyClaim: answers newInvoice
  Note over MoneyClaim: Claiming
  MoneyClaim->>role_business: Protection: asks protection
  role_business-->>MoneyClaim: answers protection
  MoneyClaim->>role_business: ClaimFacts: asks claimFacts
  role_business-->>MoneyClaim: answers claimFacts
  MoneyClaim->>role_business: BreathingBeforeClaim: asks breathingBeforeClaim
  role_business-->>MoneyClaim: answers breathingBeforeClaim
  MoneyClaim->>role_business: ClaimPost: asks claimPost
  role_business-->>MoneyClaim: answers claimPost
  MoneyClaim->>role_business: ClaimOnline: asks claimOnline
  role_business-->>MoneyClaim: answers claimOnline
  Note over MoneyClaim: again: BreathingBeforeClaim —claimProtectionOver→ ClaimFacts
  MoneyClaim->>role_business: RespondBy: asks respondBy
  role_business-->>MoneyClaim: answers respondBy
  MoneyClaim->>role_business: Response: asks response
  role_business-->>MoneyClaim: answers response
  MoneyClaim->>role_business: TellPaid: asks tellPaid
  role_business-->>MoneyClaim: answers tellPaid
  MoneyClaim->>role_business: AwaitPayment: asks awaitPayment
  role_business-->>MoneyClaim: answers awaitPayment
  MoneyClaim->>role_business: ConsiderResponse: asks considerResponse
  role_business-->>MoneyClaim: answers considerResponse
  MoneyClaim->>role_business: Questionnaire: asks questionnaire
  role_business-->>MoneyClaim: answers questionnaire
  MoneyClaim->>role_business: RequestJudgment: asks requestJudgment
  role_business-->>MoneyClaim: answers requestJudgment
  MoneyClaim->>role_business: PrepareHearing: asks prepareHearing
  role_business-->>MoneyClaim: answers prepareHearing
  MoneyClaim->>role_business: Judgment: asks judgment
  role_business-->>MoneyClaim: answers judgment
  MoneyClaim->>role_business: Hearing: asks hearing
  role_business-->>MoneyClaim: answers hearing
  MoneyClaim->>role_business: Mediation: asks mediation
  role_business-->>MoneyClaim: answers mediation
  MoneyClaim->>role_business: MediationOffer: asks mediationOffer
  role_business-->>MoneyClaim: answers mediationOffer
  MoneyClaim->>role_business: AwaitOrder: asks awaitOrder
  role_business-->>MoneyClaim: answers awaitOrder
  MoneyClaim->>role_business: Appeal: asks appeal
  role_business-->>MoneyClaim: answers appeal
  MoneyClaim->>role_business: ExplainAbsence: asks explainAbsence
  role_business-->>MoneyClaim: answers explainAbsence
  Note over MoneyClaim: Enforcing
  MoneyClaim->>role_business: ChooseEnforcement: asks chooseEnforcement
  role_business-->>MoneyClaim: answers chooseEnforcement
  MoneyClaim->>role_business: QuestionDebtor: asks questionDebtor
  role_business-->>MoneyClaim: answers questionDebtor
  MoneyClaim->>role_business: ApplyOrder: asks applyOrder
  role_business-->>MoneyClaim: answers applyOrder
  MoneyClaim->>role_business: BreathingBeforeEnforcement: asks breathingBeforeEnforcement
  role_business-->>MoneyClaim: answers breathingBeforeEnforcement
  MoneyClaim->>role_business: ApplyWarrant: asks applyWarrant
  role_business-->>MoneyClaim: answers applyWarrant
  MoneyClaim->>role_business: ChooseCourt: asks chooseCourt
  role_business-->>MoneyClaim: answers chooseCourt
  MoneyClaim->>role_business: OrderResult: asks orderResult
  role_business-->>MoneyClaim: answers orderResult
  MoneyClaim->>role_business: BailiffRequest: asks bailiffRequest
  role_business-->>MoneyClaim: answers bailiffRequest
  MoneyClaim->>role_business: BailiffVisit: asks bailiffVisit
  role_business-->>MoneyClaim: answers bailiffVisit
  Note over MoneyClaim: again: ChooseEnforcement —accountChosen→ ApplyOrder
  Note over MoneyClaim: again: ChooseEnforcement —propertyChosen→ ApplyOrder
  Note over MoneyClaim: again: QuestionDebtor —meansKnown→ ChooseEnforcement
  Note over MoneyClaim: again: WarrantCourt —countyOnly→ ApplyWarrant
  Note over MoneyClaim: again: WarrantCourt —highOnly→ ApplyWarrant
  Note over MoneyClaim: again: BreathingBeforeEnforcement —debtorProtectionOver→ ChooseEnforcement
  Note over MoneyClaim: again: ChooseCourt —countyChosen→ ApplyWarrant
  Note over MoneyClaim: again: ChooseCourt —highChosen→ ApplyWarrant
  Note over MoneyClaim: again: OrderResult —orderShort→ ChooseEnforcement
  Note over MoneyClaim: again: BailiffRequest —bailiffTimeOver→ BailiffVisit
  Note over MoneyClaim: again: BailiffVisit —visitShort→ ChooseEnforcement
  MoneyClaim->>role_business: AppealDecision: asks appealDecision
  role_business-->>MoneyClaim: answers appealDecision
  Note over MoneyClaim: again: NewInvoice —invoiceSent→ Claiming
  Note over MoneyClaim: again: Claiming —claimedByPost→ RespondBy
  Note over MoneyClaim: again: Response —amountDisputed→ ConsiderResponse
  Note over MoneyClaim: again: Response —noResponse→ RequestJudgment
  Note over MoneyClaim: again: Response —responseOverdue→ RequestJudgment
  Note over MoneyClaim: again: AwaitPayment —agreedSumPaid→ TellPaid
  Note over MoneyClaim: again: AwaitPayment —judgmentWanted→ RequestJudgment
  Note over MoneyClaim: again: ConsiderResponse —responseAccepted→ AwaitPayment
  Note over MoneyClaim: again: ConsiderResponse —responseRejected→ Questionnaire
  Note over MoneyClaim: again: Questionnaire —noQuestionnaire→ MediationKind
  Note over MoneyClaim: again: PrepareHearing —lawyerEngaged→ Hearing
  Note over MoneyClaim: again: PrepareHearing —speakerAsked→ Hearing
  Note over MoneyClaim: again: PrepareHearing —settledBeforeHearing→ AwaitPayment
  Note over MoneyClaim: again: Hearing —claimWon→ AwaitOrder
  Note over MoneyClaim: again: Mediation —mediationSettled→ AwaitPayment
  Note over MoneyClaim: again: Mediation —mediationFailed→ PrepareHearing
  Note over MoneyClaim: again: MediationOffer —courtMediation→ Mediation
  Note over MoneyClaim: again: MediationOffer —independentMediation→ Mediation
  Note over MoneyClaim: again: MediationOffer —noMediation→ PrepareHearing
  Note over MoneyClaim: again: AwaitOrder —orderPaid→ TellPaid
  Note over MoneyClaim: again: ExplainAbsence —absenceExplained→ PrepareHearing
  Note over MoneyClaim: again: Enforcing —bailiffPaid→ TellPaid
  Note over MoneyClaim: again: Enforcing —visitCollected→ TellPaid
  Note over MoneyClaim: again: Enforcing —orderCollected→ TellPaid
  Note over MoneyClaim: again: AppealDecision —appealWon→ AwaitOrder
```

