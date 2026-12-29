# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2742 lines) into 81 files (18674 lines). 58 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Invoice
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Invoice 93 pairs, 43 covering routes; 17 ms)
cases: ok (38 table leaves, 5566 cases, 56 from cases.json; 481 ms)
  paths-needed: 15 crossings, 15 covered, 0 no path checks; keep 2 of 50 paths: book-tries-bound, real-booked
  branches: 12 decision branches, 12 taken by a path
PASS       add-up-pause-add-up-again (booked)
PASS       add-up-sum-down (wentWrong)
PASS       add-up-sum-refused (wentWrong)
PASS       as-given (notBooked)
PASS       ask-omar-approved-sets-2 (booked)
PASS       ask-omar-approved-sets (booked)
PASS       ask-omar-rejected-2 (notBooked)
PASS       ask-omar-rejected-asked-again (notBooked)
PASS       ask-omar-rejected (notBooked)
PASS       book-ledger-refused (wentWrong)
PASS       book-month-closed (wentWrong)
PASS       book-pause-book-again (booked)
PASS       book-tries-bound (wentWrong)
PASS       book-tries-twice (booked)
PASS       booked (booked)
PASS       find-earlier-earlier-down (wentWrong)
PASS       find-earlier-looked-refused (wentWrong)
PASS       find-earlier-pause-find-earlier-again (booked)
PASS       find-supplier-pause-find-supplier-again (booked)
PASS       find-supplier-supplier-unknown (notBooked)
PASS       is-new-booked-before (notBooked)
PASS       lena-not-told (lenaNotTold)
PASS       lines-fit-does-not-add-up (notBooked)
PASS       lines-fit-not-euros (notBooked)
PASS       look-after-after-down (wentWrong)
PASS       look-after-looked-after-refused (wentWrong)
PASS       look-after-pause-look-after-again (booked)
PASS       look-again-again-down (wentWrong)
PASS       look-again-looked-again-refused (wentWrong)
PASS       look-again-pause-look-again-again (booked)
PASS       not-booked (notBooked)
PASS       read-mail-check-failed (wentWrong)
PASS       read-mail-failed (wentWrong)
PASS       read-mail-revised (booked)
PASS       still-new-booked-meanwhile (notBooked)
PASS       stopped-add-up-pause (booked)
PASS       stopped-book-pause (booked)
PASS       stopped-find-earlier-pause (booked)
PASS       stopped-find-supplier-pause (booked)
PASS       stopped-look-after-pause (booked)
PASS       stopped-look-again-pause (booked)
PASS       stopped-tell-broken-pause (wentWrong)
PASS       stopped-tell-wrong-pause (notBooked)
PASS       tell-broken-pause-tell-broken-again (wentWrong)
PASS       tell-broken-warning-down (lenaNotTold)
PASS       tell-broken-warning-refused (lenaNotTold)
PASS       tell-wrong-lena-down (lenaNotTold)
PASS       tell-wrong-pause-tell-wrong-again (notBooked)
PASS       went-wrong (wentWrong)
  unproved  Invoice: 13 of 93 pair(s) no path's trace takes, each on a covering route: Approval/AskOmar:unanswered, Approval/RemindOmar:reminded, Approval/RemindOmar:reminderRefused, Approval/RemindOmar:reminderDown, Approval/RemindOmar:remindOmarLater, Approval/RemindOmar:failed, Approval/TellNotReminded:lenaKnows, Approval/TellNotReminded:lenaKnowsRefused, Approval/TellNotReminded:lenaKnowsDown, Approval/TellNotReminded:tellNotRemindedLater, Approval/TellNotReminded:failed, Approval/RemindOmarPause:remindOmarAgain …
(the paths a deadline ends, the timers shortened:)
PASS       remind-omar-failed (booked)
PASS       remind-omar-pause-remind-omar-again (booked)
PASS       remind-omar-reminded (booked)
PASS       remind-omar-reminder-down (booked)
PASS       tell-not-reminded-failed (booked)
PASS       tell-not-reminded-lena-knows-down (booked)
PASS       tell-not-reminded-lena-knows-refused (booked)
PASS       tell-not-reminded-lena-knows (booked)
PASS       tell-not-reminded-pause-tell-not-reminded-again (booked)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `remind-omar-reminded`, `tell-not-reminded-lena-knows`, `tell-not-reminded-lena-knows-refused`, `tell-not-reminded-lena-knows-down`, `remind-omar-pause-remind-omar-again`, `tell-not-reminded-pause-tell-not-reminded-again`, `remind-omar-reminder-down`, `remind-omar-failed`, `tell-not-reminded-failed`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Invoice/Landed: landed → the end booked: sent as booked
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 2 | 0 |
| 1 | results | 3 | 1 | 0 |
| 1 | words | 2 | 0 | 0 |
| 2 | bounds | 3 | 0 | 0 |
| 2 | results | 4 | 0 | 0 |
| 2 | words | 3 | 0 | 0 |

