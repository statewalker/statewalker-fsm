# RESULT

Verified with stand-ins, no real agent tried: 6 process(es) compiled by the Formalize3 compiler from `model.json` (5816 lines) into 90 files (31791 lines). 66 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ClientFile, CompanyCreation, Formality, FounderCheck, Payment, Signature
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/CompanyCreation/process.fsm.json: RunFile.clientStopped "The client stopped the file.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
routes: ok (ClientFile 183 pairs, 84 covering routes; CompanyCreation 15 pairs, 6 covering routes; Formality 4 pairs, 2 covering routes; FounderCheck 6 pairs, 3 covering routes; Payment 4 pairs, 2 covering routes; Signature 5 pairs, 2 covering routes; 30 ms)
cases: ok (74 table leaves, 26681 cases, 81 from cases.json; 1181 ms)
  paths-needed: 68 crossings, 32 covered, 36 no path checks; keep 9 of 66 paths: client-file-approve-licences-licences-corrected-twice-firm-stopped, client-file-calendar-failed-calendar-by-hand, client-file-check-intake-capital-too-low-declined, client-file-check-intake-capital-too-low-elsewhere, client-file-documents-failed-documents-by-hand-firm-stopped, client-file-lawyer-edit-documents-edited-firm-stopped, client-file-licences-failed-licences-by-hand-elsewhere, client-file-review-calendar-calendar-returned-twice-firm-stopped, real-client-file-calendar-failed-calendar-by-hand
  NEEDED      ClientFile: var reservedUntil (ReserveName, RenewName → CheckReservation, PartnerReservation): no path checks it where it is used
  NEEDED      ClientFile: var sentDraftDocuments (DraftDocuments, KeepEdits, HandDocuments → DraftDocuments): no path checks it where it is used
  NEEDED      ClientFile: var reviewRounds (LawyerReview, ForgetName → LawyerReview): no path checks it where it is used
  NEEDED      ClientFile: var articlesText (LawyerEdit, DocumentsFailed → KeepEdits, HandDocuments): no path checks it where it is used
  NEEDED      ClientFile: var agreementText (LawyerEdit, DocumentsFailed → KeepEdits, HandDocuments): no path checks it where it is used
  NEEDED      ClientFile: var earlyRefusal (EarlyLicencesGranted → PartnerEarlyLicence): no path checks it where it is used
  NEEDED      ClientFile: var earlyLicenceDecision (PartnerEarlyLicence → EarlyLicencesGranted): no path checks it where it is used
  NEEDED      ClientFile: var declaration (Declare → FileRegistration): no path checks it where it is used
  NEEDED      ClientFile: var renewals (CheckReservation, ForgetName → CheckReservation): no path checks it where it is used
  NEEDED      ClientFile: var filing (FileRegistration → RegistryAnswer, CorrectFile): no path checks it where it is used
  NEEDED      ClientFile: var remarks (RegistryAnswer → CorrectFile, PartnerFile): no path checks it where it is used
  NEEDED      ClientFile: var correction (CorrectFile, CorrectFileLate → RegistryAnswer, CorrectFile): no path checks it where it is used
  NEEDED      ClientFile: var formalities (SocialSecurity → Formalities): no path checks it where it is used
  NEEDED      ClientFile: var formalitiesFailure (Formalities → FormalitiesFailed): no path checks it where it is used
  NEEDED      ClientFile: var tradingRefusal (TradingLicencesGranted → PartnerTradingLicence): no path checks it where it is used
  NEEDED      ClientFile: var tradingLicenceDecision (PartnerTradingLicence → TradingLicencesGranted): no path checks it where it is used
  NEEDED      ClientFile: var calendarFailure (DraftCalendar, DraftCalendarFailed, DraftCalendarCheckFailed → CalendarFailed): no path checks it where it is used
  NEEDED      ClientFile: var calendarText (CalendarFailed → HandCalendar): no path checks it where it is used
  NEEDED      ClientFile: file changes.md (CollectChanges → LawyerReview, LawyerEdit): no path checks it where it is used
  NEEDED      ClientFile: parameter founder of FounderCheck (CheckIdentity → FounderCheck/GiveDocuments, FounderCheck/CheckDocuments): no path checks it where it is used
  NEEDED      ClientFile: parameter address of FounderCheck (CheckIdentity → FounderCheck/CheckDocuments): no path checks it where it is used
  NEEDED      ClientFile: parameter nationality of FounderCheck (CheckIdentity → FounderCheck/CheckDocuments): no path checks it where it is used
  NEEDED      ClientFile: parameter founder of Signature (Sign → Signature/SignDocuments, Signature/ShareSignature, Signature/ShareChange): no path checks it where it is used
  NEEDED      ClientFile: parameter articles of Signature (Sign → Signature/SignDocuments): no path checks it where it is used
  NEEDED      ClientFile: parameter agreement of Signature (Sign → Signature/SignDocuments): no path checks it where it is used
  NEEDED      ClientFile: parameter founder of Payment (PayIn → Payment/Pay, Payment/SharePayment): no path checks it where it is used
  NEEDED      ClientFile: parameter amount of Payment (PayIn → Payment/Pay, Payment/SharePayment): no path checks it where it is used
  NEEDED      ClientFile: parameter account of Payment (PayIn → Payment/Pay): no path checks it where it is used
  NEEDED      ClientFile: parameter id of Formality (Formalities → Formality/ShareReference): no path checks it where it is used
  NEEDED      ClientFile: parameter task of Formality (Formalities → Formality/DoFormality): no path checks it where it is used
  NEEDED      ClientFile: parameter company of Formality (Formalities → Formality/DoFormality): no path checks it where it is used
  NEEDED      Formality: var reference (DoFormality → ShareReference): no path checks it where it is used
  NEEDED      FounderCheck: var identityDocument (GiveDocuments → CheckDocuments): no path checks it where it is used
  NEEDED      FounderCheck: var addressProof (GiveDocuments → CheckDocuments): no path checks it where it is used
  NEEDED      FounderCheck: var documentProblem (CheckDocuments → GiveDocuments): no path checks it where it is used
  NEEDED      Signature: var change (SignDocuments → ShareChange): no path checks it where it is used
  branches: 17 decision branches, 17 taken by a path
