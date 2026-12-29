# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3548 lines) into 111 files (23121 lines). 86 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Refund
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Refund 135 pairs, 69 covering routes; 16 ms)
cases: ok (53 table leaves, 6951 cases, 81 from cases.json; 522 ms)
  warning   NO CASE Refund/PayBack/WasPaid: payGivenUp: no case makes its rule hold (when true && (has(vars.payRounds) ? int(vars.payRounds) : 0) >= 5); unproved: the witness route's data could not be built (the search for its data stopped after 1000 steps)
  unreached Refund/PayBack/WasPaid: rule 4 (payGivenUp) never holds in 929 cases
  paths-needed: 19 crossings, 18 covered, 1 no path checks; keep 2 of 70 paths: real-as-given, show-missing-missing-closed
  NEEDED      Refund: var acceptedReminderProblem (RemindMara, RemindMaraAgain → StoppedRemindMaraAgainPause): no path checks it where it is used
  branches: 19 decision branches, 19 taken by a path
PASS       as-given (refunded)
PASS       ask-mara-mara-approved (refunded)
PASS       ask-mara-mara-declined (notRefunded)
PASS       ask-mara-mara-refused-asked-again (notRefunded)
PASS       ask-mara-mara-refused (notRefunded)
PASS       count-days-bad-day (wentWrong)
PASS       count-days-count-down (wentWrong)
PASS       count-days-pause-count-days-again (refunded)
PASS       find-earlier-earlier-down (wentWrong)
PASS       find-earlier-earlier-refused (wentWrong)
PASS       find-earlier-pause-find-earlier-again (refunded)
PASS       look-after-after-down-cannot-tell (wentWrong)
PASS       look-after-after-refused-cannot-tell (wentWrong)
PASS       look-after-pause-look-after-again (refunded)
PASS       look-again-again-down (wentWrong)
PASS       look-again-again-refused (wentWrong)
PASS       look-again-pause-look-again-again (refunded)
PASS       look-up-look-up-down (wentWrong)
PASS       look-up-look-up-refused (wentWrong)
PASS       look-up-pause-look-up-again (refunded)
PASS       mail-amount-amount-down-part-missing (paidUnfinished)
PASS       mail-amount-amount-refused-part-missing (paidUnfinished)
PASS       mail-amount-pause-mail-amount-again (refunded)
PASS       mail-mara-failed (wentWrong)
PASS       mail-mara-mara-mail-down (wentWrong)
PASS       mail-mara-mara-mail-refused (wentWrong)
PASS       mail-mara-pause-mail-mara-again (wentWrong)
PASS       mail-no-pause-mail-no-again (notRefunded)
PASS       mail-no-why-down (wentWrong)
PASS       mail-no-why-refused (wentWrong)
PASS       not-refunded (notRefunded)
PASS       note-order-note-down-part-missing (paidUnfinished)
PASS       note-order-note-refused-part-missing (paidUnfinished)
PASS       note-order-pause-note-order-again (refunded)
PASS       paid-unfinished (paidUnfinished)
PASS       pay-money-card-expired (wentWrong)
PASS       pay-money-pause-pay-money-again (refunded)
PASS       pay-money-pay-refused (wentWrong)
PASS       pay-rounds-bound (wentWrong)
PASS       pay-rounds-twice (wentWrong)
PASS       refunded (refunded)
PASS       rules-already-refunded (notRefunded)
PASS       rules-delivery-ahead (notRefunded)
PASS       rules-no-amount (notRefunded)
PASS       rules-too-late (notRefunded)
PASS       rules-too-much (notRefunded)
PASS       show-mara-trouble-closed (wentWrong)
PASS       show-missing-missing-closed (paidUnfinished)
PASS       size-large-was-paid-cannot-tell (wentWrong)
PASS       size-large-was-paid-other-refund (notRefunded)
PASS       size-large-was-paid-pay-again (refunded)
PASS       still-once-paid-meanwhile (notRefunded)
PASS       stopped-count-days-pause (refunded)
PASS       stopped-find-earlier-pause (refunded)
PASS       stopped-look-after-pause (refunded)
PASS       stopped-look-again-pause (refunded)
PASS       stopped-look-up-pause (refunded)
PASS       stopped-mail-amount-pause (refunded)
PASS       stopped-mail-no-pause (notRefunded)
PASS       stopped-note-order-pause (refunded)
PASS       stopped-pay-money-pause (refunded)
PASS       tell-missing-failed (paidUnfinished)
PASS       tell-missing-missing-down (paidUnfinished)
PASS       tell-missing-missing-refused (paidUnfinished)
PASS       tell-missing-pause-tell-missing-again (paidUnfinished)
PASS       was-paid-cannot-tell (wentWrong)
PASS       was-paid-other-refund (notRefunded)
PASS       was-paid-paid-after-all (refunded)
PASS       went-wrong (wentWrong)
  unproved  Refund: 32 of 135 pair(s) no path's trace takes, each on a covering route: Approval/AskMara:deadlinePassed, Approval/AskMaraLate:dayPassed, Approval/RemindMara:reminderSent, Approval/RemindMara:reminderRefused, Approval/RemindMara:reminderDown, Approval/RemindMara:remindMaraLater, Approval/RemindMara:failed, Approval/AskMaraAgain:maraApproved, Approval/AskMaraAgain:maraRefused, Approval/AskMaraAgain:maraDeclined, Approval/AskMaraAgain:deadlinePassed, Approval/AskMaraAgain:reask …