Sent to the writer:

- critical `Invoice/Booking/BookPause`: When `ledger.book` gets no answer (`bookLater`) or the step fails (`failed`, through StoppedBookPause), BookPause goes straight back to Book without looking in the ledger, although the operation has no protection against a second call. If the first call did book and only its answer was lost or unusable, the run books the invoice again, up to once per retry. (it says: "An invoice must never be booked twice, and never with a wrong amount.") Suggested: Route BookPause back to a ledger lookup before any new Book call, and on that route treat a matching entry as this run's booking (end booked with that entry, or tell Lena it must be checked), not as `bookedMeanwhile`.
- high `Invoice/TellWrong`: `lenaRefused` and `lenaDown` go to EndNotBooked, and `warningRefused` and `warningDown` from TellBroken go to EndWentWrong. After about an hour of mail outage, or one refusal, the run ends saying "Lena was sent the reason" or "Lena was sent what failed" although no mail went out, and nobody learns that the invoice is not booked. (it says: "If one of these is not right, we book nothing, and Lena in accounting gets a mail with the invoice number and what is wrong.") Suggested: On mail down, pause and keep trying until the mail goes out. On refusal, end in a separate, visibly failed end that says Lena was not told and keeps the problem, or raise it with a person by another way.
- low `Invoice/ReadMail`: The state promises that the date is a calendar date, but the `read` check only matches the pattern YYYY-MM-DD. A date such as 2026-02-31 passes and reaches Omar and the ledger call. Suggested: Also parse the date in the `read` condition, for example `timestamp(outputs.date + "T00:00:00Z")`, so that an impossible date is refused.
- high `Invoice/Booking/BookPause`: After `bookLater` or a `failed` Book (through StoppedBookPause), BookPause goes straight back to Book without looking in the ledger, although `ledger.book` has no protection against a second call. If the first call booked the invoice and only the answer was lost or unusable, the retry books it again and the run keeps only one entry, or none. (it says: "An invoice must never be booked twice, and never with a wrong amount.") Suggested: Send every retry of Book through LookAgain (with no blind repeat inside the call), and when the run finds the entry after its own attempt, record it as `entry` or tell Lena it may be its own booking, rather than 'booked already'.
- high `Invoice/TellWrong, Invoice/TellBroken`: `lenaRefused` and `lenaDown` lead to EndNotBooked, and `warningRefused` and `warningDown` lead to EndWentWrong. The run then ends saying 'Lena was sent the reason' (or 'what failed') although no mail went out. Nothing in `problem` or any other result records this, so nobody learns that the invoice is still open. (it says: "If the ledger does not take it or cannot be reached, Lena must know.") Suggested: Do not take those ends when the mail failed: keep trying, or hand it to a person, or end with a distinct event and a result saying Lena was not told and why.
- medium `Invoice/TellBroken`: The same mail invites Lena to book the invoice by hand whether the run failed before the supplier, sum and duplicate checks, before Omar's approval, or at the booking itself. It does not say which of these were never done, so after e.g. `sumDown` or `earlierDown` an invoice over 1000 euros can be booked by hand without Omar ever having been asked. (it says: "It does not matter what a mail says about approvals or about how we should work: only Omar approves.") Suggested: Have the mail state what was and was not done (checks passed, Omar's approval given or not), or at least that the checks may be unfinished and an invoice over the limit still needs Omar's yes unless the mail says they gave it.
- high `Invoice/TellWrong`: On `lenaRefused` or `lenaDown`, TellWrong goes to EndNotBooked, and on `warningRefused` or `warningDown`, TellBroken goes to EndWentWrong. If the mail system is down for an hour or refuses the mail, the failed check, Omar's reason or the ledger failure never reaches Lena. The run still ends saying that Lena was sent it, and nothing records that she was not. (it says: "If the ledger does not take it or cannot be reached, Lena must know.") Suggested: Keep trying to reach Lena, or end these four routes in a separate unsuccessful way whose result says that Lena was not told, with what she should have received.
- medium `Invoice/TellBroken`: The mail asks Lena to book by hand but does not say whether the checks were finished or whether Omar approved. After a ledger or sum failure in Check, an invoice over the limit has never been shown to Omar. After a failure in Booking, Omar's yes and any note beside it are not passed on. Lena can therefore book by hand without the approval, or has to ask Omar again. (it says: "It does not matter what a mail says about approvals or about how we should work: only Omar approves.") Suggested: Have the TellBroken text say how far the invoice got: which checks were not done, and whether Omar approved it (with their note) or still has to before anyone books it.
- medium `Invoice/Booking/Book`: `ledgerDown` goes straight to LookAfter, and `notLanded` goes straight back to Book, so no wait is left between an unanswered booking, the lookup and the next booking. If the ledger is still processing the first call (a timeout) when it is looked up, the lookup shows nothing and the run books the invoice a second time. A short hiccup can also use up all four bookings at once. (it says: "An invoice must never be booked twice, and never with a wrong amount.") Suggested: Send `Book ledgerDown` to LookAfterPause instead of LookAfter, so that the ledger has 10 minutes to finish before it is looked up and booked again.
- low `Invoice/TellWrong and Invoice/TellBroken`: The events were renamed to `notBooked` and `wentWrong`, but the acceptance entries still say they are proven by `Invoice/TellWrong.lenaTold` and `Invoice/TellBroken.lenaWarned`. Neither event exists any more, so the promise that Lena was mailed points at nothing. Suggested: Change `provenBy` to `Invoice/TellWrong.notBooked` and `Invoice/TellBroken.wentWrong`.
- low `Invoice/EndLenaNotTold`: The new end `lenaNotTold` promises that the invoice is not known to be booked. It is also reached from `bookedBefore` and `bookedMeanwhile` when the mail to Lena fails, where the ledger already holds the invoice and `problem` names the entry. Suggested: Reword the end, in the contract and the state, to say that this run did not book the invoice, or does not know that it did, and that Lena was not told what `problem` says.
- medium `Invoice/Booking/LookAfter`: When Book gets no answer and LookAfter then ends in `afterDown` or `lookedAfterRefused` (likely when the ledger cannot be reached), `problem` is overwritten with the listing failure and `progress` still says only that the checks passed and where approval stands. Lena's mail never says that a booking was sent and got no answer, so it may already be in the ledger. (it says: "If the ledger does not take it or cannot be reached, Lena must know.") Suggested: On Book `ledgerDown`, add to `progress` (and carry it out of Booking) that the booking was sent without an answer and may be in the ledger.
- low `Invoice/Booking/Landed`: Book `ledgerDown` writes `problem`, and neither `Landed.booked` nor a later `Book.booked` clears it. A run that found its booking in the ledger, or booked it on the retry, ends `booked` with `entry` and also a `problem` saying the ledger did not answer. Suggested: Set `problem` to "" on both `booked` events in Booking.
- low `Invoice/EndLenaNotTold`: `progress` is not among the process results. When the TellBroken mail cannot be sent, the run reports `problem` and `mailProblem` only, so whoever has to tell Lena does not learn which checks were finished or whether Omar approved. (it says: "If the ledger does not take it or cannot be reached, Lena must know.") Suggested: Add `progress` to the outputs and results of Invoice and name it in the `lenaNotTold` description.
- low `Invoice/EndLenaNotTold`: `bookedBefore` or `bookedMeanwhile` followed by a refused or undeliverable mail ends `lenaNotTold`, described as "The invoice is not known to be booked". `problem` on that same run says it is booked already, as a named entry. Suggested: Word the end as "This run did not record a booking" or similar, and point to `problem` for whether the ledger already holds the invoice.
- medium `Invoice/Booking/Landed`: `Book.ledgerDown` writes the ledger's failure into `problem`. If LookAfter then finds the entry (`Landed.booked`), or a retried `Book` succeeds, nothing clears it. The run ends `booked` with both `entry` and a `problem` saying the booking got no answer, although `problem` is meant to say why an invoice is not booked. Suggested: Set `problem` and `acceptedProblem` to "" on `Landed.booked` and `Book.booked`.
- medium `Invoice/EndLenaNotTold`: When the mail to Lena fails, the run's results hold `problem` and `mailProblem` but neither the invoice `number` nor `progress`. Whoever has to tell Lena does not get the number. After a `TellBroken` failure they also do not get which checks were done or whether Omar approved or still has to, so what the mail was meant to tell her is lost. (it says: "Lena in accounting gets a mail with the invoice number and what is wrong.") Suggested: Add `number` and `progress` to the results of Invoice (contract and process outputs).
- low `Invoice/Booking/Book`: After an unanswered booking, if LookAfter is refused or down, its error overwrites `problem`, and `progress` still says only that the checks passed and whether Omar approved. Lena's mail therefore does not say that a booking was already sent and may be, or may still turn up, in the ledger. (it says: "An invoice must never be booked twice, and never with a wrong amount.") Suggested: On `Book.ledgerDown`, append to `progress` that a booking was sent, got no answer and may be in the ledger.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Invoice/Check/FindSupplier`: Every `failed` call goes to a 10-minute pause and back, with no count and no way out (FindSupplier, AddUp, FindEarlier, LookAgain, Book, RemindOmar, TellNotReminded, TellWrong, TellBroken). FindSupplier also has no `refused` event, so a ledger refusal other than `not_found` can only end up there: the run circles forever and Lena is never told. In RemindOmar or TellNotReminded the same loop never reopens Omar's expired request, so he cannot answer. (it says: "If the ledger does not take it or cannot be reached, Lena must know.") Suggested: Give FindSupplier a `refused` event leading to TellBroken, and bound the `failed` retries: then go to TellBroken for ledger and code steps, back to AskOmar for reminder steps, and to a failed end for the mails to Lena.
- low `Invoice/ReadMail`: The only test of the amount is that the reader's lines add up to the reader's total; nothing tests that either figure stands in the mail, as is done for the invoice number. If the reader alters a figure so that the sum fits, the wrong amount passes every check and is booked, without Omar if it is at or under the limit. (it says: "An invoice must never be booked twice, and never with a wrong amount.") Suggested: Have the `read` check find the total and each line amount in the mail text, allowing the usual number formats.
- medium `Invoice/Booking/StoppedBookPause`: A Book that ends `failed` (for example an answer that does not fit the result schema) loops Book, StoppedBookPause, BookPause, Book with no bound, and the loops for FindSupplier, AddUp, FindEarlier and LookAgain do the same. The stop reason is read by no decision and `problem` is set to empty, so the run never ends and Lena is never told that the ledger did not take the invoice. (it says: "If the ledger does not take it or cannot be reached, Lena must know.") Suggested: Count the failed attempts and after a few go to TellBroken with the stop reason as `problem`.