PASS       bill-work-firm-stopped (firmStopped)
PASS       client-file-approve-licences-licences-corrected-twice-firm-stopped (firmStopped)
PASS       client-file-ask-registry-name-taken-twice-elsewhere (stopped)
PASS       client-file-ask-registry-name-taken-twice-firm-stopped (firmStopped)
PASS       client-file-calendar-failed-calendar-by-hand (created)
PASS       client-file-calendar-failed-calendar-retried-twice-firm-stopped (firmStopped)
PASS       client-file-calendar-failed-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-check-intake-capital-too-low-declined (declined)
PASS       client-file-check-intake-capital-too-low-elsewhere (stopped)
PASS       client-file-check-intake-shares-wrong-declined (declined)
PASS       client-file-check-intake-shares-wrong-elsewhere (stopped)
PASS       client-file-check-reservation-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-check-reservation-reservation-lost-firm-stopped (firmStopped)
PASS       client-file-correct-file-sent-again-twice-firm-stopped (firmStopped)
PASS       client-file-correct-intake-corrected-twice-declined (declined)
PASS       client-file-correct-intake-corrected-twice-elsewhere (stopped)
PASS       client-file-declare-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-documents-failed-documents-by-hand-firm-stopped (firmStopped)
PASS       client-file-documents-failed-documents-retried-twice-firm-stopped (firmStopped)
PASS       client-file-documents-failed-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-draft-calendar-revise-firm-stopped (firmStopped)
PASS       client-file-draft-documents-check-failed-draft-documents-check-failed-firm-stopped (firmStopped)
PASS       client-file-draft-documents-revise-firm-stopped (firmStopped)
PASS       client-file-draft-licences-check-failed-draft-licences-check-failed-firm-stopped (firmStopped)
PASS       client-file-draft-licences-revise-firm-stopped (firmStopped)
PASS       client-file-file-registration-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-formalities-failed-formalities-by-hand-firm-stopped (firmStopped)
PASS       client-file-formalities-failed-formalities-retried-twice-firm-stopped (firmStopped)
PASS       client-file-lawyer-edit-documents-edited-firm-stopped (firmStopped)
PASS       client-file-lawyer-review-documents-returned-twice-firm-stopped (firmStopped)
PASS       client-file-lawyer-review-rounds-spent-firm-stopped (firmStopped)
PASS       client-file-licences-failed-licences-by-hand-elsewhere (stopped)
PASS       client-file-licences-failed-licences-by-hand-firm-stopped (firmStopped)
PASS       client-file-licences-failed-licences-retried-twice-firm-stopped (firmStopped)
PASS       client-file-licences-failed-licences-unreadable-twice-firm-stopped (firmStopped)
PASS       client-file-online-institution-account-opened-firm-stopped (firmStopped)
PASS       client-file-online-institution-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-online-institution-online-refused-twice-firm-stopped (firmStopped)
PASS       client-file-partner-early-licence-early-goes-on-twice-firm-stopped (firmStopped)
PASS       client-file-partner-early-licence-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-partner-file-correct-again-twice-firm-stopped (firmStopped)
PASS       client-file-partner-reservation-new-name-wanted-firm-stopped (firmStopped)
PASS       client-file-partner-trading-licence-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-partner-trading-licence-trading-goes-on-twice-firm-stopped (firmStopped)
PASS       client-file-propose-names-names-proposed-firm-stopped (firmStopped)
PASS       client-file-registry-answer-returned-twice-firm-stopped (firmStopped)
PASS       client-file-regulated-regulated-elsewhere (stopped)
PASS       client-file-renew-name-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-reserve-name-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-review-calendar-calendar-approved (created)
PASS       client-file-review-calendar-calendar-returned-twice-firm-stopped (firmStopped)
PASS       client-file-second-bank-account-opened-firm-stopped (firmStopped)
PASS       client-file-second-bank-firm-stopped-firm-stopped (firmStopped)
PASS       client-file-social-security-social-not-needed-firm-stopped (firmStopped)
PASS       client-file-trading-licences-granted-trading-granted-firm-stopped (firmStopped)
PASS       declined (declined)
PASS       founder-check-check-documents-documents-wanted-twice-declined (declined)
PASS       founder-check-check-documents-documents-wanted-twice-elsewhere (stopped)
PASS       founder-check-check-documents-not-cleared-declined (declined)
PASS       payment-pay-not-paid-twice-firm-stopped (firmStopped)
PASS       release-name-firm-stopped (firmStopped)
PASS       release-name-nothing-reserved (stopped)
PASS       signature-sign-documents-change-asked-firm-stopped (firmStopped)
PASS       stopped-asked-again (stopped)
PASS       stopped (stopped)
AMBIGUOUS  client-file-ask-registry-name-taken-twice-elsewhere: its checks also pass on founder-check-check-documents-documents-wanted-twice-elsewhere (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  declined: its checks also pass on founder-check-check-documents-documents-wanted-twice-declined, founder-check-check-documents-not-cleared-declined (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  ClientFile: 59 of 183 pair(s) no path's trace takes, each on a covering route: IntakeStage/Intake:reask, CheckIdentity:childFailed, CheckIdentity:stopped, IntakeStage/CorrectIntake:reask, Licences/ApproveLicences:stopped, Licences/ApproveLicences:reask, Name/AskRegistry:stopped, Name/AskRegistry:reask, Name/ProposeNames:reask, Licences/LicencesFailed:stopped, Licences/LicencesFailed:reask, Name/ReserveName:stopped …
  unproved  CompanyCreation: 2 of 15 pair(s) no path's trace takes, each on a covering route: RunFile:childFailed, NameRelease/ReleaseName:reask
  unproved  Formality: 1 of 4 pair(s) no path's trace takes, each on a covering route: DoFormality:reask
  unproved  FounderCheck: 1 of 6 pair(s) no path's trace takes, each on a covering route: CheckDocuments:reask
  unproved  Payment: 1 of 4 pair(s) no path's trace takes, each on a covering route: Pay:reask
  unproved  Signature: 1 of 5 pair(s) no path's trace takes, each on a covering route: SignDocuments:reask
(the paths a deadline ends, the timers shortened:)
PASS       client-file-correct-file-deadline-passed-late-firm-stopped (firmStopped)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `client-file-correct-file-deadline-passed-late-firm-stopped`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   ClientFile/DraftCalendarCheckFailed: no generated path sends draftCalendarCheckFailed (a path made for it stops: RunFile: ClientFile never sends DraftCalendarCheckFailed:draftCalendarCheckFailed (declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:soc): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   CompanyCreation/ReleaseName: released → the end stopped: sent as stopped
EVENT   CompanyCreation/ReleaseName: nothingReserved → the end stopped: sent as stopped
```

## Findings

- contested `cover:ClientFile/DraftCalendarCheckFailed`: no generated path sends draftCalendarCheckFailed (a path made for it stops: RunFile: ClientFile never sends DraftCalendarCheckFailed:draftCalendarCheckFailed (declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:soc): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: The route can happen: an assistant whose calendar is refused at each round ends the step with checkFailed, as for the licence list and the documents, whose same routes are played. The generator stops before it, this step being near the end of a long file; dropping the route would end the client's file, against the owner's answer on failed work.
- unchecked `needed:ClientFile`: var reservedUntil (ReserveName, RenewName → CheckReservation, PartnerReservation): no path checks it where it is used
- unchecked `needed:ClientFile`: var sentDraftDocuments (DraftDocuments, KeepEdits, HandDocuments → DraftDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: var reviewRounds (LawyerReview, ForgetName → LawyerReview): no path checks it where it is used
- unchecked `needed:ClientFile`: var articlesText (LawyerEdit, DocumentsFailed → KeepEdits, HandDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: var agreementText (LawyerEdit, DocumentsFailed → KeepEdits, HandDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: var earlyRefusal (EarlyLicencesGranted → PartnerEarlyLicence): no path checks it where it is used
- unchecked `needed:ClientFile`: var earlyLicenceDecision (PartnerEarlyLicence → EarlyLicencesGranted): no path checks it where it is used
- unchecked `needed:ClientFile`: var declaration (Declare → FileRegistration): no path checks it where it is used
- unchecked `needed:ClientFile`: var renewals (CheckReservation, ForgetName → CheckReservation): no path checks it where it is used
- unchecked `needed:ClientFile`: var filing (FileRegistration → RegistryAnswer, CorrectFile): no path checks it where it is used
- unchecked `needed:ClientFile`: var remarks (RegistryAnswer → CorrectFile, PartnerFile): no path checks it where it is used
- unchecked `needed:ClientFile`: var correction (CorrectFile, CorrectFileLate → RegistryAnswer, CorrectFile): no path checks it where it is used
- unchecked `needed:ClientFile`: var formalities (SocialSecurity → Formalities): no path checks it where it is used
- unchecked `needed:ClientFile`: var formalitiesFailure (Formalities → FormalitiesFailed): no path checks it where it is used
- unchecked `needed:ClientFile`: var tradingRefusal (TradingLicencesGranted → PartnerTradingLicence): no path checks it where it is used
- unchecked `needed:ClientFile`: var tradingLicenceDecision (PartnerTradingLicence → TradingLicencesGranted): no path checks it where it is used
- unchecked `needed:ClientFile`: var calendarFailure (DraftCalendar, DraftCalendarFailed, DraftCalendarCheckFailed → CalendarFailed): no path checks it where it is used
- unchecked `needed:ClientFile`: var calendarText (CalendarFailed → HandCalendar): no path checks it where it is used
- unchecked `needed:ClientFile`: file changes.md (CollectChanges → LawyerReview, LawyerEdit): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter founder of FounderCheck (CheckIdentity → FounderCheck/GiveDocuments, FounderCheck/CheckDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter address of FounderCheck (CheckIdentity → FounderCheck/CheckDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter nationality of FounderCheck (CheckIdentity → FounderCheck/CheckDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter founder of Signature (Sign → Signature/SignDocuments, Signature/ShareSignature, Signature/ShareChange): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter articles of Signature (Sign → Signature/SignDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter agreement of Signature (Sign → Signature/SignDocuments): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter founder of Payment (PayIn → Payment/Pay, Payment/SharePayment): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter amount of Payment (PayIn → Payment/Pay, Payment/SharePayment): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter account of Payment (PayIn → Payment/Pay): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter id of Formality (Formalities → Formality/ShareReference): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter task of Formality (Formalities → Formality/DoFormality): no path checks it where it is used
- unchecked `needed:ClientFile`: parameter company of Formality (Formalities → Formality/DoFormality): no path checks it where it is used
- unchecked `needed:Formality`: var reference (DoFormality → ShareReference): no path checks it where it is used
- unchecked `needed:FounderCheck`: var identityDocument (GiveDocuments → CheckDocuments): no path checks it where it is used
- unchecked `needed:FounderCheck`: var addressProof (GiveDocuments → CheckDocuments): no path checks it where it is used
- unchecked `needed:FounderCheck`: var documentProblem (CheckDocuments → GiveDocuments): no path checks it where it is used
- unchecked `needed:Signature`: var change (SignDocuments → ShareChange): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `declined` | `declined` | the shortest route to the end `declined` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `bill-work-firm-stopped` | `firmStopped` | `BillWork` sends `firmStopped`, declined |
| `release-name-nothing-reserved` | `stopped` | `ReleaseName` sends `stopped` (`nothingReserved`) |
| `release-name-firm-stopped` | `firmStopped` | `ReleaseName` sends `firmStopped`, declined |
| `client-file-correct-intake-corrected-twice-elsewhere` | `stopped` | one ClientFile: `CorrectIntake` sends `corrected` back to `CheckIntake` twice, on the route of `stopped` |
| `client-file-ask-registry-name-taken-twice-elsewhere` | `stopped` | one ClientFile: `AskRegistry` sends `nameTaken` back to `NamesLeft` twice, on the route of `stopped` |
| `client-file-check-intake-shares-wrong-elsewhere` | `stopped` | one ClientFile: `CheckIntake` sends `sharesWrong`, on the route of `stopped` |
| `client-file-check-intake-capital-too-low-elsewhere` | `stopped` | one ClientFile: `CheckIntake` sends `capitalTooLow`, on the route of `stopped` |
| `client-file-regulated-regulated-elsewhere` | `stopped` | one ClientFile: `Regulated` sends `regulated`, on the route of `stopped` |
| `client-file-licences-failed-licences-by-hand-elsewhere` | `stopped` | one ClientFile: `LicencesFailed` sends `licencesByHand`, on the route of `stopped` |
| `client-file-calendar-failed-calendar-by-hand` | `created` | one ClientFile: `CalendarFailed` sends `calendarByHand`, on the route of `created` |
| `client-file-review-calendar-calendar-approved` | `created` | one ClientFile: `ReviewCalendar` sends `calendarApproved`, on the route of `created` |
| `founder-check-check-documents-documents-wanted-twice-elsewhere` | `stopped` | one FounderCheck: `CheckDocuments` sends `documentsWanted` back to `GiveDocuments` twice, on the route of `stopped` |
| `client-file-lawyer-review-rounds-spent-firm-stopped` | `firmStopped` | one ClientFile: loop `reviewRounds` spent, `LawyerReview` sends `roundsSpent`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-check-reservation-reservation-lost-firm-stopped` | `firmStopped` | one ClientFile: loop `renewals` spent, `CheckReservation` sends `reservationLost`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-registry-answer-returned-twice-firm-stopped` | `firmStopped` | one ClientFile: loop `fileReturns` spent, `RegistryAnswer` sends `returnedTwice`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-lawyer-review-documents-returned-twice-firm-stopped` | `firmStopped` | one ClientFile: loop `reviewRounds` taken twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-correct-intake-corrected-twice-declined` | `declined` | one ClientFile: `CorrectIntake` sends `corrected` back to `CheckIntake` twice, on the route of `created`; there `Result` sends `declined` |
| `client-file-licences-failed-licences-retried-twice-firm-stopped` | `firmStopped` | one ClientFile: `LicencesFailed` sends `licencesRetried` back to `DraftLicences` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-licences-failed-licences-unreadable-twice-firm-stopped` | `firmStopped` | one ClientFile: `LicencesFailed` sends `licencesUnreadable` back to `LicencesFailed` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-approve-licences-licences-corrected-twice-firm-stopped` | `firmStopped` | one ClientFile: `ApproveLicences` sends `licencesCorrected` back to `DraftLicences` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-ask-registry-name-taken-twice-firm-stopped` | `firmStopped` | one ClientFile: `AskRegistry` sends `nameTaken` back to `NamesLeft` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-documents-failed-documents-retried-twice-firm-stopped` | `firmStopped` | one ClientFile: `DocumentsFailed` sends `documentsRetried` back to `DraftDocuments` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-online-institution-online-refused-twice-firm-stopped` | `firmStopped` | one ClientFile: `OnlineInstitution` sends `onlineRefused` back to `PartnerBank` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-partner-early-licence-early-goes-on-twice-firm-stopped` | `firmStopped` | one ClientFile: `PartnerEarlyLicence` sends `earlyGoesOn` back to `EarlyLicencesGranted` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-correct-file-sent-again-twice-firm-stopped` | `firmStopped` | one ClientFile: `CorrectFile` sends `sentAgain` back to `RegistryAnswer` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-partner-file-correct-again-twice-firm-stopped` | `firmStopped` | one ClientFile: `PartnerFile` sends `correctAgain` back to `CorrectFile` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-formalities-failed-formalities-retried-twice-firm-stopped` | `firmStopped` | one ClientFile: `FormalitiesFailed` sends `formalitiesRetried` back to `Formalities` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-partner-trading-licence-trading-goes-on-twice-firm-stopped` | `firmStopped` | one ClientFile: `PartnerTradingLicence` sends `tradingGoesOn` back to `TradingLicencesGranted` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-calendar-failed-calendar-retried-twice-firm-stopped` | `firmStopped` | one ClientFile: `CalendarFailed` sends `calendarRetried` back to `DraftCalendar` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-review-calendar-calendar-returned-twice-firm-stopped` | `firmStopped` | one ClientFile: `ReviewCalendar` sends `calendarReturned` back to `DraftCalendar` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-check-intake-shares-wrong-declined` | `declined` | one ClientFile: `CheckIntake` sends `sharesWrong`, on the route of `created`; there `Result` sends `declined` |
| `client-file-check-intake-capital-too-low-declined` | `declined` | one ClientFile: `CheckIntake` sends `capitalTooLow`, on the route of `created`; there `Result` sends `declined` |
| `client-file-licences-failed-licences-by-hand-firm-stopped` | `firmStopped` | one ClientFile: `LicencesFailed` sends `licencesByHand`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-propose-names-names-proposed-firm-stopped` | `firmStopped` | one ClientFile: `ProposeNames` sends `namesProposed`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-reserve-name-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `ReserveName` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-documents-failed-documents-by-hand-firm-stopped` | `firmStopped` | one ClientFile: `DocumentsFailed` sends `documentsByHand`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-documents-failed-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `DocumentsFailed` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-lawyer-edit-documents-edited-firm-stopped` | `firmStopped` | one ClientFile: `LawyerEdit` sends `documentsEdited`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-second-bank-account-opened-firm-stopped` | `firmStopped` | one ClientFile: `SecondBank` sends `accountOpened`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-second-bank-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `SecondBank` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-online-institution-account-opened-firm-stopped` | `firmStopped` | one ClientFile: `OnlineInstitution` sends `accountOpened`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-online-institution-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `OnlineInstitution` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-partner-early-licence-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `PartnerEarlyLicence` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-declare-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `Declare` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-check-reservation-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `CheckReservation` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-renew-name-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `RenewName` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-partner-reservation-new-name-wanted-firm-stopped` | `firmStopped` | one ClientFile: `PartnerReservation` sends `newNameWanted`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-file-registration-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `FileRegistration` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-correct-file-deadline-passed-late-firm-stopped` | `firmStopped` | one ClientFile: `CorrectFile`'s deadline passes, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-social-security-social-not-needed-firm-stopped` | `firmStopped` | one ClientFile: `SocialSecurity` sends `socialNotNeeded`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-formalities-failed-formalities-by-hand-firm-stopped` | `firmStopped` | one ClientFile: `FormalitiesFailed` sends `formalitiesByHand`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-trading-licences-granted-trading-granted-firm-stopped` | `firmStopped` | one ClientFile: `TradingLicencesGranted` sends `tradingGranted`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-partner-trading-licence-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `PartnerTradingLicence` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-calendar-failed-firm-stopped-firm-stopped` | `firmStopped` | one ClientFile: `CalendarFailed` sends `firmStopped`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-draft-licences-check-failed-draft-licences-check-failed-firm-stopped` | `firmStopped` | one ClientFile: `DraftLicencesCheckFailed` sends `draftLicencesCheckFailed`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-draft-documents-check-failed-draft-documents-check-failed-firm-stopped` | `firmStopped` | one ClientFile: `DraftDocumentsCheckFailed` sends `draftDocumentsCheckFailed`, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-draft-licences-revise-firm-stopped` | `firmStopped` | one ClientFile: the check sends `DraftLicences`'s malformed answer back once, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-draft-documents-revise-firm-stopped` | `firmStopped` | one ClientFile: the check sends `DraftDocuments`'s malformed answer back once, on the route of `created`; there `Result` sends `firmStopped` |
| `client-file-draft-calendar-revise-firm-stopped` | `firmStopped` | one ClientFile: the check sends `DraftCalendar`'s malformed answer back once, on the route of `created`; there `Result` sends `firmStopped` |
| `founder-check-check-documents-documents-wanted-twice-declined` | `declined` | one FounderCheck: `CheckDocuments` sends `documentsWanted` back to `GiveDocuments` twice, on the route of `created`; there `Result` sends `declined` |
| `founder-check-check-documents-not-cleared-declined` | `declined` | one FounderCheck: `CheckDocuments` sends `notCleared`, on the route of `created`; there `Result` sends `declined` |
| `signature-sign-documents-change-asked-firm-stopped` | `firmStopped` | one Signature: `SignDocuments` sends `changeAsked`, on the route of `created`; there `Result` sends `firmStopped` |
| `payment-pay-not-paid-twice-firm-stopped` | `firmStopped` | one Payment: `Pay` sends `notPaid` back to `Pay` twice, on the route of `created`; there `Result` sends `firmStopped` |
| `stopped-asked-again` | `stopped` | the shortest route to the end `stopped`; asked again first (a needed answer left blank, a cancel declined): `BillWork` (speculative) |

Notes:
- no writer of company-file.md before it is read
- no writer of decline-letter.md before it is read
- path created dropped: not realizable by the generated data (Result sends declined, not created)
- path firm-stopped dropped: not realizable by the generated data (Result sends declined, not firmStopped)
- path client-file-lawyer-review-rounds-spent-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerReview:roundsSpent (y:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview ends firmStopped))
- path client-file-check-reservation-reservation-lost-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CheckReservation:reservationLost ( > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation:reservationLost > PartnerReservation ends firmStopped))
- path client-file-registry-answer-returned-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends RegistryAnswer:returnedTwice (Intake ends stopped))
- path client-file-lawyer-review-documents-returned-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerReview:documentsReturned (ameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-lawyer-review-documents-returned-twice-left dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-lawyer-review-documents-returned-twice-left-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerReview:documentsReturned (ameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-licences-failed-licences-retried-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LicencesFailed:licencesRetried (tried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed ends firmStopped))
- path client-file-licences-failed-licences-unreadable-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LicencesFailed:licencesUnreadable ( LicencesFailed:licencesUnreadable > LicencesFailed:licencesUnreadable > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed ends firmStopped))
- path client-file-approve-licences-licences-corrected-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ApproveLicences:licencesCorrected (eLicences:licencesCorrected > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank ends firmStopped))
- path client-file-propose-names-names-proposed-twice dropped: not realizable by the generated data (RunFile: ClientFile never sends ProposeNames:namesProposed (heckIdentity:foundersCleared > Regulated:regulated > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:allTaken > ProposeNames ends stopped))
- path client-file-propose-names-names-proposed-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ProposeNames:namesProposed (heckIdentity:foundersCleared > Regulated:regulated > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:allTaken > ProposeNames ends stopped))
- path client-file-documents-failed-documents-retried-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DocumentsFailed:documentsRetried (ailed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsRetried > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsRetried > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank ends firmStopped))
- path client-file-second-bank-account-opened-twice dropped: not realizable by the generated data (RunFile: ClientFile never sends SecondBank:accountOpened (erved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank ends firmStopped))
- path client-file-second-bank-account-opened-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SecondBank:accountOpened (erved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank ends firmStopped))
- path client-file-online-institution-account-opened-twice dropped: not realizable by the generated data (RunFile: ClientFile never sends OnlineInstitution:accountOpened (ocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution ends firmStopped))
- path client-file-online-institution-account-opened-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends OnlineInstitution:accountOpened (ocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution ends firmStopped))
- path client-file-online-institution-online-refused-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends OnlineInstitution:onlineRefused (ocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution ends firmStopped))
- path client-file-early-licences-granted-early-granted-twice dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesGranted:earlyGranted (ved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted ends firmStopped))
- path client-file-early-licences-granted-early-granted-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesGranted:earlyGranted (ved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted ends firmStopped))
- path client-file-partner-early-licence-early-goes-on-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerEarlyLicence:earlyGoesOn (yIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path client-file-renew-name-renewed-twice dropped: not realizable by the generated data (RunFile: ClientFile never sends RenewName:renewed (CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName ends firmStopped))
- path client-file-renew-name-renewed-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends RenewName:renewed (CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName ends firmStopped))
- path client-file-correct-file-sent-again-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFile:sentAgain (Intake ends stopped))
- path client-file-partner-file-correct-again-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerFile:correctAgain (Intake ends stopped))
- path client-file-formalities-failed-formalities-retried-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FormalitiesFailed:formalitiesRetried (Intake ends stopped))
- path client-file-partner-trading-licence-trading-goes-on-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerTradingLicence:tradingGoesOn (Intake ends stopped))
- path client-file-calendar-failed-calendar-retried-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CalendarFailed:calendarRetried (Intake ends stopped))
- path client-file-review-calendar-calendar-returned-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ReviewCalendar:calendarReturned (Intake ends stopped))
- path client-file-correct-file-late-correction-late-twice dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFileLate:correctionLate (pproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:fileReturned > CorrectFile ends firmStopped))
- path client-file-correct-file-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFileLate:correctionLate (Intake ends stopped))
- path client-file-licences-failed-licences-retried dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-licences-failed-licences-retried-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LicencesFailed:licencesRetried (esFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName ends firmStopped))
- path client-file-licences-failed-licences-unreadable dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-licences-failed-licences-unreadable-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LicencesFailed:licencesUnreadable (tLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesUnreadable > LicencesFailed:licencesRetried > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry ends firmStopped))
- path client-file-licences-failed-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-licences-failed-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LicencesFailed:firmStopped (ected > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed:licencesRetried > DraftLicences:failed > DraftLicencesFailed:draftLicencesFailed > LicencesFailed ends firmStopped))
- path client-file-approve-licences-licences-corrected dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-approve-licences-licences-corrected-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ApproveLicences:licencesCorrected (eLicences:licencesCorrected > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank ends firmStopped))
- path client-file-approve-licences-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-approve-licences-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ApproveLicences:firmStopped (take:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:intakeCorrect > CheckIdentity:foundersCleared > Regulated:regulated > DraftLicences:licencesListed > ApproveLicences ends firmStopped))
- path client-file-ask-registry-name-free dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-ask-registry-name-free-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends AskRegistry:nameFree (licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-ask-registry-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-ask-registry-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends AskRegistry:firmStopped (Intake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:intakeCorrect > CheckIdentity:foundersCleared > Regulated:regulated > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry ends firmStopped))
- path client-file-propose-names-names-proposed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ProposeNames:namesProposed (aftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:nameLeft > AskRegistry:nameTaken > NamesLeft:allTaken > ProposeNames:namesProposed > AskRegistry:nameFree > ReserveName ends firmStopped))
- path client-file-reserve-name-name-reserved dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-reserve-name-name-reserved-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ReserveName:nameReserved (eft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted ends firmStopped))
- path client-file-reserve-name-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ReserveName:firmStopped (CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:intakeCorrect > CheckIdentity:foundersCleared > Regulated:regulated > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName ends firmStopped))
- path client-file-draft-documents-documents-drafted dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-draft-documents-documents-drafted-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftDocuments:documentsDrafted (eft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted ends firmStopped))
- path client-file-documents-failed-documents-retried dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-documents-failed-documents-retried-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DocumentsFailed:documentsRetried (Name:nameReserved > ShareName:nameShared > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsRetried > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-documents-failed-documents-by-hand-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DocumentsFailed:documentsByHand (eName:nameReserved > ShareName:nameShared > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsByHand > HandDocuments:handDocumentsKept > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-documents-failed-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DocumentsFailed:firmStopped (rved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsRetried > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed ends firmStopped))
- path client-file-lawyer-review-documents-approved dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-lawyer-review-documents-approved-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerReview:documentsApproved (eft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted ends firmStopped))
- path client-file-lawyer-review-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-lawyer-review-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerReview:firmStopped (y:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview ends firmStopped))
- path client-file-lawyer-edit-documents-edited-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerEdit:documentsEdited (Returned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:roundsSpent > LawyerEdit:documentsEdited > KeepEdits:editsKept > Sign:allSigned > FirstBank ends firmStopped))
- path client-file-lawyer-edit-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-lawyer-edit-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends LawyerEdit:firmStopped (y:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview ends firmStopped))
- path client-file-first-bank-account-opened dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-first-bank-account-opened-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FirstBank:accountOpened (ed > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path client-file-first-bank-bank-refused dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-first-bank-bank-refused-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FirstBank:bankRefused (erved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare ends firmStopped))
- path client-file-first-bank-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-first-bank-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FirstBank:firmStopped (meReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank ends firmStopped))
- path client-file-second-bank-account-opened-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SecondBank:accountOpened ( > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path client-file-second-bank-second-refused dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-second-bank-second-refused-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SecondBank:secondRefused (areName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution ends firmStopped))
- path client-file-second-bank-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SecondBank:firmStopped (erved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank ends firmStopped))
- path client-file-partner-bank-go-online dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-bank-go-online-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerBank:goOnline (ftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted ends firmStopped))
- path client-file-partner-bank-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-bank-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerBank:firmStopped (ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank ends firmStopped))
- path client-file-partner-bank-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-bank-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerBank:firmStopped (ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank ends firmStopped))
- path client-file-online-institution-account-opened-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends OnlineInstitution:accountOpened (afted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare ends firmStopped))
- path client-file-online-institution-online-refused dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-online-institution-online-refused-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends OnlineInstitution:onlineRefused (wyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution ends firmStopped))
- path client-file-online-institution-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends OnlineInstitution:firmStopped (ocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:secondRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution:onlineRefused > PartnerBank:goOnline > OnlineInstitution ends firmStopped))
- path client-file-certificate-certified dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-certificate-certified-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends Certificate:certified (fted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation ends firmStopped))
- path client-file-certificate-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-certificate-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends Certificate:firmStopped (Reserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:bankRefused > SecondBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-early-licences-needed-early-needed dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-early-licences-needed-early-needed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesNeeded:earlyNeeded (fted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation ends firmStopped))
- path client-file-early-licences-needed-none-early dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-early-licences-needed-none-early-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesNeeded:noneEarly (ntsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:noneEarly > Declare:declared > CheckReservation ends firmStopped))
- path client-file-early-licences-granted-early-granted dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-early-licences-granted-early-granted-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesGranted:earlyGranted (roved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path client-file-early-licences-granted-early-refused dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-early-licences-granted-early-refused-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesGranted:earlyRefused (n:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName ends firmStopped))
- path client-file-early-licences-granted-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-early-licences-granted-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends EarlyLicencesGranted:firmStopped (ved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted ends firmStopped))
- path client-file-partner-early-licence-early-goes-on dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-early-licence-early-goes-on-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerEarlyLicence:earlyGoesOn (ountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence:earlyGoesOn > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation ends firmStopped))
- path client-file-partner-early-licence-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerEarlyLicence:firmStopped (iew:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence ends firmStopped))
- path client-file-partner-early-licence-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerEarlyLicence:firmStopped (iew:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyRefused > PartnerEarlyLicence ends firmStopped))
- path client-file-declare-declared dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-declare-declared-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends Declare:declared (roved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path client-file-declare-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends Declare:firmStopped ( > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare ends firmStopped))
- path client-file-check-reservation-reservation-runs dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-check-reservation-reservation-runs-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CheckReservation:reservationRuns (Intake ends stopped))
- path client-file-check-reservation-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CheckReservation:firmStopped (roved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path client-file-renew-name-renewed dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-renew-name-renewed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends RenewName:renewed (cted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation ends firmStopped))
- path client-file-renew-name-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends RenewName:firmStopped (CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName ends firmStopped))
- path client-file-partner-reservation-new-name-wanted-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerReservation:newNameWanted (Needed:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation:reservationLost > PartnerReservation:newNameWanted > ForgetName:nameForgotten > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName ends firmStopped))
- path client-file-partner-reservation-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-reservation-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerReservation:firmStopped ( > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation:reservationLost > PartnerReservation ends firmStopped))
- path client-file-partner-reservation-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-reservation-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerReservation:firmStopped ( > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationOver > RenewName:renewed > CheckReservation:reservationLost > PartnerReservation ends firmStopped))
- path client-file-file-registration-filed dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-file-registration-filed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FileRegistration:filed (Intake ends stopped))
- path client-file-file-registration-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FileRegistration:firmStopped (Changes:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration ends firmStopped))
- path client-file-registry-answer-registered dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-registry-answer-registered-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends RegistryAnswer:registered (Intake ends stopped))
- path client-file-registry-answer-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-registry-answer-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends RegistryAnswer:firmStopped (d > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer ends firmStopped))
- path client-file-correct-file-sent-again dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-correct-file-sent-again-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFile:sentAgain (Intake ends stopped))
- path client-file-correct-file-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-correct-file-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFile:firmStopped (pproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:fileReturned > CorrectFile ends firmStopped))
- path client-file-correct-file-deadline-passed-late-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFile:deadlinePassed (Intake ends stopped))
- path client-file-partner-file-correct-again dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-file-correct-again-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerFile:correctAgain (Intake ends stopped))
- path client-file-partner-file-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-file-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerFile:firmStopped (yIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:fileReturned > CorrectFile:sentAgain > RegistryAnswer:returnedTwice > PartnerFile ends firmStopped))
- path client-file-partner-file-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-file-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerFile:firmStopped (yIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:fileReturned > CorrectFile:sentAgain > RegistryAnswer:returnedTwice > PartnerFile ends firmStopped))
- path client-file-social-security-social-needed dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-social-security-social-needed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SocialSecurity:socialNeeded (Intake ends stopped))
- path client-file-social-security-social-not-needed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SocialSecurity:socialNotNeeded (Intake ends stopped))
- path client-file-formalities-failed-formalities-retried dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-formalities-failed-formalities-retried-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FormalitiesFailed:formalitiesRetried (Intake ends stopped))
- path client-file-formalities-failed-formalities-by-hand-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FormalitiesFailed:formalitiesByHand (Intake ends stopped))
- path client-file-formalities-failed-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-formalities-failed-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends FormalitiesFailed:firmStopped (encesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalityMissing > FormalitiesFailed:formalitiesRetried > Formalities:formalityMissing > FormalitiesFailed ends firmStopped))
- path client-file-trading-licences-needed-trading-needed dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-trading-licences-needed-trading-needed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends TradingLicencesNeeded:tradingNeeded (Intake ends stopped))
- path client-file-trading-licences-needed-none-for-trading dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-trading-licences-needed-none-for-trading-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends TradingLicencesNeeded:noneForTrading (Intake ends stopped))
- path client-file-trading-licences-granted-trading-granted-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends TradingLicencesGranted:tradingGranted (Intake ends stopped))
- path client-file-trading-licences-granted-trading-refused dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-trading-licences-granted-trading-refused-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends TradingLicencesGranted:tradingRefused (Intake ends stopped))
- path client-file-trading-licences-granted-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-trading-licences-granted-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends TradingLicencesGranted:firmStopped (ckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalitiesDone > TradingLicencesNeeded:tradingNeeded > TradingLicencesGranted:tradingRefused > PartnerTradingLicence:tradingGoesOn > TradingLicencesGranted ends firmStopped))
- path client-file-partner-trading-licence-trading-goes-on dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-partner-trading-licence-trading-goes-on-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerTradingLicence:tradingGoesOn (Intake ends stopped))
- path client-file-partner-trading-licence-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerTradingLicence:firmStopped (istration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalitiesDone > TradingLicencesNeeded:tradingNeeded > TradingLicencesGranted:tradingRefused > PartnerTradingLicence:tradingGoesOn > TradingLicencesGranted:tradingRefused > PartnerTradingLicence ends firmStopped))
- path client-file-partner-trading-licence-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends PartnerTradingLicence:firmStopped (istration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalitiesDone > TradingLicencesNeeded:tradingNeeded > TradingLicencesGranted:tradingRefused > PartnerTradingLicence:tradingGoesOn > TradingLicencesGranted:tradingRefused > PartnerTradingLicence ends firmStopped))
- path client-file-draft-calendar-calendar-drafted dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-draft-calendar-calendar-drafted-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftCalendar:calendarDrafted (Intake ends stopped))
- path client-file-calendar-failed-calendar-retried dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-calendar-failed-calendar-retried-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CalendarFailed:calendarRetried (Intake ends stopped))
- path client-file-calendar-failed-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CalendarFailed:firmStopped (vationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalitiesDone > TradingLicencesNeeded:tradingNeeded > TradingLicencesGranted:tradingGranted > DraftCalendar:failed > DraftCalendarFailed:draftCalendarFailed > CalendarFailed ends firmStopped))
- path client-file-review-calendar-calendar-returned dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-review-calendar-calendar-returned-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ReviewCalendar:calendarReturned (Intake ends stopped))
- path client-file-review-calendar-firm-stopped dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-review-calendar-firm-stopped-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends ReviewCalendar:firmStopped (declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalitiesDone > TradingLicencesNeeded:tradingNeeded > TradingLicencesGranted:tradingGranted > DraftCalendar:calendarDrafted > ReviewCalendar ends firmStopped))
- path client-file-correct-file-late-correction-late dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFileLate:correctionLate (pproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:fileReturned > CorrectFile ends firmStopped))
- path client-file-correct-file-late-correction-late-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CorrectFileLate:correctionLate (Intake ends stopped))
- path client-file-draft-licences-check-failed-draft-licences-check-failed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftLicencesCheckFailed:draftLicencesCheckFailed (take:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:intakeCorrect > CheckIdentity:foundersCleared > Regulated:regulated > DraftLicences:licencesListed > ApproveLicences ends firmStopped))
- path client-file-draft-documents-failed-draft-documents-failed dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path client-file-draft-documents-failed-draft-documents-failed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftDocumentsFailed:draftDocumentsFailed (erved > ShareName:nameShared > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsRetried > DraftDocuments:failed > DraftDocumentsFailed:draftDocumentsFailed > DocumentsFailed:documentsRetried > DraftDocuments:documentsDrafted > LawyerReview ends firmStopped))
- path client-file-draft-documents-check-failed-draft-documents-check-failed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftDocumentsCheckFailed:draftDocumentsCheckFailed (proved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview:documentsReturned > DraftDocuments:documentsDrafted > LawyerReview ends firmStopped))
- path client-file-draft-calendar-check-failed-draft-calendar-check-failed dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftCalendarCheckFailed:draftCalendarCheckFailed (declared > CheckReservation:reservationRuns > FileRegistration:filed > RegistryAnswer:registered > SocialSecurity:socialNeeded > Formalities:formalitiesDone > TradingLicencesNeeded:tradingNeeded > TradingLicencesGranted:tradingGranted > DraftCalendar:calendarDrafted > ReviewCalendar ends firmStopped))
- path client-file-draft-calendar-check-failed-draft-calendar-check-failed-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftCalendarCheckFailed:draftCalendarCheckFailed (Intake ends stopped))
- path client-file-draft-licences-revise-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftLicences:revise (entity:foundersCleared > Regulated:regulated > DraftLicences:revise > DraftLicences:revise > DraftLicences:revise > DraftLicences:revise > DraftLicences:revise > DraftLicences:licencesListed > ApproveLicences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName ends firmStopped))
- path client-file-draft-documents-revise-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftDocuments:revise (Licences:licencesApproved > NamesLeft:nameLeft > AskRegistry:nameFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:revise > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path client-file-draft-calendar-revise-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DraftCalendar:revise (Intake ends stopped))
- path founder-check-check-documents-not-cleared-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CheckDocuments:notCleared (ake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:intakeCorrect > CheckIdentity FounderCheck never sends CheckDocuments:notCleared))
- path founder-check-check-documents-not-cleared-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends CheckDocuments:notCleared (ake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:foundersWrong > CorrectIntake:corrected > CheckIntake:intakeCorrect > CheckIdentity FounderCheck never sends CheckDocuments:notCleared))
- path signature-sign-documents-change-asked-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SignDocuments:changeAsked (meFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path signature-sign-documents-change-asked-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends SignDocuments:changeAsked (meFree > ReserveName:nameReserved > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:changeWanted > CollectChanges:changesCollected > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate ends firmStopped))
- path payment-pay-not-paid-twice-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends Pay:notPaid (ed > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path payment-pay-not-paid dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path payment-pay-not-paid-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends Pay:notPaid (ed > ShareName:nameShared > DraftDocuments:documentsDrafted > LawyerReview:documentsApproved > Sign:allSigned > FirstBank:accountOpened > PayIn:allPaid > Certificate:certified > EarlyLicencesNeeded:earlyNeeded > EarlyLicencesGranted:earlyGranted > Declare:declared > CheckReservation ends firmStopped))
- path formality-do-formality-not-done dropped: not realizable by the generated data (Result sends firmStopped, not created)
- path formality-do-formality-not-done-elsewhere dropped: not realizable by the generated data (RunFile: ClientFile never sends DoFormality:notDone (Intake ends stopped))
- ClientFile: a cancel during DraftLicences, DraftDocuments, DraftCalendar takes effect at the next step that waits

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `outsideContacts` | Who deals with the registry, the banks and the tax and social security offices? | The case manager, who records their answers. The text does not say who does it; the case manager owns the file, and the assistant is only given drafting and list preparation. | assume | ClientFile: AskRegistry, ReserveName, FirstBank, SecondBank, OnlineInstitution, FileRegistration, RegistryAnswer; Formality.DoFormality: forms of the case manager |
| `cancel-anytime:CompanyCreation.ends.firmStopped` | the source allows firmStopped at any point, but 33 waiting steps cannot end the run there (CompanyCreation/RunFile, ClientFile/Intake, ClientFile/CorrectIntake, ClientFile/CheckIdentity, ClientFile/ApproveLicences, ClientFile/AskRegistry, …): may it happen while they wait, and what happens to the work in progress? | Yes for the client stopping: "The client can stop at any point before the registration is filed", which includes while a step is waiting (practice). Pending requests and tasks are withdrawn, unfinished drafts are not completed, work already done is invoiced, and any reserved name is released. Once the registration is filed, the client can no longer stop this way. This does not give the firm a general right to stop at any moment: the firm stops only where its own checks or decisions lead there (for example a founder who cannot be cleared, or the partner deciding to stop). | fact | ClientFile.cancel (client, end stopped, before Registration); CompanyCreation: BillWork, WriteInvoice, ReleaseName; firmStopped has no cancel |
| `secondExpiry` | What happens when the renewed reservation runs out before the company is registered? | The partner decides. The text allows one renewal and says nothing beyond it, and ending a client's file, or redoing the name and documents, is a judgement call best left to the person who already takes the file's escalations. | assume | ClientFile: loop renewals → PartnerReservation → ForgetName or firmStopped |
| `child-failure:CompanyCreation/RunFile.next.childFailed` | when one ClientFile child fails, what happens to the others and to CompanyCreation? Today the whole run fails | A failure in one piece of work should not end the client's company creation or cancel the other work. The failed item goes to the case manager, who owns the file, to retry or do by hand, while the rest carries on; steps that depend on it wait. Separate client files never affect each other (practice). | assume | ClientFile: LicencesFailed, DocumentsFailed, CalendarFailed (each piece of work that can fail, an agent's, goes to the case manager to retry or do by hand, so the file goes on and no ClientFile fails); FormalitiesFailed (a formality not done; a retry spares those done). The other children hold only forms and writes, which do not fail. |
| `unpaidShare` | What happens when a founder does not pay in their share of the capital? | The founder is asked again. The certificate is issued only "once the whole capital is there", so chasing the payment is the normal practice; the client can still stop if it never arrives. | assume | Payment.Pay: notPaid → Pay |
| `onlineRefusal` | What happens when the online payment institution refuses the account too? | The partner decides again: another institution or stop. The partner already owns this choice, and the purpose is to reach a company that can trade. | assume | ClientFile.OnlineInstitution: onlineRefused → PartnerBank |
| `partnerOnReturn` | What can the partner decide on a file the registry returned twice? | Have it corrected and sent again, or stop. A twice-returned file is escalated so that someone with authority can decide whether it is still worth pursuing. | assume | ClientFile.PartnerFile |
| `lateCorrection` | What happens when the corrected file is not sent again within 15 days? | It goes to the partner. The partner is already the escalation for a troubled registration, and a missed date alone should not end the file. | assume | ClientFile.CorrectFile: deadline 15d, correctionLate → PartnerFile |
| `licenceRefused` | What happens when a needed licence is refused? | The partner decides. The text does not cover a refusal, the company may already be registered by then, and whether to reapply, wait or stop is a serious call for the partner. | assume | ClientFile: EarlyLicencesGranted → PartnerEarlyLicence; TradingLicencesGranted → PartnerTradingLicence |
| `firmStopBilling` | When the firm itself stops the file, is the work done invoiced and the reserved name released, as when the client stops? | No, only when the client stops. The text ties invoicing and release to the client stopping; a reservation left behind lapses on its own, and any billing after a firm stop can be handled outside this process. | assume | CompanyCreation: only clientStopped leads to Billing; firmStopped ends without it |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The reservation is checked, and renewed once, just before the registration is filed, not on the day the 30 days run out.: A timer cannot run beside the other steps of the file; the filing is the act that needs the name still reserved. (source: "if the company is not registered by then, the reservation is renewed once")
- Forms for one founder or for the director are addressed to the role, with the person's name in the message.: The model addresses roles, not particular persons. (source: "the founder is asked for it again")
- No generated path plays the calendar being refused at every round; the route to the case manager (CalendarFailed: retry or write it by hand) stays in the model.: The route can happen: an assistant whose calendar is refused at each round ends the step with checkFailed, as for the licence list and the documents, whose same routes are played. The generator stops before it, this step being near the end of a long file; dropping the route would end the client's file, against the owner's answer on failed work.
- ClientFile: a cancel turned down in CheckIdentity, Sign, PayIn is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- The intake form also asks the sector of the activity, whether the company will employ people and whether the director is paid.: Later routes depend on them and the source does not say where they are learnt. (source: "only when the company will employ people or the director is paid")
- The founders are typed in one field, separated by | or a new line, each as name; address; nationality; share, and must have different names.: A form has no repeated fields. (source: "each with name, address, nationality and share in percent")
- The lawyer can return the documents three times; a fourth return becomes the lawyer's own edit. Changes founders ask for do not start the count again.: A round is read as a return and its revision. (source: "for at most three rounds; after the third the lawyer edits them directly")
- Licences needed before registration must be granted before the registration is filed.: It follows from the list saying which are needed by then. (source: "whether it is needed before registration or only before trading")
- The file runs as a child of the root process.: The client may stop at any point, and the invoice and the release of the name follow that stop. (source: "We then invoice the work done and release the reserved name")
- A person of the firm, or the director, who declines a task stops the file; a founder who gives no documents is not cleared; a founder who has not paid is asked again.: The source names no other end for them. (source: "or to stop")
- When the partner goes on after a lapsed reservation, the next proposed name is tried, the documents are drafted, reviewed and signed again, the bank puts the account and a new certificate in the new name, and the director declares again; founders who paid do not pay again.: The name stands in the documents, the certificate and the declaration; the capital is already paid in. (source: "the reservation is renewed once")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ClientFile/DraftLicences` | assistant | normal | medium | `licencesListed` |
| `ClientFile/DraftDocuments` | assistant | normal | medium | `documentsDrafted` |
| `ClientFile/DraftCalendar` | assistant | normal | medium | `calendarDrafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 5816 lines of JSON; 6 process(es), 74 leaves (3 agent), 94 states with composites;
- library: 90 generated files, 31791 lines; 66 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% CompanyCreation
sequenceDiagram
  participant CompanyCreation as CompanyCreation
  participant ClientFile as ClientFile
  actor role_client as client
  participant FounderCheck as FounderCheck
  actor role_founder as founder
  actor role_compliance_officer as compliance officer
  participant Shared as Run's shared data
  participant ClientFile_agent as ClientFile agent
  actor role_case_manager as case manager
  actor role_lawyer as lawyer
  participant Signature as Signature
  participant Payment as Payment
  actor role_partner as partner
  actor role_director as director
  participant Formality as Formality
  loop each item of ["file"]
    CompanyCreation->>+ClientFile: RunFile spawns ClientFile (documentTemplate, fileId)
      Note over ClientFile: IntakeStage
      ClientFile->>role_client: Intake: asks intake
      role_client-->>ClientFile: answers intake
      ClientFile->>role_client: CorrectIntake: asks correctIntake
      role_client-->>ClientFile: answers correctIntake
      Note over ClientFile: again: CheckIntake —sharesWrong→ CorrectIntake
      Note over ClientFile: again: CheckIntake —capitalTooLow→ CorrectIntake
      Note over ClientFile: again: CorrectIntake —corrected→ CheckIntake
      ClientFile->>role_client: CheckIdentity: asks withdrawCheckIdentity
      role_client-->>ClientFile: answers withdrawCheckIdentity
      loop each item of vars.founders
        ClientFile->>+FounderCheck: CheckIdentity spawns FounderCheck (founder, address, nationality)
          FounderCheck->>role_founder: GiveDocuments: asks giveDocuments
          role_founder-->>FounderCheck: answers giveDocuments
          FounderCheck->>role_compliance_officer: CheckDocuments: asks checkDocuments
          role_compliance_officer-->>FounderCheck: answers checkDocuments
          Note over FounderCheck: again: CheckDocuments —documentsWanted→ GiveDocuments
        FounderCheck-->>-ClientFile: notCleared | cleared (CheckIdentity joins)
      end
      ClientFile->>Shared: DeclineClient writes result/*/decline-letter.md
      Note over ClientFile: Licences
      ClientFile->>ClientFile_agent: DraftLicences (activity, licenceCorrections, licences, sector)
      ClientFile_agent-->>ClientFile: DraftLicences_rounds, licences, licencesFailure
      ClientFile->>role_case_manager: ApproveLicences: asks approveLicences
      role_case_manager-->>ClientFile: answers approveLicences
      ClientFile->>role_client: ApproveLicences: asks withdrawApproveLicences
      role_client-->>ClientFile: answers withdrawApproveLicences
      ClientFile->>role_case_manager: LicencesFailed: asks licencesFailed
      role_case_manager-->>ClientFile: answers licencesFailed
      ClientFile->>role_client: LicencesFailed: asks withdrawLicencesFailed
      role_client-->>ClientFile: answers withdrawLicencesFailed
      Note over ClientFile: again: ApproveLicences —licencesCorrected→ DraftLicences
      Note over ClientFile: again: DraftLicencesFailed —draftLicencesFailed→ LicencesFailed
      Note over ClientFile: again: LicencesFailed —licencesRetried→ DraftLicences
      Note over ClientFile: Name
      ClientFile->>role_case_manager: AskRegistry: asks askRegistry
      role_case_manager-->>ClientFile: answers askRegistry
      ClientFile->>role_client: AskRegistry: asks withdrawAskRegistry
      role_client-->>ClientFile: answers withdrawAskRegistry
      ClientFile->>role_client: ProposeNames: asks proposeNames
      role_client-->>ClientFile: answers proposeNames
      ClientFile->>role_case_manager: ReserveName: asks reserveName
      role_case_manager-->>ClientFile: answers reserveName
      ClientFile->>role_client: ReserveName: asks withdrawReserveName
      role_client-->>ClientFile: answers withdrawReserveName
      Note over ClientFile: again: AskRegistry —nameTaken→ NamesLeft
      Note over ClientFile: again: ProposeNames —namesProposed→ AskRegistry
      ClientFile->>Shared: ShareName writes result/*/reservation.md
      Note over ClientFile: Documents
      ClientFile->>ClientFile_agent: DraftDocuments (articles.md, changes.md, shareholders-agreement.md, activity, address, capital, director, documentTemplate, founders, lawyerComments, reservedName, sentDraftDocuments)
      ClientFile_agent-->>ClientFile: articles.md, shareholders-agreement.md, DraftDocuments_rounds, documentsFailure, sentDraftDocuments
      ClientFile->>role_lawyer: LawyerReview: asks lawyerReview
      role_lawyer-->>ClientFile: answers lawyerReview
      ClientFile->>role_client: LawyerReview: asks withdrawLawyerReview
      role_client-->>ClientFile: answers withdrawLawyerReview
      ClientFile->>role_client: Sign: asks withdrawSign
      role_client-->>ClientFile: answers withdrawSign
      loop each item of vars.founders
        ClientFile->>+Signature: Sign spawns Signature (founder, articles, agreement)
          Signature->>role_founder: SignDocuments: asks signDocuments
          role_founder-->>Signature: answers signDocuments
          Signature->>Shared: ShareSignature writes signatures/*.md
          Signature->>Shared: ShareChange writes signatures/*.md
        Signature-->>-ClientFile: signed | changeWanted (Sign joins)
      end
      ClientFile->>role_lawyer: LawyerEdit: asks lawyerEdit
      role_lawyer-->>ClientFile: answers lawyerEdit
      ClientFile->>role_client: LawyerEdit: asks withdrawLawyerEdit
      role_client-->>ClientFile: answers withdrawLawyerEdit
      ClientFile->>role_case_manager: DocumentsFailed: asks documentsFailed
      role_case_manager-->>ClientFile: answers documentsFailed
      ClientFile->>role_client: DocumentsFailed: asks withdrawDocumentsFailed
      role_client-->>ClientFile: answers withdrawDocumentsFailed
      Shared-->>ClientFile: CollectChanges reads signatures/*.md
      Note over ClientFile: again: LawyerReview —documentsReturned→ DraftDocuments
      Note over ClientFile: again: DraftDocumentsFailed —draftDocumentsFailed→ DocumentsFailed
      Note over ClientFile: again: DocumentsFailed —documentsRetried→ DraftDocuments
      Note over ClientFile: again: CollectChanges —changesCollected→ LawyerReview
      Note over ClientFile: again: KeepEdits —editsKept→ Sign
      Note over ClientFile: again: HandDocuments —handDocumentsKept→ LawyerReview
      Note over ClientFile: Bank
      ClientFile->>role_case_manager: FirstBank: asks firstBank
      role_case_manager-->>ClientFile: answers firstBank
      ClientFile->>role_client: FirstBank: asks withdrawFirstBank
      role_client-->>ClientFile: answers withdrawFirstBank
      ClientFile->>role_client: PayIn: asks withdrawPayIn
      role_client-->>ClientFile: answers withdrawPayIn
      Shared-->>ClientFile: PayIn reads payments/*.md
      loop each item of vars.founders
        ClientFile->>+Payment: PayIn spawns Payment (founder, amount, account)
          Payment->>role_founder: Pay: asks pay
          role_founder-->>Payment: answers pay
          Payment->>Shared: SharePayment writes payments/*.md
        Payment-->>-ClientFile: paid (PayIn joins)
      end
      ClientFile->>role_case_manager: SecondBank: asks secondBank
      role_case_manager-->>ClientFile: answers secondBank
      ClientFile->>role_client: SecondBank: asks withdrawSecondBank
      role_client-->>ClientFile: answers withdrawSecondBank
      ClientFile->>role_case_manager: Certificate: asks certificate
      role_case_manager-->>ClientFile: answers certificate
      ClientFile->>role_client: Certificate: asks withdrawCertificate
      role_client-->>ClientFile: answers withdrawCertificate
      ClientFile->>role_partner: PartnerBank: asks partnerBank
      role_partner-->>ClientFile: answers partnerBank
      ClientFile->>role_client: PartnerBank: asks withdrawPartnerBank
      role_client-->>ClientFile: answers withdrawPartnerBank
      ClientFile->>role_case_manager: OnlineInstitution: asks onlineInstitution
      role_case_manager-->>ClientFile: answers onlineInstitution
      ClientFile->>role_client: OnlineInstitution: asks withdrawOnlineInstitution
      role_client-->>ClientFile: answers withdrawOnlineInstitution
      Note over ClientFile: again: SecondBank —accountOpened→ PayIn
      Note over ClientFile: again: OnlineInstitution —accountOpened→ PayIn
      Note over ClientFile: again: OnlineInstitution —onlineRefused→ PartnerBank
      Note over ClientFile: EarlyLicencesStage
      ClientFile->>role_case_manager: EarlyLicencesGranted: asks earlyLicencesGranted
      role_case_manager-->>ClientFile: answers earlyLicencesGranted
      ClientFile->>role_client: EarlyLicencesGranted: asks withdrawEarlyLicencesGranted
      role_client-->>ClientFile: answers withdrawEarlyLicencesGranted
      ClientFile->>role_partner: PartnerEarlyLicence: asks partnerEarlyLicence
      role_partner-->>ClientFile: answers partnerEarlyLicence
      ClientFile->>role_client: PartnerEarlyLicence: asks withdrawPartnerEarlyLicence
      role_client-->>ClientFile: answers withdrawPartnerEarlyLicence
      Note over ClientFile: again: PartnerEarlyLicence —earlyGoesOn→ EarlyLicencesGranted
      ClientFile->>role_director: Declare: asks declare
      role_director-->>ClientFile: answers declare
      ClientFile->>role_client: Declare: asks withdrawDeclare
      role_client-->>ClientFile: answers withdrawDeclare
      Note over ClientFile: Reservation
      ClientFile->>role_case_manager: CheckReservation: asks checkReservation
      role_case_manager-->>ClientFile: answers checkReservation
      ClientFile->>role_client: CheckReservation: asks withdrawCheckReservation
      role_client-->>ClientFile: answers withdrawCheckReservation
      ClientFile->>role_partner: PartnerReservation: asks partnerReservation
      role_partner-->>ClientFile: answers partnerReservation
      ClientFile->>role_client: PartnerReservation: asks withdrawPartnerReservation
      role_client-->>ClientFile: answers withdrawPartnerReservation
      ClientFile->>role_case_manager: RenewName: asks renewName
      role_case_manager-->>ClientFile: answers renewName
      ClientFile->>role_client: RenewName: asks withdrawRenewName
      role_client-->>ClientFile: answers withdrawRenewName
      ClientFile->>Shared: ForgetName writes result/*/reservation.md
      Note over ClientFile: again: RenewName —renewed→ CheckReservation
      Note over ClientFile: Registration
      ClientFile->>role_case_manager: FileRegistration: asks fileRegistration
      role_case_manager-->>ClientFile: answers fileRegistration
      ClientFile->>role_case_manager: RegistryAnswer: asks registryAnswer
      role_case_manager-->>ClientFile: answers registryAnswer
      ClientFile->>role_partner: PartnerFile: asks partnerFile
      role_partner-->>ClientFile: answers partnerFile
      ClientFile->>role_case_manager: CorrectFile: asks correctFile
      role_case_manager-->>ClientFile: answers correctFile
      Note over ClientFile: again: PartnerFile —correctAgain→ CorrectFile
      Note over ClientFile: again: CorrectFile —sentAgain→ RegistryAnswer
      Note over ClientFile: again: CorrectFileLate —correctionLate→ PartnerFile
      Note over ClientFile: AfterRegistration
      Shared-->>ClientFile: Formalities reads formalities/*.md
      loop each item of vars.formalities
        ClientFile->>+Formality: Formalities spawns Formality (id, task, company)
          Formality->>role_case_manager: DoFormality: asks doFormality
          role_case_manager-->>Formality: answers doFormality
          Formality->>Shared: ShareReference writes formalities/*.md
        Formality-->>-ClientFile: notDone | done (Formalities joins)
      end
      ClientFile->>role_case_manager: FormalitiesFailed: asks formalitiesFailed
      role_case_manager-->>ClientFile: answers formalitiesFailed
      Note over ClientFile: again: SocialSecurity —socialNotNeeded→ Formalities
      Note over ClientFile: again: FormalitiesFailed —formalitiesRetried→ Formalities
      Note over ClientFile: TradingLicencesStage
      ClientFile->>role_case_manager: TradingLicencesGranted: asks tradingLicencesGranted
      role_case_manager-->>ClientFile: answers tradingLicencesGranted
      ClientFile->>role_partner: PartnerTradingLicence: asks partnerTradingLicence
      role_partner-->>ClientFile: answers partnerTradingLicence
      Note over ClientFile: again: PartnerTradingLicence —tradingGoesOn→ TradingLicencesGranted
      Note over ClientFile: Calendar
      ClientFile->>ClientFile_agent: DraftCalendar (calendar.md, activity, calendarComments, directorPaid, employs, licences, reservedName, sector, sentDraftCalendar)
      ClientFile_agent-->>ClientFile: calendar.md, DraftCalendar_rounds, calendarFailure, sentDraftCalendar
      ClientFile->>role_case_manager: ReviewCalendar: asks reviewCalendar
      role_case_manager-->>ClientFile: answers reviewCalendar
      ClientFile->>role_case_manager: CalendarFailed: asks calendarFailed
      role_case_manager-->>ClientFile: answers calendarFailed
      Note over ClientFile: again: ReviewCalendar —calendarReturned→ DraftCalendar
      Note over ClientFile: again: DraftCalendarFailed —draftCalendarFailed→ CalendarFailed
      Note over ClientFile: again: CalendarFailed —calendarRetried→ DraftCalendar
      Shared-->>ClientFile: HandOver reads formalities/tax.md
      Shared-->>ClientFile: HandOver reads signatures/*.md
      ClientFile->>Shared: HandOver writes result/*/company-file.md
      Note over ClientFile: again: Licences —licencesByHand→ Name
      Note over ClientFile: again: Licences —licencesApproved→ Name
      Note over ClientFile: again: EarlyLicencesStage —earlyGranted→ Declare
      Note over ClientFile: again: Reservation —nameForgotten→ Name
      Note over ClientFile: again: AfterRegistration —formalitiesByHand→ TradingLicencesStage
      Note over ClientFile: again: TradingLicencesStage —tradingGranted→ Calendar
      Note over ClientFile: again: Calendar —calendarApproved→ HandOver
    ClientFile-->>-CompanyCreation: stopped | childFailed | declined | firmStopped | created (RunFile joins)
  end
  Note over CompanyCreation: Closing
  Shared-->>CompanyCreation: TakeResult reads result/file/company-file.md
  Shared-->>CompanyCreation: TakeResult reads result/file/decline-letter.md
  Note over CompanyCreation: Billing
  CompanyCreation->>role_case_manager: BillWork: asks billWork
  role_case_manager-->>CompanyCreation: answers billWork
  Note over CompanyCreation: NameRelease
  Shared-->>CompanyCreation: TakeReservation reads result/file/reservation.md
  CompanyCreation->>role_case_manager: ReleaseName: asks releaseName
  role_case_manager-->>CompanyCreation: answers releaseName
```