(the paths a deadline ends, the timers shortened:)
PASS       ask-jonas-jonas-approved (refunded)
PASS       ask-jonas-jonas-declined (notRefunded)
PASS       ask-jonas-jonas-refused (notRefunded)
PASS       ask-mara-again-mara-approved (refunded)
PASS       ask-mara-again-mara-declined (notRefunded)
PASS       ask-mara-again-mara-refused (notRefunded)
PASS       ask-mara-last-mara-approved (refunded)
PASS       ask-mara-last-mara-declined (notRefunded)
PASS       ask-mara-last-mara-refused (notRefunded)
PASS       remind-mara-again-pause-remind-mara-again-again (refunded)
PASS       remind-mara-again-second-reminder-down (refunded)
PASS       remind-mara-again-second-reminder-refused (refunded)
PASS       remind-mara-pause-remind-mara-again (refunded)
PASS       remind-mara-reminder-down (refunded)
PASS       remind-mara-reminder-refused (refunded)
PASS       stopped-remind-mara-again-pause (refunded)
PASS       stopped-remind-mara-pause (refunded)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `ask-mara-again-mara-approved`, `ask-mara-again-mara-refused`, `ask-mara-again-mara-declined`, `ask-mara-last-mara-approved`, `ask-mara-last-mara-refused`, `ask-mara-last-mara-declined`, `ask-jonas-jonas-approved`, `ask-jonas-jonas-refused`, `ask-jonas-jonas-declined`, `remind-mara-pause-remind-mara-again`, `remind-mara-again-pause-remind-mara-again-again`, `stopped-remind-mara-pause`, `stopped-remind-mara-again-pause`, `remind-mara-reminder-refused`, `remind-mara-reminder-down`, `remind-mara-again-second-reminder-refused`, `remind-mara-again-second-reminder-down`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Refund/AllDone: allTold → the end refunded: sent as refunded
EVENT   Refund/TellMissing: missingTold → the end paidUnfinished: sent as paidUnfinished
EVENT   Refund/ShowMissing: missingSeen → the end paidUnfinished: sent as paidUnfinished
EVENT   Refund/ShowMissing: missingClosed → the end paidUnfinished: sent as paidUnfinished
EVENT   Refund/MailNo: whyMailed → the end notRefunded: sent as notRefunded
EVENT   Refund/MailMara: maraTold → the end wentWrong: sent as wentWrong
EVENT   Refund/ShowMara: troubleSeen → the end wentWrong: sent as wentWrong
EVENT   Refund/ShowMara: troubleClosed → the end wentWrong: sent as wentWrong
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 2 | 3 | 0 |
| 1 | results | 4 | 2 | 0 |
| 1 | words | 1 | 2 | 0 |
| 2 | bounds | 0 | 0 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 0 | 0 | 0 |

Sent to the writer:

- high `Refund/PayBack/PayMoneyPause`: payments.refund has no protection against a second call, yet after `payMoneyLater` (no answer) or `failed` (stopped), PayMoneyPause goes straight back to PayMoney without LookAgain/StillOnce, and the call also has `times: 5`. If the first attempt paid but its answer was lost, the run pays the customer again. (it says: "A customer must never get the money twice") Suggested: Make PayMoney a single attempt and send every retry through a fresh look at the order's refunds. A refund found after our own attempt must count as paid (go to Confirm, or to TellMara), not take `paidMeanwhile`, which would mail the customer that there is no refund.
- high `Refund/TellMara and Refund/Confirm/TellMissing`: `maraMailDown`/`maraMailRefused` and `missingDown`/`missingRefused` go straight to the end, so Mara never hears of the fault, and paidUnfinished even states "Mara was told". This will happen when the mail system is down: the customer's mail fails, then the mail to Mara fails too. (it says: "If something goes wrong on the way, Mara has to hear about it") Suggested: When the mail to Mara fails, put the problem to her by a route that does not use mail (a task for the support lead) or keep retrying, and end with "Mara was told" only once she was.
- high `Refund/PayBack/PayMoneyPause`: `payments.refund` has no protection against a second call, yet after `payMoneyLater` (no answer) or an agent stop (`StoppedPayMoneyPause`) the run goes from `PayMoneyPause` straight back to `PayMoney` without reading `payments.refunds`. If the unanswered or interrupted call had paid, the customer is paid again, and the first payment appears in no record, note or mail. (it says: "A customer must never get the money twice") Suggested: Read the payment system again before every new attempt, and treat a refund that this run's own attempt made as paid (take its id, go to Confirm), not as `paidMeanwhile`, which would mail the customer that there is no refund.
- high `Refund/TellMissing`: On `missingRefused` or `missingDown` the run goes to `EndPaidUnfinished` and ends as paidUnfinished, described as "Mara was told", although the mail to Mara did not go out. `problem` does not say so either, so the missing note or customer mail is left and the report claims Mara knows. (it says: "If something goes wrong on the way, Mara has to hear about it.") Suggested: On these two events, reach Mara another way (such as a form for the support lead), or at least record in `problem` that Mara could not be mailed and end with an end that does not claim she was told.
- high `Refund/TellMara`: `maraMailRefused` and `maraMailDown` lead to the same `EndWentWrong` as `maraTold`, and `problem` is not changed. The run ends as "Mara has to look" with nothing having reached Mara or recording that the mail failed, so a failed payment or an unmailed refusal can lie unnoticed. (it says: "If something goes wrong on the way, Mara has to hear about it.") Suggested: Handle a failed mail to Mara separately: reach Mara by a form, or record in `problem` that Mara was not told and end differently.
- low `Refund`: When `MailNo` fails (`whyRefused` or `whyDown`), the run ends as wentWrong with `why` still in its results, while the outcome says `why` holds the reason the customer was mailed. A caller reading the result would take the customer as told when they were not. Suggested: Word the outcome and the `why` result so that `why` counts as mailed only on notRefunded, or clear `why` after the mail to Mara has quoted it.
- medium `Refund/TellMara, Refund/TellMissing`: `approval` (who approved and what they wrote) is read only by NoteOrder. When the payment fails after an approval (for example cardExpired, payRefused or payDown), TellMara does not say that the refund was approved, by whom, or with what comment; when the note fails, TellMissing drops it too. The approver's words then reach nobody, and Mara may ask for an approval again or pay by hand without the condition written in the comment. (it says: "If something goes wrong on the way, Mara has to hear about it.") Suggested: Give TellMara and TellMissing `approval` as an optional input and add it to the mail text when it is set.
- medium `Refund/PayBack/LookAfter`: After an unanswered `payments.refund` (`payDown`, PayWait), a failed listing (`afterRefused` or `afterDown`) overwrites `problem` with the listing error alone. TellMara and the run's result then never say that a payment was asked for and may have gone through; the mail is the same as when no payment was tried (only the general advice to look in the payment system), so the customer may have the money with no record of the attempt. (it says: "If something goes wrong on the way, Mara has to hear about it.") Suggested: On `afterRefused` and `afterDown`, set `problem` and `acceptedProblem` to say that a payment of the amount was asked for, got no answer and may have been made, followed by the listing error.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Refund (all `Stopped…Pause` states and `TellMara`/`TellMissing` `failed`)`: Every `failed` of a call leads to a 10-minute pause and the same call again, with no count. A call that keeps stopping loops forever: the run never reaches TellMara or TellMissing, or a reminder step never gets on to Jonas, and after a payment the customer may never be told. (it says: "If something goes wrong on the way, Mara has to hear about it") Suggested: Count the stops and, after a few, take the step's `down` route so that the run goes on and Mara is told.
- medium `Refund/Approval/AskMara, AskMaraAgain, AskMaraLast and Refund/AskJonas`: If Mara or Jonas turns the form down (`declined`), the run treats it as a no and mails the customer the made-up reason "The refund was not approved.", although nobody said no or gave a reason. Mara can decline on day one, so the request is refused without reaching Jonas. (it says: "If they say no, the customer gets a mail with the reason they gave.") Suggested: Do not treat a declined form as a refusal: ask again or hand it on (Mara's to Jonas, Jonas's back to him or to Mara as a problem), and refuse only on a reject with a written reason.
- low `Refund/Approval/RemindMara, RemindMaraAgain`: A refused or undelivered reminder is only mentioned in the text of Mara's next approval form. If she does not open it, Jonas decides and the run can end as refunded without Mara ever being told that a reminder failed. (it says: "If something goes wrong on the way, Mara has to hear about it") Suggested: Carry reminderProblem into a message Mara gets after the approval phase, for example a mail or task sent when she stayed silent.
- medium `Refund/Approval/AskMara (also AskMaraAgain, AskMaraLast, AskJonas)`: When Mara or Jonas turns the form down, the run treats it as a no and mails the customer the made-up reason "The refund was not approved." Neither approver said no or gave a reason. (it says: "If they say no, the customer gets a mail with the reason they gave.") Suggested: Do not treat a turned-down form as a refusal: ask again or pass it on (to Jonas, or to Mara as something gone wrong), and mail a refusal only with a reason the approver wrote.
- low `Refund/Approval/RemindMaraAgain`: A reminder that could not be mailed is kept only in `reminderProblem`, shown inside Mara's next form, and no decision reads it. If Mara does not answer, Jonas decides and the run can end as refunded with Mara never having heard that the reminders failed and no result naming it. (it says: "If something goes wrong on the way, Mara has to hear about it.") Suggested: Carry `reminderProblem` to the end of the run and have it mailed to Mara and named in `problem`.
- medium `Refund/AskMara, AskMaraAgain, AskMaraLast, AskJonas`: A form that Mara or Jonas turns down (status `declined`) is treated as a refusal of the refund, although that person gave no 'no' and no reason. The run mails the customer the invented reason "The refund was not approved." and ends notRefunded; a decline by Mara never reaches Jonas, and nobody is asked what the reason is. (it says: "If they say no, the customer gets a mail with the reason they gave.") Suggested: Do not read a declined form as a no: pass a decline by Mara on to Jonas, and on a decline by Jonas tell Mara through TellMara, so that only a reject with a written reason is mailed to the customer.
- medium `Refund/TellMissing, Refund/TellMara`: When the mail to Mara is refused or the mail system stays down (missingRefused, missingDown, maraMailRefused, maraMailDown), the run goes straight to its end and Mara never gets the problem, including a refusal reason the customer never received. On the paid route it ends as paidUnfinished, whose description states "Mara was told", which is false. (it says: "If something goes wrong on the way, Mara has to hear about it.") Suggested: On a failed mail to Mara, put the problem to the support lead in a form, or keep retrying, and end saying she was told only when she was.