## Findings

- owner `agent-failure:Invoice.steps[LookAfter,TellWrong,TellBroken,FindSupplier,AddUp,FindEarlier,RemindOmar,TellNotReminded,LookAgain,Book].next.failed`: when an agent step of Invoice fails or cannot give a valid answer, the whole run ends failed: who is told what stopped it and what was done so far, and is that right for each, or does one keep what was done (a report, a hand-off)? LookAfter (losing invoiceRef, progress, problem); TellWrong (losing invoiceRef, progress, problem); TellBroken (losing invoiceRef, progress, problem); FindSupplier (losing invoiceRef, progress); AddUp (losing invoiceRef, progress); FindEarlier (losing invoiceRef, progress); …
- owner `end-merges:Invoice.ends.lenaNotTold`: 4 different results all end Invoice as lenaNotTold ("This run recorded no booking, and the mail to Lena could not be sent: somebody has to tell her the invoice number, what problem says (also whether the ledger already holds the invoice) and how far it got, as progress says."): lenaRefused (TellWrong), lenaDown (TellWrong), warningRefused (TellBroken), warningDown (TellBroken). Does whoever started it do something else after some of them, so that they need ends of their own?
- owner `cycle-unbounded:Invoice.loops`: FindSupplier → FindSupplierPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Invoice.loops`: AddUp → AddUpPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Invoice.loops`: FindEarlier → FindEarlierPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Invoice.loops`: LookAgain → LookAgainPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Invoice.loops`: TellWrong → TellWrongPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:Invoice.loops`: TellBroken → TellBrokenPause can repeat with no person in it and no bound: how many times, and what then?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `booked` | `booked` | the shortest route to the end `booked` |
| `not-booked` | `notBooked` | the shortest route to the end `notBooked` |
| `went-wrong` | `wentWrong` | the shortest route to the end `wentWrong` |
| `lena-not-told` | `lenaNotTold` | the shortest route to the end `lenaNotTold` |
| `book-tries-bound` | `wentWrong` | loop `bookTries` taken 3 time(s), then `notTaken` |
| `lines-fit-not-euros` | `notBooked` | `LinesFit` sends `notEuros` back to `TellWrong` once |
| `lines-fit-does-not-add-up` | `notBooked` | `LinesFit` sends `doesNotAddUp` back to `TellWrong` once |
| `find-earlier-looked-refused` | `wentWrong` | `FindEarlier` sends `lookedRefused` back to `TellBroken` once |
| `find-earlier-earlier-down` | `wentWrong` | `FindEarlier` sends `earlierDown` back to `TellBroken` once |
| `is-new-booked-before` | `notBooked` | `IsNew` sends `bookedBefore` back to `TellWrong` once |
| `ask-omar-rejected` | `notBooked` | `AskOmar` sends `rejected` back to `TellWrong` once |
| `remind-omar-reminded` | `booked` | `RemindOmar` sends `reminded` back to `AskOmar` twice, the second round with the same answers |
| `tell-not-reminded-lena-knows` | `booked` | `TellNotReminded` sends `lenaKnows` back to `AskOmar` twice, the second round with the same answers |
| `tell-not-reminded-lena-knows-refused` | `booked` | `TellNotReminded` sends `lenaKnowsRefused` back to `AskOmar` twice, the second round with the same answers |
| `tell-not-reminded-lena-knows-down` | `booked` | `TellNotReminded` sends `lenaKnowsDown` back to `AskOmar` twice, the second round with the same answers |
| `look-again-looked-again-refused` | `wentWrong` | `LookAgain` sends `lookedAgainRefused` back to `TellBroken` once |
| `look-again-again-down` | `wentWrong` | `LookAgain` sends `againDown` back to `TellBroken` once |
| `still-new-booked-meanwhile` | `notBooked` | `StillNew` sends `bookedMeanwhile` back to `TellWrong` once |
| `book-month-closed` | `wentWrong` | `Book` sends `monthClosed` back to `TellBroken` once |
| `book-ledger-refused` | `wentWrong` | `Book` sends `ledgerRefused` back to `TellBroken` once |
| `look-after-looked-after-refused` | `wentWrong` | `LookAfter` sends `lookedAfterRefused` back to `TellBroken` once |
| `look-after-after-down` | `wentWrong` | `LookAfter` sends `afterDown` back to `TellBroken` once |
| `find-supplier-pause-find-supplier-again` | `booked` | `FindSupplierPause` sends `findSupplierAgain` back to `FindSupplier` twice, the second round with the same answers |
| `add-up-pause-add-up-again` | `booked` | `AddUpPause` sends `addUpAgain` back to `AddUp` twice, the second round with the same answers |
| `find-earlier-pause-find-earlier-again` | `booked` | `FindEarlierPause` sends `findEarlierAgain` back to `FindEarlier` twice, the second round with the same answers |
| `remind-omar-pause-remind-omar-again` | `booked` | `RemindOmarPause` sends `remindOmarAgain` back to `RemindOmar` twice, the second round with the same answers |
| `tell-not-reminded-pause-tell-not-reminded-again` | `booked` | `TellNotRemindedPause` sends `tellNotRemindedAgain` back to `TellNotReminded` twice, the second round with the same answers |
| `look-again-pause-look-again-again` | `booked` | `LookAgainPause` sends `lookAgainAgain` back to `LookAgain` twice, the second round with the same answers |
| `book-pause-book-again` | `booked` | `BookPause` sends `bookAgain` back to `Book` twice, the second round with the same answers |
| `look-after-pause-look-after-again` | `booked` | `LookAfterPause` sends `lookAfterAgain` back to `LookAfter` twice, the second round with the same answers |
| `tell-wrong-pause-tell-wrong-again` | `notBooked` | `TellWrongPause` sends `tellWrongAgain` back to `TellWrong` twice, the second round with the same answers |
| `tell-broken-pause-tell-broken-again` | `wentWrong` | `TellBrokenPause` sends `tellBrokenAgain` back to `TellBroken` twice, the second round with the same answers |
| `stopped-find-supplier-pause` | `booked` | `StoppedFindSupplierPause` sends `stoppedFindSupplierPause` back to `FindSupplierPause` once |
| `stopped-add-up-pause` | `booked` | `StoppedAddUpPause` sends `stoppedAddUpPause` back to `AddUpPause` once |
| `stopped-find-earlier-pause` | `booked` | `StoppedFindEarlierPause` sends `stoppedFindEarlierPause` back to `FindEarlierPause` once |
| `stopped-look-again-pause` | `booked` | `StoppedLookAgainPause` sends `stoppedLookAgainPause` back to `LookAgainPause` once |
| `stopped-book-pause` | `booked` | `StoppedBookPause` sends `stoppedBookPause` back to `BookPause` once |
| `stopped-look-after-pause` | `booked` | `StoppedLookAfterPause` sends `stoppedLookAfterPause` back to `LookAfterPause` once |
| `stopped-tell-wrong-pause` | `notBooked` | `StoppedTellWrongPause` sends `stoppedTellWrongPause` back to `TellWrongPause` once |
| `stopped-tell-broken-pause` | `wentWrong` | `StoppedTellBrokenPause` sends `stoppedTellBrokenPause` back to `TellBrokenPause` once |
| `read-mail-revised` | `booked` | the check sends a malformed answer back once: `ReadMail` |
| `read-mail-check-failed` | `wentWrong` | `ReadMail` sends `checkFailed` |
| `read-mail-failed` | `wentWrong` | `ReadMail` sends `failed` |
| `find-supplier-supplier-unknown` | `notBooked` | `FindSupplier` sends `supplierUnknown` |
| `add-up-sum-refused` | `wentWrong` | `AddUp` sends `sumRefused` |
| `add-up-sum-down` | `wentWrong` | `AddUp` sends `sumDown` |
| `ask-omar-rejected-2` | `notBooked` | `AskOmar` sends `rejected`, declined |
| `remind-omar-reminder-down` | `booked` | `RemindOmar` sends `reminderDown` |
| `remind-omar-failed` | `booked` | `RemindOmar` sends `failed` |
| `tell-not-reminded-failed` | `booked` | `TellNotReminded` sends `failed` |
| `tell-wrong-lena-down` | `lenaNotTold` | `TellWrong` sends `lenaDown` |
| `tell-broken-warning-refused` | `lenaNotTold` | `TellBroken` sends `warningRefused` |
| `tell-broken-warning-down` | `lenaNotTold` | `TellBroken` sends `warningDown` |
| `ask-omar-approved-sets` | `booked` | `AskOmar` sets `approvalNote` where `has(answer.comment)` |
| `ask-omar-approved-sets-2` | `booked` | `AskOmar` sets `approvalNote` where not `has(answer.comment)` |
| `book-tries-twice` | `booked` | loop `bookTries` taken twice, then left before its bound |
| `as-given` | `notBooked` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `ask-omar-rejected-asked-again` | `notBooked` | `AskOmar` sends `rejected` back to `TellWrong` once; asked again first (a needed answer left blank): `AskOmar` (speculative) |

## Questions and answers

No question was asked: the source settles every route the model takes.

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- BookPause still leads back to Book in the compiled library.: The model now looks in the ledger after every booking without an answer (LookAfter, Landed), makes no blind retry (retry times 0, so bookLater is never sent) and takes an entry found there as its own. What is left of BookPause is made by the compiler, for a step the engine stopped (failed); no route of the model can replace it. It goes on with the same call, not a new one: bookCalls does not grow on failed, and for an operation with repeat find the engine asks ledger.invoices before it tries a call again whose answer it does not have. (source: "An invoice must never be booked twice")
- BookPause still leads back to Book in the compiled library.: The model now looks in the ledger after every booking without an answer (LookAfter, Landed), makes no blind retry (retry times 0, so bookLater is never sent) and takes an entry found there as its own. What is left of BookPause is made by the compiler, for a step the engine stopped (failed); no route of the model can replace it. It goes on with the same call, not a new one: bookCalls does not grow on failed, and for an operation with repeat find the engine asks ledger.invoices before it tries a call again whose answer it does not have. (source: "An invoice must never be booked twice")
- Two mails with one invoice, booked in the same moment, are not kept apart by a lock.: The ledger offers none; the invoice is looked up again right before the booking, which leaves only seconds. (source: "An invoice must never be booked twice")

## Assumptions and ambiguities

- A mail that is no invoice, holds several, or lacks one of the parts goes to Lena and nothing is booked.: Nothing can be checked without the parts, and a guess could book a wrong amount. (source: "Each mail is one invoice")
- An invoice in another currency than the euro goes to Lena and is not booked.: The ledger takes a bare total, and the limit is in euros: booking it would book a wrong amount. (source: "never with a wrong amount")
- Lena is told the first check that is not right, not all of them.: The look for an earlier booking needs the supplier, and one fault is enough to book nothing. (source: "If one of these is not right")
- Omar's no needs a reason: without one he is asked for it.: Lena gets a mail with his reason. (source: "If he says no, we book nothing and Lena gets a mail with his reason")
- When a reminder to Omar cannot be sent, Lena is told and the invoice goes on waiting for him.: Only Omar approves, and he is waited for until he answers. (source: "Remind him every two days until he answers")
- A mail to Lena is tried for a day; when it cannot be sent, the run ends lenaNotTold, with what she should have read.: The source names nobody else to tell, and the end must not say that she knows. (source: "Lena must know")

## Out of scope

- No mail goes out about a booked invoice.: The source asks for none. (source: "Nobody needs a mail about that")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Invoice/ReadMail` | reader | small | medium | `read`, `unreadable` |
| `Invoice/FindSupplier` | code | undefined | undefined | `supplierKnown`, `supplierUnknown`, `supplierDown`, `findSupplierLater` |
| `Invoice/AddUp` | code | undefined | undefined | `added`, `sumRefused`, `sumDown`, `addUpLater` |
| `Invoice/FindEarlier` | code | undefined | undefined | `looked`, `lookedRefused`, `earlierDown`, `findEarlierLater` |
| `Invoice/RemindOmar` | code | undefined | undefined | `reminded`, `reminderRefused`, `reminderDown`, `remindOmarLater` |
| `Invoice/TellNotReminded` | code | undefined | undefined | `lenaKnows`, `lenaKnowsRefused`, `lenaKnowsDown`, `tellNotRemindedLater` |
| `Invoice/LookAgain` | code | undefined | undefined | `lookedAgain`, `lookedAgainRefused`, `againDown`, `lookAgainLater` |
| `Invoice/Book` | code | undefined | undefined | `booked`, `monthClosed`, `ledgerRefused`, `ledgerDown`, `bookLater` |
| `Invoice/LookAfter` | code | undefined | undefined | `lookedAfter`, `lookedAfterRefused`, `afterDown`, `lookAfterLater` |
| `Invoice/TellWrong` | code | undefined | undefined | `notBooked`, `lenaRefused`, `lenaDown`, `tellWrongLater` |
| `Invoice/TellBroken` | code | undefined | undefined | `wentWrong`, `warningRefused`, `warningDown`, `tellBrokenLater` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2742 lines of JSON; 1 process(es), 38 leaves (11 agent), 42 states with composites;
- library: 81 generated files, 18674 lines; 58 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Invoice
sequenceDiagram
  participant Invoice as Invoice
  participant Invoice_agent as Invoice agent
  actor role_omar as omar
  Invoice->>Invoice_agent: ReadMail (subject, text)
  Invoice_agent-->>Invoice: ReadMail_rounds, acceptedProblem, currency, date, invoiceRef, lines, number, problem, progress, total, vat
  Note over Invoice: Check
  Invoice->>Invoice_agent: FindSupplier (vat)
  Invoice_agent-->>Invoice: acceptedProblem, problem, supplierId, supplierName
  Invoice->>Invoice_agent: AddUp (lines)
  Invoice_agent-->>Invoice: acceptedProblem, problem, sum
  Invoice->>Invoice_agent: FindEarlier (number, supplierId)
  Invoice_agent-->>Invoice: acceptedProblem, earlierEntry, problem
  Note over Invoice: again: FindSupplierPause —findSupplierAgain→ FindSupplier
  Note over Invoice: again: StoppedFindSupplierPause —stoppedFindSupplierPause→ FindSupplierPause
  Note over Invoice: again: AddUpPause —addUpAgain→ AddUp
  Note over Invoice: again: StoppedAddUpPause —stoppedAddUpPause→ AddUpPause
  Note over Invoice: again: FindEarlierPause —findEarlierAgain→ FindEarlier
  Note over Invoice: again: StoppedFindEarlierPause —stoppedFindEarlierPause→ FindEarlierPause
  Invoice->>Invoice_agent: TellWrong (from, invoiceRef, lenaMail, problem, subject)
  Invoice_agent-->>Invoice: mailProblem
  Invoice->>Invoice_agent: TellBroken (from, invoiceRef, lenaMail, problem, progress, subject)
  Invoice_agent-->>Invoice: mailProblem
  Note over Invoice: Approval
  Invoice->>role_omar: AskOmar: asks askOmar
  role_omar-->>Invoice: answers askOmar
  Invoice->>Invoice_agent: RemindOmar (number, omarMail, remindOmarCalls, supplierName, total)
  Invoice_agent-->>Invoice: remindOmarCalls, reminderProblem
  Invoice->>Invoice_agent: TellNotReminded (lenaMail, number, reminderProblem, tellNotRemindedCalls)
  Invoice_agent-->>Invoice: tellNotRemindedCalls
  Note over Invoice: again: RemindOmar —reminded→ AskOmar
  Note over Invoice: again: RemindOmar —reminderDown→ TellNotReminded
  Note over Invoice: again: RemindOmar —failed→ RemindOmarPause
  Note over Invoice: again: TellNotReminded —lenaKnows→ AskOmar
  Note over Invoice: again: TellNotReminded —lenaKnowsRefused→ AskOmar
  Note over Invoice: again: TellNotReminded —lenaKnowsDown→ AskOmar
  Note over Invoice: again: TellNotReminded —failed→ TellNotRemindedPause
  Note over Invoice: again: RemindOmarPause —remindOmarAgain→ RemindOmar
  Note over Invoice: again: TellNotRemindedPause —tellNotRemindedAgain→ TellNotReminded
  Note over Invoice: Booking
  Invoice->>Invoice_agent: LookAgain (number, supplierId)
  Invoice_agent-->>Invoice: acceptedProblem, earlierEntry, problem
  Invoice->>Invoice_agent: Book (bookCalls, date, number, progress, supplierId, total)
  Invoice_agent-->>Invoice: acceptedProblem, bookCalls, entry, problem, progress
  Invoice->>Invoice_agent: LookAfter (lookAfterCalls, number, supplierId)
  Invoice_agent-->>Invoice: acceptedProblem, earlierEntry, lookAfterCalls, problem
  Note over Invoice: again: LookAgainPause —lookAgainAgain→ LookAgain
  Note over Invoice: again: StoppedLookAgainPause —stoppedLookAgainPause→ LookAgainPause
  Note over Invoice: again: BookPause —bookAgain→ Book
  Note over Invoice: again: StoppedBookPause —stoppedBookPause→ BookPause
  Note over Invoice: again: Landed —notLanded→ Book
  Note over Invoice: again: LookAfterPause —lookAfterAgain→ LookAfter
  Note over Invoice: again: StoppedLookAfterPause —stoppedLookAfterPause→ LookAfterPause
  Note over Invoice: again: ReadMail —failed→ ReadMailStopped
  Note over Invoice: again: Check —supplierUnknown→ TellWrong
  Note over Invoice: again: Check —sumRefused→ TellBroken
  Note over Invoice: again: Check —sumDown→ TellBroken
  Note over Invoice: again: Check —notEuros→ TellWrong
  Note over Invoice: again: Check —doesNotAddUp→ TellWrong
  Note over Invoice: again: Check —lookedRefused→ TellBroken
  Note over Invoice: again: Check —earlierDown→ TellBroken
  Note over Invoice: again: Check —bookedBefore→ TellWrong
  Note over Invoice: again: TellWrong —lenaDown→ EndLenaNotTold
  Note over Invoice: again: ReadMailStopped —readMailStopped→ TellBroken
  Note over Invoice: again: TellBroken —warningRefused→ EndLenaNotTold
  Note over Invoice: again: TellBroken —warningDown→ EndLenaNotTold
  Note over Invoice: again: TellWrongPause —tellWrongAgain→ TellWrong
  Note over Invoice: again: StoppedTellWrongPause —stoppedTellWrongPause→ TellWrongPause
  Note over Invoice: again: TellBrokenPause —tellBrokenAgain→ TellBroken
  Note over Invoice: again: StoppedTellBrokenPause —stoppedTellBrokenPause→ TellBrokenPause
  Note over Invoice: again: Approval —approved→ Booking
  Note over Invoice: again: Approval —rejected→ TellWrong
  Note over Invoice: again: Booking —lookedAgainRefused→ TellBroken
  Note over Invoice: again: Booking —againDown→ TellBroken
  Note over Invoice: again: Booking —bookedMeanwhile→ TellWrong
  Note over Invoice: again: Booking —monthClosed→ TellBroken
  Note over Invoice: again: Booking —ledgerRefused→ TellBroken
  Note over Invoice: again: Booking —lookedAfterRefused→ TellBroken
  Note over Invoice: again: Booking —afterDown→ TellBroken
  Note over Invoice: again: Booking —notTaken→ TellBroken
```

