# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2193 lines) into 64 files (11223 lines). 44 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: SortTicket
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (SortTicket 74 pairs, 35 covering routes; 11 ms)
cases: ok (30 table leaves, 1648 cases, 46 from cases.json; 186 ms)
  paths-needed: 13 crossings, 13 covered, 0 no path checks; keep 4 of 45 paths: ask-nadia-to-call-ask-down, call-settled-call-left-later-2, look-up-customer-crm-down, real-as-given
  branches: 12 decision branches, 11 taken by a path
  BRANCH      SortTicket/CallSettled:callUntold: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       address-known-no-address (wentWrong)
PASS       as-given (sorted)
PASS       ask-nadia-to-call-ask-down (closed)
PASS       ask-nadia-to-call-ask-refused (closed)
PASS       ask-nadia-to-call-nadia-asked (closed)
PASS       ask-nadia-to-call-pause-ask-nadia-to-call-again (closed)
PASS       call-settled-call-left-later-2 (wentWrong)
PASS       call-settled-call-left-later-3 (wentWrong)
PASS       close-close-down (wentWrong)
PASS       close-pause-close-again (closed)
PASS       closed (closed)
PASS       look-up-customer-crm-down (sorted)
PASS       look-up-customer-no-customer (sorted)
PASS       look-up-customer-pause-look-up-customer-again (sorted)
PASS       mail-customer-customer-mail-down (wentWrong)
PASS       mail-customer-customer-refused (wentWrong)
PASS       mail-customer-pause-mail-customer-again (sorted)
PASS       page-failed (closed)
PASS       page-pager-down (closed)
PASS       page-pause-page-again (closed)
PASS       page-ring-unsure (closed)
PASS       priority-ordinary (sorted)
PASS       put-in-queue-pause-put-in-queue-again (sorted)
PASS       put-in-queue-sort-down (wentWrong)
PASS       put-in-queue-sort-refused (wentWrong)
PASS       read-check-failed (wentWrong)
PASS       read-failed (wentWrong)
PASS       read-revised (closed)
PASS       ring-due-no-ring-due-priority-ordinary (sorted)
PASS       ring-due-no-ring-due (sorted)
PASS       ring-due-ring-due-priority-outage (sorted)
PASS       ring-due (sorted)
PASS       sort-by-hand-hand-declined (wentWrong)
PASS       sorted (sorted)
PASS       stopped-ask-nadia-to-call-pause (closed)
PASS       stopped-close-pause (closed)
PASS       stopped-look-up-customer-pause (sorted)
PASS       stopped-mail-customer-pause (sorted)
PASS       stopped-put-in-queue-pause (sorted)
PASS       stopped-tell-nadia-pause (wentWrong)
PASS       tell-nadia-nadia-mail-down (wentWrong)
PASS       tell-nadia-nadia-mail-refused (wentWrong)
PASS       tell-nadia-pause-tell-nadia-again (wentWrong)
PASS       went-wrong (wentWrong)
  unproved  SortTicket: 2 of 74 pair(s) no path's trace takes, each on a covering route: Sorting/SortByHand:reask, Telling/CallSettled:callUntold
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   SortTicket/CallSettled: no generated path sends callUntold (a path made for it stops: CallSettled sends sorted, not callUntold): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   SortTicket/CallSettled: callLeft → the end wentWrong: sent as wentWrong
EVENT   SortTicket/CallSettled: allWell → the end sorted: sent as sorted
```

## Acceptance criteria nothing proves

- `SortTicket`: What the ticket says about how to sort it or whom to call changed nothing.
- `SortTicket/Read`: The kind and the severity follow from the problem alone.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 3 | 0 |
| 1 | results | 4 | 1 | 0 |
| 1 | words | 3 | 1 | 0 |
| 2 | bounds | 1 | 1 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 1 | 0 | 0 |

Sent to the writer:

- high `SortTicket/Alarm/Page`: `failed` goes to StoppedPagePause, PagePause and then Page again, although the call may already have gone out and every call rings. If Page stops after `pager.page` was sent (lost or malformed answer, interrupted step), the phone rings again, possibly over and over, and Nadia is not asked to call. (it says: "The phone of the person on call must not ring twice for one ticket. If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Route Page's `failed` to AskNadiaToCall, with callTrouble saying that it is not sure the phone rang, and never back to Page.
- high `SortTicket/TellNadia`: `nadiaMailDown` (the mail system silent for an hour) and `nadiaMailRefused` both go to EndWentWrong, so the run ends without Nadia ever getting the mail. A mail outage that fails MailCustomer is likely to fail this mail too, and nobody then learns of the ticket. (it says: "No ticket may get lost: if something goes wrong, Nadia gets a mail with the ticket number.") Suggested: Route at least `nadiaMailDown` to TellNadiaPause so the mail is retried until it goes out (and give a refusal another route that reaches Nadia, or keep it open).
- low `SortTicket/Telling/AddressKnown`: `noAddress` is also taken when the customer's record was read but its email is empty, and its problem then tells Nadia that the plan is not known and the priority should be checked. That is false: the priority was set from the plan. (it says: "It is high for customers on the enterprise plan") Suggested: Say only that the customer was not told; TellNadia already adds the unknown plan when lookupTrouble is set.
- high `SortTicket/TellNadia`: On `nadiaMailRefused` or `nadiaMailDown` the run goes to EndWentWrong with `problem` unchanged, so nothing records that Nadia never got the mail, while the contract's outcome says she was mailed. This is likely right after `customerMailDown`, since the same mail system is used, and whoever reads the result then believes Nadia has the ticket. (it says: "No ticket may get lost: if something goes wrong, Nadia gets a mail with the ticket number.") Suggested: On both events, add to `problem` that the mail to Nadia did not go out and why, so the result says nobody has been told.
- medium `SortTicket/TellNadia`: After `customerRefused`, `customerMailDown`, `closeRefused` or `closeDown`, `problem` holds only the reason the call gave, and the mail text does not name the step that failed. Nadia reads that a filed ticket is in its queue without learning that the customer was not told, or reads 'It is in no queue' without learning that it is advertising still to be closed. (it says: "if something goes wrong, Nadia gets a mail with the ticket number.") Suggested: Have the mail text, or `problem` on those events, say that the customer was not told, or that the advertising ticket was not closed.
- low `SortTicket/SortByHand`: When the ring was unsure and the mail asking Nadia to call failed, the run next asks Nadia to sort the unclear ticket, but the form says nothing about the call. Nadia is not told to call until they have answered and the run has reached its end, and never if the form stays unanswered. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Show `callTrouble` in the form's message, with the request to call the person on call.
- low `SortTicket/AddressKnown`: `noAddress` is also taken when the customer's record was read but its email is empty. `problem` then tells Nadia that the plan is not known and to check the priority, although the plan was read and used. Suggested: Say the plan is not known only when `lookupTrouble` is set; TellNadia already adds that note itself.
- medium `SortTicket/SortByHand`: When a severe unclear ticket's page is unsure and the mail asking Nadia to call failed, the run goes on to wait for Nadia's form, which says nothing of the open call. Nadia learns of it only from a later TellNadia mail, after answering, however long that takes. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Show callTrouble in the sortByHand message when it is set, asking Nadia to call the person on call now.
- medium `SortTicket/TellNadia`: After customerRefused, customerMailDown, closeRefused or closeDown, `problem` holds only why the call failed, and the mail adds only the queue or "It is in no queue.". Nadia is not told that the customer was not informed, or that an advertising ticket was not closed, so she cannot tell what to put right. (it says: "No ticket may get lost: if something goes wrong, Nadia gets a mail with the ticket number.") Suggested: Have the mail name what was not done: for a filed ticket on this route, that the customer was not told; for category advertising, that the ticket could not be closed.
- low `SortTicket/AddressKnown`: When the customer's record is read with a plan but an empty email, noAddress still tells Nadia that "their plan is not known: check the priority". The plan was read and already used for the priority, so the note is false. (it says: "It is high for customers on the enterprise plan") Suggested: Say the plan is unknown only when lookupTrouble is set; TellNadia already adds that sentence itself.
- high `SortTicket/Alarm/PageFailed`: review:1.bounds.1 is not put right: after Page's `failed`, PageFailed still goes to PagePause and then Page again without counting `pageCalls`, so a call that already went out rings again, and a Page that keeps failing loops without end and Nadia is never asked. If the retry returns `rang`, the `callTrouble` set by PageFailed stays and AskNadiaToCall is skipped, so CallSettled ends the run `wentWrong`, claiming "Nadia was asked to call" when no mail was sent to her. (it says: "The phone of the person on call must not ring twice for one ticket. If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Route `["PageFailed","pageFailed","AskNadiaToCall"]`, so that a failed Page is never tried again and Nadia is mailed to call.
- medium `SortTicket/PageFailed`: When Page fails, PageFailed sets callTrouble and goes through PagePause back to Page, which may ring again. If that retry returns `rang`, nothing clears callTrouble and callMailTrouble is unset, so CallSettled ends the run as wentWrong saying "Nadia was asked to call", although AskNadiaToCall never ran and Nadia got no mail. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Send `pageFailed` to AskNadiaToCall instead of PagePause, so an interrupted ring is never tried again and Nadia is mailed.
- medium `SortTicket/PageFailed`: PageFailed writes callTrouble and goes on to PagePause and Page again, and `rang` never clears it. If the retry rings, a severe unclear ticket's form still tells Nadia to call, and a filed ticket ends at CallSettled.wentWrong saying that "Nadia was asked to call" although no mail was sent to Nadia; if Page keeps failing, the loop never reaches AskNadiaToCall. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Send PageFailed.pageFailed to AskNadiaToCall instead of PagePause, so that the recorded doubt is mailed to Nadia and the phone is not tried again.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `SortTicket/Filing/LookUpCustomer`: The `failed` routes of LookUpCustomer, PutInQueue, Close, MailCustomer and AskNadiaToCall pause and call again with no count and no way out. A call that keeps failing (for example a customer record without a plan, which breaks the result schema) loops for ever: the ticket is not filed or told and Nadia gets no mail. (it says: "No ticket may get lost: if something goes wrong, Nadia gets a mail with the ticket number.") Suggested: Count the stops of each call and, after a few, set problem and go to TellNadia (for AskNadiaToCall, set callMailTrouble and go on).
- medium `SortTicket/Filing/PutInQueue`: The `ok` in the results of `desk.sort`, `desk.close` and `pager.page` is never tested: `filed` passes on `has(outputs.filed)` even when false, and `closed` and `rang` do not look at it. With `ok: false` from the desk the customer is still told a team has the ticket, or advertising counts as closed; from the pager the phone counts as rung and Nadia is not asked. (it says: "Once the ticket is in its queue, the customer gets a mail that says which team looks after it.") Suggested: Treat a done answer with `ok` false as a refusal (for the pager, as unsure) in all three calls, so that it reaches TellNadia or AskNadiaToCall.
- low `SortTicket/Sorting/Close`: A severe unclear ticket is paged, the ring is unsure and the mail asking Nadia to call fails; Nadia then sorts it as advertising. Close ends the run as `closed`, and CallSettled and TellNadia are never reached, so nobody is ever asked to call the person on call. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: After Close, check callMailTrouble as CallSettled does and go to TellNadia when it is set.
- medium `SortTicket/Close`: An unclear ticket read as severe is paged; if the ring is unsure and the mail to Nadia is refused or down (`callMailTrouble`), and Nadia then sorts it as advertising, `closed` ends the run as a success. Only CallSettled and TellNadia read the call trouble, and this route passes neither, so nobody is ever asked to call. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: Send the `closed` route through the CallSettled check, so that an open call goes to TellNadia and the run does not end as `closed`.
- medium `SortTicket/Sorting`: Read marks an unclear ticket severe, Page fails and AskNadiaToCall ends in askRefused or askDown; Nadia then answers the form with `advertising`. The run goes Alarm (noRingDue), Close, `closed` and ends as a success without reaching CallSettled, so callTrouble and callMailTrouble are read by nobody and Nadia is never asked to call. (it says: "If we cannot be sure that it rang, Nadia gets a mail and calls them herself.") Suggested: On the `closed` route, check callMailTrouble (as CallSettled does) and send an untold call to TellNadia before the run ends.
- medium `SortTicket/TellNadia`: review:1.bounds.2 is only partly put right: the mail is now retried for a day and the failure is recorded in `nadiaMailTrouble`, but `nadiaMailDown` and `nadiaMailRefused` still go to EndWentWrong. After a mail outage longer than a day, or a refusal, the run ends and Nadia never gets the ticket number. (it says: "No ticket may get lost: if something goes wrong, Nadia gets a mail with the ticket number.") Suggested: Send `nadiaMailDown` back to TellNadiaPause until the mail goes out, and give a refusal a route that still reaches Nadia or leaves the run open.

## Findings

- contested `cover:SortTicket/CallSettled`: no generated path sends callUntold (a path made for it stops: CallSettled sends sorted, not callUntold): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: It can happen: AskNadiaToCall sends askRefused or askDown, which sets callMailTrouble, the ticket is then filed and the customer mailed. The generator takes the shortest way to CallSettled, which does not pass a failed mail. Dropping the branch would leave Nadia untold of a call she has to make.
- owner `agent-failure:SortTicket.steps[PutInQueue,MailCustomer,Page,AskNadiaToCall,Close,LookUpCustomer,TellNadia].next.failed`: when an agent step of SortTicket fails or cannot give a valid answer, the whole run ends failed: who is told what stopped it and what was done so far, and is that right for each, or does one keep what was done (a report, a hand-off)? PutInQueue (losing category, priority); MailCustomer (losing category, priority); Page (losing category); AskNadiaToCall (losing category); Close (losing category); LookUpCustomer (losing category); …
- owner `end-merges:SortTicket.ends.wentWrong`: 4 different results all end SortTicket as wentWrong ("Something went wrong with the ticket, and Nadia has to act."): callLeft (CallSettled), nadiaTold (TellNadia), nadiaMailRefused (TellNadia), nadiaMailDown (TellNadia). Does whoever started it do something else after some of them, so that they need ends of their own?
- owner `cycle-unbounded:SortTicket.loops`: Close → ClosePause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:SortTicket.loops`: LookUpCustomer → LookUpCustomerPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:SortTicket.loops`: PutInQueue → PutInQueuePause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:SortTicket.loops`: MailCustomer → MailCustomerPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:SortTicket.loops`: TellNadia → TellNadiaPause can repeat with no person in it and no bound: how many times, and what then?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `sorted` | `sorted` | the shortest route to the end `sorted` |
| `closed` | `closed` | the shortest route to the end `closed` |
| `went-wrong` | `wentWrong` | the shortest route to the end `wentWrong` |
| `ring-due` | `sorted` | `RingDue` sends `ringDue` back to `Page` once |
| `ring-due-no-ring-due` | `sorted` | `RingDue` sends `noRingDue` back to `LookUpCustomer` once |
| `ask-nadia-to-call-nadia-asked` | `closed` | `AskNadiaToCall` sends `nadiaAsked` back to `Kind` once |
| `ask-nadia-to-call-ask-refused` | `closed` | `AskNadiaToCall` sends `askRefused` back to `Kind` once |
| `ask-nadia-to-call-ask-down` | `closed` | `AskNadiaToCall` sends `askDown` back to `Kind` once |
| `put-in-queue-sort-refused` | `wentWrong` | `PutInQueue` sends `sortRefused` back to `TellNadia` once |
| `put-in-queue-sort-down` | `wentWrong` | `PutInQueue` sends `sortDown` back to `TellNadia` once |
| `address-known-no-address` | `wentWrong` | `AddressKnown` sends `noAddress` back to `TellNadia` once |
| `mail-customer-customer-refused` | `wentWrong` | `MailCustomer` sends `customerRefused` back to `TellNadia` once |
| `mail-customer-customer-mail-down` | `wentWrong` | `MailCustomer` sends `customerMailDown` back to `TellNadia` once |
| `page-pause-page-again` | `closed` | `PagePause` sends `pageAgain` back to `Page` twice, the second round with the same answers |
| `ask-nadia-to-call-pause-ask-nadia-to-call-again` | `closed` | `AskNadiaToCallPause` sends `askNadiaToCallAgain` back to `AskNadiaToCall` twice, the second round with the same answers |
| `close-pause-close-again` | `closed` | `ClosePause` sends `closeAgain` back to `Close` twice, the second round with the same answers |
| `look-up-customer-pause-look-up-customer-again` | `sorted` | `LookUpCustomerPause` sends `lookUpCustomerAgain` back to `LookUpCustomer` twice, the second round with the same answers |
| `put-in-queue-pause-put-in-queue-again` | `sorted` | `PutInQueuePause` sends `putInQueueAgain` back to `PutInQueue` twice, the second round with the same answers |
| `mail-customer-pause-mail-customer-again` | `sorted` | `MailCustomerPause` sends `mailCustomerAgain` back to `MailCustomer` twice, the second round with the same answers |
| `tell-nadia-pause-tell-nadia-again` | `wentWrong` | `TellNadiaPause` sends `tellNadiaAgain` back to `TellNadia` twice, the second round with the same answers |
| `stopped-ask-nadia-to-call-pause` | `closed` | `StoppedAskNadiaToCallPause` sends `stoppedAskNadiaToCallPause` back to `AskNadiaToCallPause` once |
| `stopped-close-pause` | `closed` | `StoppedClosePause` sends `stoppedClosePause` back to `ClosePause` once |
| `stopped-look-up-customer-pause` | `sorted` | `StoppedLookUpCustomerPause` sends `stoppedLookUpCustomerPause` back to `LookUpCustomerPause` once |
| `stopped-put-in-queue-pause` | `sorted` | `StoppedPutInQueuePause` sends `stoppedPutInQueuePause` back to `PutInQueuePause` once |
| `stopped-mail-customer-pause` | `sorted` | `StoppedMailCustomerPause` sends `stoppedMailCustomerPause` back to `MailCustomerPause` once |
| `stopped-tell-nadia-pause` | `wentWrong` | `StoppedTellNadiaPause` sends `stoppedTellNadiaPause` back to `TellNadiaPause` once |
| `page-failed` | `closed` | `PageFailed` sends `pageFailed` back to `PagePause` once |
| `read-revised` | `closed` | the check sends a malformed answer back once: `Read` |
| `read-check-failed` | `wentWrong` | `Read` sends `checkFailed` |
| `read-failed` | `wentWrong` | `Read` sends `failed` |
| `page-pager-down` | `closed` | `Page` sends `pagerDown` |
| `page-ring-unsure` | `closed` | `Page` sends `ringUnsure` |
| `sort-by-hand-hand-declined` | `wentWrong` | `SortByHand` sends `handDeclined`, declined |
| `close-close-down` | `wentWrong` | `Close` sends `closeDown` |
| `look-up-customer-no-customer` | `sorted` | `LookUpCustomer` sends `noCustomer` |
| `look-up-customer-crm-down` | `sorted` | `LookUpCustomer` sends `crmDown` |
| `priority-ordinary` | `sorted` | `Priority` sends `ordinary` |
| `tell-nadia-nadia-mail-refused` | `wentWrong` | `TellNadia` sends `nadiaMailRefused` |
| `tell-nadia-nadia-mail-down` | `wentWrong` | `TellNadia` sends `nadiaMailDown` |
| `ring-due-ring-due-priority-outage` | `sorted` | `RingDue` sends `ringDue`, then `Priority` sends `outage` |
| `ring-due-no-ring-due-priority-ordinary` | `sorted` | `RingDue` sends `noRingDue`, then `Priority` sends `ordinary` |
| `call-settled-call-left-later-2` | `wentWrong` | `CallSettled` sends `wentWrong` (`callLeft`), once the data leads there |
| `call-settled-call-left-later-3` | `wentWrong` | `CallSettled` sends `wentWrong` (`callLeft`), once the data leads there |
| `as-given` | `sorted` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- no writer of callTrouble before it is read
- no writer of callMailTrouble before it is read
- no writer of callAsked before it is read
- path call-settled-call-untold dropped: not realizable by the generated data (CallSettled sends sorted, not callUntold)
- path priority-outage dropped: not realizable by the generated data (Read sends revise, not understood)
- path call-settled-call-untold-later dropped: not realizable by the generated data (CallSettled sends sorted, not callUntold)
- path call-settled-call-untold-later-3 dropped: not realizable by the generated data (CallSettled sends wentWrong, not callUntold)
- path call-settled-call-left-later dropped: not realizable by the generated data (CallSettled sends sorted, not wentWrong)

## Questions and answers

No question was asked: the source settles every route the model takes.

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Nadia's form is not shown again with what an earlier round left.: Nadia is never asked twice: every answer names a queue or advertising, never unclear, so the ticket does not come back to the form after the ring. (source: "Nadia sorts it by hand")
- No generated path plays CallSettled's callUntold.: It can happen: AskNadiaToCall sends askRefused or askDown, which sets callMailTrouble, the ticket is then filed and the customer mailed. The generator takes the shortest way to CallSettled, which does not pass a failed mail. Dropping the branch would leave Nadia untold of a call she has to make. (source: "Nadia gets a mail and calls them herself")
- A call to the pager that is interrupted is tried again instead of being handed to Nadia.: Not put right, and it stays a real fault of the compiled library: the model routes Page's failed to AskNadiaToCall, with callTrouble saying why, but the compiler replaces that route for every call step by its own pause and tries Page again. A retry of 0 times does not change it, and stops takes agent steps only. So after an interrupted call the phone may ring a second time, and a Page that keeps failing does not reach Nadia. It needs a change in the compiler: failed of a call whose operation has repeat never must follow the model's next. (source: "The phone of the person on call must not ring twice for one ticket")
- The repeated call after Page's failed is the compiler's (see review:2.bounds.1). The false message it led to is put right.: Page now empties callTrouble when the phone rang, so neither Nadia's form nor CallSettled speaks of an open call, and the run does not say that Nadia was asked when no mail went out. The route from PageFailed back to Page cannot be changed in the model. (source: "The phone of the person on call must not ring twice for one ticket")
- The repeated call after Page's failed is the compiler's (see review:2.bounds.1). The false message it led to is put right.: Page now empties callTrouble when the phone rang, so neither Nadia's form nor CallSettled speaks of an open call, and the run does not say that Nadia was asked when no mail went out. The route from PageFailed back to Page cannot be changed in the model. (source: "The phone of the person on call must not ring twice for one ticket")

## Assumptions and ambiguities

- The person on call is paged before the ticket is sorted, also when it is still unclear what else the person wants.: An outage cannot wait for Nadia to sort the ticket. (source: "we also page the person on call")
- Nadia, sorting by hand, also says whether the service is down or data is lost; the phone rings then only if no ring was asked for before.: The priority and the page hold for every ticket, and the phone must not ring twice. (source: "Nadia sorts it by hand")
- A pager that surely did not ring (nobody on call, refused, down) is handled as one that may not have rung: Nadia is asked to call.: In each case nobody can be sure that the person on call knows. (source: "If we cannot be sure that it rang")
- A pager that is down is tried for five minutes, not for an hour, before Nadia is asked to call.: The service is down or data is lost: an hour is too long. (source: "we also page the person on call")
- Nadia's form waits until she answers.: The source gives no time limit. (source: "Nadia sorts it by hand")
- The mail to Nadia about a ticket that went wrong is tried for a day; if it still does not go out, the run ends wentWrong with nadiaMailTrouble saying that she was not told.: Mail is the only way the source gives to reach her, and a refused mail stays refused. (source: "No ticket may get lost")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `SortTicket/Read` | reader | normal | medium | `understood`, `outageRead`, `advertisingRead` |
| `SortTicket/Page` | code | undefined | undefined | `rang`, `pageRefused`, `pagerDown`, `ringUnsure`, `pageLater` |
| `SortTicket/AskNadiaToCall` | code | undefined | undefined | `nadiaAsked`, `askRefused`, `askDown`, `askNadiaToCallLater` |
| `SortTicket/Close` | code | undefined | undefined | `closed`, `closeRefused`, `closeDown`, `closeLater` |
| `SortTicket/LookUpCustomer` | code | undefined | undefined | `customerFound`, `noCustomer`, `crmDown`, `lookUpCustomerLater` |
| `SortTicket/PutInQueue` | code | undefined | undefined | `filed`, `sortRefused`, `sortDown`, `putInQueueLater` |
| `SortTicket/MailCustomer` | code | undefined | undefined | `customerMailed`, `customerRefused`, `customerMailDown`, `mailCustomerLater` |
| `SortTicket/TellNadia` | code | undefined | undefined | `nadiaTold`, `nadiaMailRefused`, `nadiaMailDown`, `tellNadiaLater` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2193 lines of JSON; 1 process(es), 30 leaves (8 agent), 35 states with composites;
- library: 64 generated files, 11223 lines; 44 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% SortTicket
sequenceDiagram
  participant SortTicket as SortTicket
  participant SortTicket_agent as SortTicket agent
  actor role_nadia as nadia
  SortTicket->>SortTicket_agent: Read (subject, text)
  SortTicket_agent-->>SortTicket: Read_rounds, callAsked, category, issue, severe
  Note over SortTicket: Sorting
  SortTicket->>role_nadia: SortByHand: asks sortByHand
  role_nadia-->>SortTicket: answers sortByHand
  Note over SortTicket: Alarm
  SortTicket->>SortTicket_agent: Page (issue, pageCalls, ticket)
  SortTicket_agent-->>SortTicket: callTrouble, pageCalls
  SortTicket->>SortTicket_agent: AskNadiaToCall (askNadiaToCallCalls, callTrouble, issue, nadiaMail, ticket)
  SortTicket_agent-->>SortTicket: acceptedCallMailTrouble, askNadiaToCallCalls, callMailTrouble
  Note over SortTicket: again: Page —pagerDown→ AskNadiaToCall
  Note over SortTicket: again: Page —ringUnsure→ AskNadiaToCall
  Note over SortTicket: again: PagePause —pageAgain→ Page
  Note over SortTicket: again: PageFailed —pageFailed→ PagePause
  Note over SortTicket: again: AskNadiaToCallPause —askNadiaToCallAgain→ AskNadiaToCall
  Note over SortTicket: again: StoppedAskNadiaToCallPause —stoppedAskNadiaToCallPause→ AskNadiaToCallPause
  SortTicket->>SortTicket_agent: Close (ticket)
  SortTicket_agent-->>SortTicket: problem
  Note over SortTicket: Filing
  SortTicket->>SortTicket_agent: LookUpCustomer (customer)
  SortTicket_agent-->>SortTicket: email, lookupTrouble, plan
  SortTicket->>SortTicket_agent: PutInQueue (category, priority, ticket)
  SortTicket_agent-->>SortTicket: filed, problem
  Note over SortTicket: again: LookUpCustomer —noCustomer→ Priority
  Note over SortTicket: again: LookUpCustomer —crmDown→ Priority
  Note over SortTicket: again: Priority —outage→ PutInQueue
  Note over SortTicket: again: Priority —ordinary→ PutInQueue
  Note over SortTicket: again: LookUpCustomerPause —lookUpCustomerAgain→ LookUpCustomer
  Note over SortTicket: again: StoppedLookUpCustomerPause —stoppedLookUpCustomerPause→ LookUpCustomerPause
  Note over SortTicket: again: PutInQueuePause —putInQueueAgain→ PutInQueue
  Note over SortTicket: again: StoppedPutInQueuePause —stoppedPutInQueuePause→ PutInQueuePause
  SortTicket->>SortTicket_agent: TellNadia (callTrouble, category, customer, customerTold, filed, lookupTrouble, nadiaMail, priority, problem, ticket)
  SortTicket_agent-->>SortTicket: nadiaMailTrouble
  Note over SortTicket: Telling
  SortTicket->>SortTicket_agent: MailCustomer (category, email, ticket)
  SortTicket_agent-->>SortTicket: customerTold, problem
  Note over SortTicket: again: MailCustomerPause —mailCustomerAgain→ MailCustomer
  Note over SortTicket: again: StoppedMailCustomerPause —stoppedMailCustomerPause→ MailCustomerPause
  Note over SortTicket: again: Read —failed→ ReadStopped
  Note over SortTicket: again: Sorting —ringDue→ Alarm
  Note over SortTicket: again: Sorting —queueKnown→ Filing
  Note over SortTicket: again: Sorting —foundAdvertising→ Close
  Note over SortTicket: again: Alarm —rang→ Sorting
  Note over SortTicket: again: Alarm —nadiaAsked→ Sorting
  Note over SortTicket: again: Alarm —askRefused→ Sorting
  Note over SortTicket: again: Alarm —askDown→ Sorting
  Note over SortTicket: again: Close —closeRefused→ TellNadia
  Note over SortTicket: again: Close —closeDown→ TellNadia
  Note over SortTicket: again: ReadStopped —readStopped→ TellNadia
  Note over SortTicket: again: Filing —sortRefused→ TellNadia
  Note over SortTicket: again: Filing —sortDown→ TellNadia
  Note over SortTicket: again: TellNadia —nadiaMailRefused→ EndWentWrong
  Note over SortTicket: again: TellNadia —nadiaMailDown→ EndWentWrong
  Note over SortTicket: again: ClosePause —closeAgain→ Close
  Note over SortTicket: again: StoppedClosePause —stoppedClosePause→ ClosePause
  Note over SortTicket: again: Telling —noAddress→ TellNadia
  Note over SortTicket: again: Telling —customerRefused→ TellNadia
  Note over SortTicket: again: Telling —customerMailDown→ TellNadia
  Note over SortTicket: again: Telling —callUntold→ TellNadia
  Note over SortTicket: again: TellNadiaPause —tellNadiaAgain→ TellNadia
  Note over SortTicket: again: StoppedTellNadiaPause —stoppedTellNadiaPause→ TellNadiaPause
```