## Findings

- unchecked `needed:Refund`: var acceptedReminderProblem (RemindMara, RemindMaraAgain → StoppedRemindMaraAgainPause): no path checks it where it is used
- owner `agent-failure:Refund.steps[TellMissing,RemindMara,RemindMaraAgain,NoteOrder,MailAmount,MailNo,MailMara,LookUp,CountDays,FindEarlier,LookAgain,PayMoney,LookAfter].next.failed`: when an agent step of Refund fails or cannot give a valid answer, the whole run ends failed: who is told what stopped it and what was done so far, and is that right for each, or does one keep what was done (a report, a hand-off)? TellMissing (losing refundId, problem); RemindMara (losing why); RemindMaraAgain (losing why); NoteOrder (losing refundId); MailAmount (losing refundId); MailNo (losing why); …
- owner `cycle-unbounded:Refund.loops`: LookUp → LookUpPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: CountDays → CountDaysPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: FindEarlier → FindEarlierPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: RemindMara → RemindMaraPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: RemindMaraAgain → RemindMaraAgainPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: LookAgain → LookAgainPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: NoteOrder → NoteOrderPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: MailAmount → MailAmountPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: TellMissing → TellMissingPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: MailNo → MailNoPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Refund.loops`: MailMara → MailMaraPause can repeat with no person in it and no bound: how many times, and what then?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `refunded` | `refunded` | the shortest route to the end `refunded` |
| `not-refunded` | `notRefunded` | the shortest route to the end `notRefunded` |
| `paid-unfinished` | `paidUnfinished` | the shortest route to the end `paidUnfinished` |
| `went-wrong` | `wentWrong` | the shortest route to the end `wentWrong` |
| `pay-rounds-bound` | `wentWrong` | loop `payRounds` taken 5 time(s), then `payGivenUp` |
| `count-days-bad-day` | `wentWrong` | `CountDays` sends `badDay` back to `MailMara` once |
| `count-days-count-down` | `wentWrong` | `CountDays` sends `countDown` back to `MailMara` once |
| `find-earlier-earlier-refused` | `wentWrong` | `FindEarlier` sends `earlierRefused` back to `MailMara` once |
| `find-earlier-earlier-down` | `wentWrong` | `FindEarlier` sends `earlierDown` back to `MailMara` once |
| `rules-already-refunded` | `notRefunded` | `Rules` sends `alreadyRefunded` back to `MailNo` once |
| `rules-too-late` | `notRefunded` | `Rules` sends `tooLate` back to `MailNo` once |
| `rules-delivery-ahead` | `notRefunded` | `Rules` sends `deliveryAhead` back to `MailNo` once |
| `rules-too-much` | `notRefunded` | `Rules` sends `tooMuch` back to `MailNo` once |
| `rules-no-amount` | `notRefunded` | `Rules` sends `noAmount` back to `MailNo` once |
| `ask-mara-mara-refused` | `notRefunded` | `AskMara` sends `maraRefused` back to `MailNo` once |
| `ask-mara-mara-declined` | `notRefunded` | `AskMara` sends `maraDeclined` back to `MailNo` once |
| `ask-mara-again-mara-approved` | `refunded` | `AskMaraAgain` sends `maraApproved` back to `LookAgain` once |
| `ask-mara-again-mara-refused` | `notRefunded` | `AskMaraAgain` sends `maraRefused` back to `MailNo` once |
| `ask-mara-again-mara-declined` | `notRefunded` | `AskMaraAgain` sends `maraDeclined` back to `MailNo` once |
| `ask-mara-last-mara-approved` | `refunded` | `AskMaraLast` sends `maraApproved` back to `LookAgain` once |
| `ask-mara-last-mara-refused` | `notRefunded` | `AskMaraLast` sends `maraRefused` back to `MailNo` once |
| `ask-mara-last-mara-declined` | `notRefunded` | `AskMaraLast` sends `maraDeclined` back to `MailNo` once |
| `ask-jonas-jonas-approved` | `refunded` | `AskJonas` sends `jonasApproved` back to `LookAgain` once |
| `ask-jonas-jonas-refused` | `notRefunded` | `AskJonas` sends `jonasRefused` back to `MailNo` once |
| `ask-jonas-jonas-declined` | `notRefunded` | `AskJonas` sends `jonasDeclined` back to `MailNo` once |
| `look-again-again-refused` | `wentWrong` | `LookAgain` sends `againRefused` back to `MailMara` once |
| `look-again-again-down` | `wentWrong` | `LookAgain` sends `againDown` back to `MailMara` once |
| `still-once-paid-meanwhile` | `notRefunded` | `StillOnce` sends `paidMeanwhile` back to `MailNo` once |
| `pay-money-card-expired` | `wentWrong` | `PayMoney` sends `cardExpired` back to `MailMara` once |
| `pay-money-pay-refused` | `wentWrong` | `PayMoney` sends `payRefused` back to `MailMara` once |
| `was-paid-cannot-tell` | `wentWrong` | `WasPaid` sends `cannotTell` back to `MailMara` once |
| `was-paid-paid-after-all` | `refunded` | `WasPaid` sends `paidAfterAll` back to `NoteOrder` once |
| `was-paid-other-refund` | `notRefunded` | `WasPaid` sends `otherRefund` back to `MailNo` once |
| `mail-no-why-refused` | `wentWrong` | `MailNo` sends `whyRefused` back to `MailMara` once |
| `mail-no-why-down` | `wentWrong` | `MailNo` sends `whyDown` back to `MailMara` once |
| `look-up-pause-look-up-again` | `refunded` | `LookUpPause` sends `lookUpAgain` back to `LookUp` twice, the second round with the same answers |
| `count-days-pause-count-days-again` | `refunded` | `CountDaysPause` sends `countDaysAgain` back to `CountDays` twice, the second round with the same answers |
| `find-earlier-pause-find-earlier-again` | `refunded` | `FindEarlierPause` sends `findEarlierAgain` back to `FindEarlier` twice, the second round with the same answers |
| `remind-mara-pause-remind-mara-again` | `refunded` | `RemindMaraPause` sends `remindMaraAgain` back to `RemindMara` twice, the second round with the same answers |
| `remind-mara-again-pause-remind-mara-again-again` | `refunded` | `RemindMaraAgainPause` sends `remindMaraAgainAgain` back to `RemindMaraAgain` twice, the second round with the same answers |
| `look-again-pause-look-again-again` | `refunded` | `LookAgainPause` sends `lookAgainAgain` back to `LookAgain` twice, the second round with the same answers |
| `pay-money-pause-pay-money-again` | `refunded` | `PayMoneyPause` sends `payMoneyAgain` back to `PayMoney` twice, the second round with the same answers |
| `look-after-pause-look-after-again` | `refunded` | `LookAfterPause` sends `lookAfterAgain` back to `LookAfter` twice, the second round with the same answers |
| `note-order-pause-note-order-again` | `refunded` | `NoteOrderPause` sends `noteOrderAgain` back to `NoteOrder` twice, the second round with the same answers |
| `mail-amount-pause-mail-amount-again` | `refunded` | `MailAmountPause` sends `mailAmountAgain` back to `MailAmount` twice, the second round with the same answers |
| `tell-missing-pause-tell-missing-again` | `paidUnfinished` | `TellMissingPause` sends `tellMissingAgain` back to `TellMissing` twice, the second round with the same answers |
| `mail-no-pause-mail-no-again` | `notRefunded` | `MailNoPause` sends `mailNoAgain` back to `MailNo` twice, the second round with the same answers |
| `mail-mara-pause-mail-mara-again` | `wentWrong` | `MailMaraPause` sends `mailMaraAgain` back to `MailMara` twice, the second round with the same answers |
| `stopped-look-up-pause` | `refunded` | `StoppedLookUpPause` sends `stoppedLookUpPause` back to `LookUpPause` once |
| `stopped-count-days-pause` | `refunded` | `StoppedCountDaysPause` sends `stoppedCountDaysPause` back to `CountDaysPause` once |
| `stopped-find-earlier-pause` | `refunded` | `StoppedFindEarlierPause` sends `stoppedFindEarlierPause` back to `FindEarlierPause` once |
| `stopped-remind-mara-pause` | `refunded` | `StoppedRemindMaraPause` sends `stoppedRemindMaraPause` back to `RemindMaraPause` once |
| `stopped-remind-mara-again-pause` | `refunded` | `StoppedRemindMaraAgainPause` sends `stoppedRemindMaraAgainPause` back to `RemindMaraAgainPause` once |
| `stopped-look-again-pause` | `refunded` | `StoppedLookAgainPause` sends `stoppedLookAgainPause` back to `LookAgainPause` once |
| `stopped-pay-money-pause` | `refunded` | `StoppedPayMoneyPause` sends `stoppedPayMoneyPause` back to `PayMoneyPause` once |
| `stopped-look-after-pause` | `refunded` | `StoppedLookAfterPause` sends `stoppedLookAfterPause` back to `LookAfterPause` once |
| `stopped-note-order-pause` | `refunded` | `StoppedNoteOrderPause` sends `stoppedNoteOrderPause` back to `NoteOrderPause` once |
| `stopped-mail-amount-pause` | `refunded` | `StoppedMailAmountPause` sends `stoppedMailAmountPause` back to `MailAmountPause` once |
| `stopped-mail-no-pause` | `notRefunded` | `StoppedMailNoPause` sends `stoppedMailNoPause` back to `MailNoPause` once |
| `look-up-look-up-refused` | `wentWrong` | `LookUp` sends `lookUpRefused` |
| `look-up-look-up-down` | `wentWrong` | `LookUp` sends `lookUpDown` |
| `ask-mara-mara-approved` | `refunded` | `AskMara` sends `maraApproved` |
| `remind-mara-reminder-refused` | `refunded` | `RemindMara` sends `reminderRefused` |
| `remind-mara-reminder-down` | `refunded` | `RemindMara` sends `reminderDown` |
| `remind-mara-again-second-reminder-refused` | `refunded` | `RemindMaraAgain` sends `secondReminderRefused` |
| `remind-mara-again-second-reminder-down` | `refunded` | `RemindMaraAgain` sends `secondReminderDown` |
| `tell-missing-missing-refused` | `paidUnfinished` | `TellMissing` sends `missingRefused` |
| `tell-missing-missing-down` | `paidUnfinished` | `TellMissing` sends `missingDown` |
| `tell-missing-failed` | `paidUnfinished` | `TellMissing` sends `failed` |
| `show-missing-missing-closed` | `paidUnfinished` | `ShowMissing` sends `paidUnfinished` (`missingClosed`), declined |
| `mail-mara-mara-mail-refused` | `wentWrong` | `MailMara` sends `maraMailRefused` |
| `mail-mara-mara-mail-down` | `wentWrong` | `MailMara` sends `maraMailDown` |
| `mail-mara-failed` | `wentWrong` | `MailMara` sends `failed` |
| `show-mara-trouble-closed` | `wentWrong` | `ShowMara` sends `wentWrong` (`troubleClosed`), declined |
| `pay-rounds-twice` | `wentWrong` | loop `payRounds` taken twice, then left before its bound |
| `size-large-was-paid-cannot-tell` | `wentWrong` | `Size` sends `large`, then `WasPaid` sends `cannotTell` |
| `size-large-was-paid-other-refund` | `notRefunded` | `Size` sends `large`, then `WasPaid` sends `otherRefund` |
| `size-large-was-paid-pay-again` | `refunded` | `Size` sends `large`, then `WasPaid` sends `payAgain` |
| `look-after-after-refused-cannot-tell` | `wentWrong` | `LookAfter` sends `afterRefused`; there `WasPaid` sends `cannotTell` |
| `look-after-after-down-cannot-tell` | `wentWrong` | `LookAfter` sends `afterDown`; there `WasPaid` sends `cannotTell` |
| `note-order-note-refused-part-missing` | `paidUnfinished` | `NoteOrder` sends `noteRefused`; there `AllDone` sends `partMissing` |
| `note-order-note-down-part-missing` | `paidUnfinished` | `NoteOrder` sends `noteDown`; there `AllDone` sends `partMissing` |
| `mail-amount-amount-refused-part-missing` | `paidUnfinished` | `MailAmount` sends `amountRefused`; there `AllDone` sends `partMissing` |
| `mail-amount-amount-down-part-missing` | `paidUnfinished` | `MailAmount` sends `amountDown`; there `AllDone` sends `partMissing` |
| `as-given` | `refunded` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `ask-mara-mara-refused-asked-again` | `notRefunded` | `AskMara` sends `maraRefused` back to `MailNo` once; asked again first (a needed answer left blank): `AskMara` (speculative) |

## Questions and answers

No question was asked: the source settles every route the model takes.

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- After an interrupted payment step the engine's own pause still leads back to PayMoney without passing LookAfter: The rest of the finding is fixed: PayMoney makes one attempt, and a lost answer goes through PayWait, LookAfter and WasPaid, where a refund of the same amount counts as paid. The pause after an interruption is made by the compiler, and a call cannot route it. There the protection is the operation's own: kit/operations.json declares payments.refund as repeat find, so a repeated call is to look in payments.refunds first and take the refund it finds. The model relies on that and cannot prove it. (source: "A customer must never get the money twice")
- After an interrupted payment step the engine's own pause still leads back to PayMoney without passing LookAfter: The rest of the finding is fixed: PayMoney makes one attempt, and a lost answer goes through PayWait, LookAfter and WasPaid, where a refund of the same amount counts as paid. The pause after an interruption is made by the compiler, and a call cannot route it. There the protection is the operation's own: kit/operations.json declares payments.refund as repeat find, so a repeated call is to look in payments.refunds first and take the refund it finds. The model relies on that and cannot prove it. (source: "A customer must never get the money twice")
- Two requests for one order at the very same moment are not locked against each other: No operation can reserve an order or a refund. The process looks for an earlier refund directly before it pays, the nearest that the payment system allows. (source: "A customer must never get the money twice")

## Assumptions and ambiguities

- An approver who turns the form down without an answer counts as a no, and the customer is told that the refund was not approved: The source knows only a yes and a no; no reason was given that could be passed on. (source: "If they say no, the customer gets a mail with the reason they gave")
- An amount that is not above zero does not qualify: There is nothing to pay back. (source: "We give money back only if the order was delivered at most 30 days ago, never more than the customer paid, and only once for each order")
- Any earlier refund of the order, a partial one too, rules out another: The source allows one refund for each order, whatever its amount. (source: "only once for each order")
- Mara and Jonas are asked by their forms; the reminders, and what went wrong, are mails first: The form is what asks a person; the source names mail for Mara only as a reminder and when something goes wrong. (source: "Jonas is jonas@lumenshop.example")
- Jonas's form has no deadline and sends no reminder: The source gives him all the time. (source: "He takes the time he needs")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Refund/LookUp` | code | undefined | undefined | `orderFound`, `noOrder`, `lookUpRefused`, `lookUpDown`, `lookUpLater` |
| `Refund/CountDays` | code | undefined | undefined | `daysCounted`, `badDay`, `countDown`, `countDaysLater` |
| `Refund/FindEarlier` | code | undefined | undefined | `earlierListed`, `earlierRefused`, `earlierDown`, `findEarlierLater` |
| `Refund/RemindMara` | code | undefined | undefined | `reminderSent`, `reminderRefused`, `reminderDown`, `remindMaraLater` |
| `Refund/RemindMaraAgain` | code | undefined | undefined | `secondReminderSent`, `secondReminderRefused`, `secondReminderDown`, `remindMaraAgainLater` |
| `Refund/LookAgain` | code | undefined | undefined | `listedAgain`, `againRefused`, `againDown`, `lookAgainLater` |
| `Refund/PayMoney` | code | undefined | undefined | `moneyPaid`, `cardExpired`, `payRefused`, `payDown`, `payMoneyLater` |
| `Refund/LookAfter` | code | undefined | undefined | `listedAfter`, `afterRefused`, `afterDown`, `lookAfterLater` |
| `Refund/NoteOrder` | code | undefined | undefined | `noted`, `noteRefused`, `noteDown`, `noteOrderLater` |
| `Refund/MailAmount` | code | undefined | undefined | `amountMailed`, `amountRefused`, `amountDown`, `mailAmountLater` |
| `Refund/TellMissing` | code | undefined | undefined | `missingTold`, `missingRefused`, `missingDown`, `tellMissingLater` |
| `Refund/MailNo` | code | undefined | undefined | `whyMailed`, `whyRefused`, `whyDown`, `mailNoLater` |
| `Refund/MailMara` | code | undefined | undefined | `maraTold`, `maraMailRefused`, `maraMailDown`, `mailMaraLater` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3548 lines of JSON; 1 process(es), 53 leaves (13 agent), 59 states with composites;
- library: 111 generated files, 23121 lines; 86 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Refund
sequenceDiagram
  participant Refund as Refund
  participant Refund_agent as Refund agent
  actor role_support_lead as support lead
  actor role_head_of_finance as head of finance
  Note over Refund: Qualify
  Refund->>Refund_agent: LookUp (order)
  Refund_agent-->>Refund: customerEmail, deliveredOn, paid, problem
  Refund->>Refund_agent: CountDays (deliveredOn)
  Refund_agent-->>Refund: daysAgo, problem
  Refund->>Refund_agent: FindEarlier (order)
  Refund_agent-->>Refund: earlierRefunds, problem
  Note over Refund: again: LookUpPause —lookUpAgain→ LookUp
  Note over Refund: again: StoppedLookUpPause —stoppedLookUpPause→ LookUpPause
  Note over Refund: again: CountDaysPause —countDaysAgain→ CountDays
  Note over Refund: again: StoppedCountDaysPause —stoppedCountDaysPause→ CountDaysPause
  Note over Refund: again: FindEarlierPause —findEarlierAgain→ FindEarlier
  Note over Refund: again: StoppedFindEarlierPause —stoppedFindEarlierPause→ FindEarlierPause
  Note over Refund: TellMara
  Refund->>Refund_agent: MailMara (amount, approval, customerReason, order, problem, supportMail, why)
  Refund_agent-->>Refund: mailToMara
  Refund->>role_support_lead: ShowMara: asks showMara
  role_support_lead-->>Refund: answers showMara
  Note over Refund: again: MailMara —maraMailDown→ ShowMara
  Note over Refund: again: MailMara —failed→ MailMaraPause
  Note over Refund: again: MailMaraPause —mailMaraAgain→ MailMara
  Refund->>Refund_agent: MailNo (customerEmail, order, why)
  Refund_agent-->>Refund: problem
  Note over Refund: Approval
  Refund->>role_support_lead: AskMara: asks askMara
  role_support_lead-->>Refund: answers askMara
  Refund->>Refund_agent: RemindMara (amount, customerReason, order, supportMail)
  Refund_agent-->>Refund: acceptedReminderProblem, reminderProblem
  Refund->>role_support_lead: AskMaraAgain: asks askMaraAgain
  role_support_lead-->>Refund: answers askMaraAgain
  Refund->>Refund_agent: RemindMaraAgain (amount, customerReason, order, supportMail)
  Refund_agent-->>Refund: acceptedReminderProblem, reminderProblem
  Refund->>role_support_lead: AskMaraLast: asks askMaraLast
  role_support_lead-->>Refund: answers askMaraLast
  Note over Refund: again: RemindMara —reminderRefused→ AskMaraAgain
  Note over Refund: again: RemindMara —reminderDown→ AskMaraAgain
  Note over Refund: again: RemindMaraPause —remindMaraAgain→ RemindMara
  Note over Refund: again: StoppedRemindMaraPause —stoppedRemindMaraPause→ RemindMaraPause
  Note over Refund: again: RemindMaraAgain —secondReminderRefused→ AskMaraLast
  Note over Refund: again: RemindMaraAgain —secondReminderDown→ AskMaraLast
  Note over Refund: again: RemindMaraAgainPause —remindMaraAgainAgain→ RemindMaraAgain
  Note over Refund: again: StoppedRemindMaraAgainPause —stoppedRemindMaraAgainPause→ RemindMaraAgainPause
  Note over Refund: PayBack
  Refund->>Refund_agent: LookAgain (order)
  Refund_agent-->>Refund: acceptedRefundsNow, problem, refundsNow
  Refund->>Refund_agent: PayMoney (amount, order, payMoneyCalls)
  Refund_agent-->>Refund: payMoneyCalls, payProblem, problem, refundId
  Refund->>Refund_agent: LookAfter (lookAfterCalls, order)
  Refund_agent-->>Refund: acceptedLookProblem, acceptedRefundsNow, lookAfterCalls, lookProblem, refundsNow
  Note over Refund: again: LookAgainPause —lookAgainAgain→ LookAgain
  Note over Refund: again: StoppedLookAgainPause —stoppedLookAgainPause→ LookAgainPause
  Note over Refund: again: PayMoneyPause —payMoneyAgain→ PayMoney
  Note over Refund: again: StoppedPayMoneyPause —stoppedPayMoneyPause→ PayMoneyPause
  Note over Refund: again: LookAfter —afterRefused→ WasPaid
  Note over Refund: again: LookAfter —afterDown→ WasPaid
  Note over Refund: again: WasPaid —payAgain→ PayMoney
  Note over Refund: again: LookAfterPause —lookAfterAgain→ LookAfter
  Note over Refund: again: StoppedLookAfterPause —stoppedLookAfterPause→ LookAfterPause
  Refund->>role_head_of_finance: AskJonas: asks askJonas
  role_head_of_finance-->>Refund: answers askJonas
  Note over Refund: Confirm
  Refund->>Refund_agent: NoteOrder (amount, approval, customerReason, order, refundId)
  Refund_agent-->>Refund: noteProblem
  Refund->>Refund_agent: MailAmount (amount, customerEmail, order)
  Refund_agent-->>Refund: mailProblem
  Refund->>Refund_agent: TellMissing (amount, approval, order, problem, supportMail)
  Refund_agent-->>Refund: mailToMara
  Refund->>role_support_lead: ShowMissing: asks showMissing
  role_support_lead-->>Refund: answers showMissing
  Note over Refund: again: NoteOrder —noteRefused→ MailAmount
  Note over Refund: again: NoteOrder —noteDown→ MailAmount
  Note over Refund: again: MailAmount —amountRefused→ AllDone
  Note over Refund: again: MailAmount —amountDown→ AllDone
  Note over Refund: again: NoteOrderPause —noteOrderAgain→ NoteOrder
  Note over Refund: again: StoppedNoteOrderPause —stoppedNoteOrderPause→ NoteOrderPause
  Note over Refund: again: MailAmountPause —mailAmountAgain→ MailAmount
  Note over Refund: again: StoppedMailAmountPause —stoppedMailAmountPause→ MailAmountPause
  Note over Refund: again: TellMissing —missingDown→ ShowMissing
  Note over Refund: again: TellMissing —failed→ TellMissingPause
  Note over Refund: again: TellMissingPause —tellMissingAgain→ TellMissing
  Note over Refund: again: Qualify —lookUpRefused→ TellMara
  Note over Refund: again: Qualify —lookUpDown→ TellMara
  Note over Refund: again: Qualify —badDay→ TellMara
  Note over Refund: again: Qualify —countDown→ TellMara
  Note over Refund: again: Qualify —earlierRefused→ TellMara
  Note over Refund: again: Qualify —earlierDown→ TellMara
  Note over Refund: again: Qualify —alreadyRefunded→ MailNo
  Note over Refund: again: Qualify —tooLate→ MailNo
  Note over Refund: again: Qualify —deliveryAhead→ MailNo
  Note over Refund: again: Qualify —tooMuch→ MailNo
  Note over Refund: again: Qualify —noAmount→ MailNo
  Note over Refund: again: MailNo —whyRefused→ TellMara
  Note over Refund: again: MailNo —whyDown→ TellMara
  Note over Refund: again: Approval —maraApproved→ PayBack
  Note over Refund: again: Approval —maraRefused→ MailNo
  Note over Refund: again: Approval —maraDeclined→ MailNo
  Note over Refund: again: MailNoPause —mailNoAgain→ MailNo
  Note over Refund: again: StoppedMailNoPause —stoppedMailNoPause→ MailNoPause
  Note over Refund: again: PayBack —againRefused→ TellMara
  Note over Refund: again: PayBack —againDown→ TellMara
  Note over Refund: again: PayBack —paidMeanwhile→ MailNo
  Note over Refund: again: PayBack —cardExpired→ TellMara
  Note over Refund: again: PayBack —payRefused→ TellMara
  Note over Refund: again: PayBack —cannotTell→ TellMara
  Note over Refund: again: PayBack —paidAfterAll→ Confirm
  Note over Refund: again: PayBack —otherRefund→ MailNo
  Note over Refund: again: PayBack —payGivenUp→ TellMara
  Note over Refund: again: AskJonas —jonasApproved→ PayBack
  Note over Refund: again: AskJonas —jonasRefused→ MailNo
  Note over Refund: again: AskJonas —jonasDeclined→ MailNo
```

