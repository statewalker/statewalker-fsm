# RESULT

Verified with stand-ins, no real agent tried: 3 process(es) compiled by the Formalize3 compiler from `model.json` (5761 lines) into 87 files (57173 lines). 70 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Clearance, House, SiteTrack
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Clearance 27 pairs, 11 covering routes; House 102 pairs, 44 covering routes; SiteTrack 83 pairs, 34 covering routes; 35 ms)
cases: ok (85 table leaves, 8409 cases, 79 from cases.json; 998 ms)
  paths-needed: 108 crossings, 86 covered, 22 no path checks; keep 5 of 66 paths: clearance-accept-cost-cost-refused-elsewhere, more-work-nothing-done, real-handed-over, site-track-confirm-not-confirmed-twice, site-track-town-change-town-agreed-twice
  NEEDED      House: parameter price of SiteTrack (BuildFoundations → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (BuildFoundations → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (BuildFoundations → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      House: parameter price of SiteTrack (BuildWalls → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (BuildWalls → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (BuildWalls → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      House: parameter price of SiteTrack (BuildRoof → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (BuildRoof → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (BuildRoof → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      House: parameter price of SiteTrack (BuildWindows → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (BuildWindows → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (BuildWindows → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      House: parameter price of SiteTrack (FitTrades → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (FitTrades → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (FitTrades → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      House: parameter price of SiteTrack (SettleHandover → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (SettleHandover → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (SettleHandover → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      House: parameter price of SiteTrack (ReleaseHoldback → SiteTrack/ManagerChoice): no path checks it where it is used
  NEEDED      House: parameter delaySoFar of SiteTrack (ReleaseHoldback → SiteTrack/Track): no path checks it where it is used
  NEEDED      House: parameter delayNoticeDays of SiteTrack (ReleaseHoldback → SiteTrack/DelayTold): no path checks it where it is used
  NEEDED      SiteTrack: var changesOutside (PriceChange → ChangeOutside): no path checks it where it is used
  branches: 22 decision branches, 21 taken by a path
  BRANCH      Clearance/SpecialFoundations:ordinarySoil: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       assemble-file-file-left-open (handedOver)
PASS       build-foundations-work-ended (cancelled)
PASS       build-roof-work-ended (cancelled)
PASS       build-walls-work-ended (cancelled)
PASS       build-windows-work-ended (cancelled)
PASS       cancelled (cancelled)
PASS       clear-site-site-lost (cancelled)
PASS       clearance-accept-cost-cost-refused-elsewhere (cancelled)
PASS       clearance-object-waived (handedOver)
PASS       clearance-order-survey-survey-not-ordered-elsewhere (cancelled)
PASS       clearance-price-foundations-foundations-not-priced-elsewhere (cancelled)
PASS       clearance-soil-report-soil-not-reported-elsewhere (cancelled)
PASS       clearance-special-foundations-special-needed (handedOver)
PASS       documents-documents-not-sent (cancelled)
PASS       documents-documents-sent-once-asked-again (handedOver)
PASS       documents-documents-sent-once (handedOver)
PASS       draft-plan-failed (handedOver)
PASS       draft-plan-revised (handedOver)
PASS       fit-trades-work-ended (cancelled)
PASS       handed-over (handedOver)
PASS       house-file-failed (handedOver)
PASS       keys-keys-kept (handedOver)
PASS       more-work-nothing-done (handedOver)
PASS       more-work-put-right (handedOver)
PASS       next-finish-plastering-next (handedOver)
PASS       paint-not-painted (handedOver)
PASS       post-permit-not-posted (cancelled)
PASS       refusals-bound-asked-again (cancelled)
PASS       refusals-bound (cancelled)
PASS       replace-finisher-no-finisher (cancelled)
PASS       return-deposit-deposit-open (cancelled)
PASS       review-plan-plan-changes-asked-again (handedOver)
PASS       review-plan-plan-changes (handedOver)
PASS       review-plan-plan-dropped (cancelled)
PASS       revise-not-revised (cancelled)
PASS       save-house-file-house-file-saved (handedOver)
PASS       save-plan-plan-saved (handedOver)
PASS       site-track-confirm-not-confirmed-twice (handedOver)
PASS       site-track-correct-not-corrected-twice (handedOver)
PASS       site-track-delay-told-long-delay (handedOver)
PASS       site-track-forecast-forecast-unchecked-elsewhere (cancelled)
PASS       site-track-forecast-weather-bad (handedOver)
PASS       site-track-foundations-rule-never-with-defects-twice (handedOver)
PASS       site-track-inspect-failed-twice (handedOver)
PASS       site-track-inspect-not-inspected-elsewhere (cancelled)
PASS       site-track-manager-choice-not-decided-elsewhere (cancelled)
PASS       site-track-manager-choice-reduced-accepted (handedOver)
PASS       site-track-manager-choice-replace-chosen-twice (handedOver)
PASS       site-track-new-subcontractor-not-replaced-elsewhere (cancelled)
PASS       site-track-new-trade-trade-named-twice (handedOver)
PASS       site-track-pay-stopped-never-paid-twice (handedOver)
PASS       site-track-price-change-change-not-priced-elsewhere (cancelled)
PASS       site-track-sign-change-change-dropped-twice (handedOver)
PASS       site-track-town-change-town-agreed-twice (handedOver)
PASS       site-track-town-change-town-disagreed-twice (handedOver)
PASS       site-track-work-work-refused (handedOver)
PASS       submit-not-submitted (cancelled)
PASS       tile-not-tiled-tiling-next (cancelled)
PASS       town-answer-refused-sets-2 (handedOver)
PASS       town-answer-refused-sets (handedOver)
PASS       town-answer-refused (handedOver)
PASS       visit-house-accepted (handedOver)
PASS       visit-house-held-back (handedOver)
PASS       visit-house-not-accepted (handedOver)
PASS       write-plan-plan-not-written (cancelled)
AMBIGUOUS  handed-over: its checks also pass on site-track-confirm-not-confirmed-twice, site-track-correct-not-corrected-twice, site-track-pay-stopped-never-paid-twice, site-track-sign-change-change-dropped-twice, site-track-town-change-town-disagreed-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Clearance: 8 of 27 pair(s) no path's trace takes, each on a covering route: Objections/Object:deadlinePassed, Objections/Object:reask, Soil/OrderSurvey:reask, Objections/HandleObjection:reask, Objections/ObjectLate:cleared, Soil/SoilReport:reask, Soil/PriceFoundations:reask, Soil/AcceptCost:reask
  unproved  House: 20 of 102 pair(s) no path's trace takes, each on a covering route: Permit/TownAnswer:deadlinePassed, Permit/TownAnswer:reask, ReturnDeposit:reask, Permit/TownAnswerLate:townSilent, ClearSite:childFailed, Planning/WritePlan:reask, Construction/BuildFoundations:childFailed, Construction/BuildWalls:childFailed, Construction/BuildRoof:childFailed, Construction/BuildWindows:childFailed, Construction/FitTrades:childFailed, Finishing/Plaster:reask …
  unproved  SiteTrack: 24 of 83 pair(s) no path's trace takes, each on a covering route: StageWork/OrderMaterials:reask, TradeWork/DoTrade:reask, Changes/AskChange:reask, Reservation/Correct:deadlinePassed, Reservation/Correct:reask, Payment/Pay:deadlinePassed, Payment/Pay:reask, TradeWork/NewTrade:reask, Changes/PriceChange:reask, Reservation/Confirm:reask, Reservation/CorrectLate:correctionLate, StageWork/Forecast:reask …
(the paths a deadline ends, the timers shortened:)
PASS       clearance-object-deadline-passed-late (handedOver)
PASS       site-track-correct-deadline-passed-late (handedOver)
PASS       site-track-pay-deadline-passed-late (handedOver)
PASS       site-track-pay-reminded-deadline-passed-late (handedOver)
PASS       town-answer-late-town-silent (handedOver)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `town-answer-late-town-silent`, `clearance-object-deadline-passed-late`, `site-track-pay-deadline-passed-late`, `site-track-pay-reminded-deadline-passed-late`, `site-track-correct-deadline-passed-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   House/Settlement: dissolved into its parent: its steps share no cell of their own (5 cross it) (a composite groups states that share cells)
EVENT   House/PermitFile: noFile → the end cancelled: sent as cancelled
EVENT   House/Submit: notSubmitted → the end cancelled: sent as cancelled
EVENT   House/Documents: documentsNotSent → the end cancelled: sent as cancelled
EVENT   House/Revise: notRevised → the end cancelled: sent as cancelled
EVENT   House/ReturnDeposit: depositBack → the end cancelled: sent as cancelled
EVENT   House/ReturnDeposit: depositOpen → the end cancelled: sent as cancelled
EVENT   House/PostPermit: notPosted → the end cancelled: sent as cancelled
EVENT   House/ReviewPlan: planDropped → the end cancelled: sent as cancelled
EVENT   House/WritePlan: planNotWritten → the end cancelled: sent as cancelled
EVENT   House/ReplaceFinisher: noFinisher → the end cancelled: sent as cancelled
EVENT   House/Holdback: notHeld → the end handedOver: sent as handedOver
EVENT   House/ReleaseHoldback: holdbackPaid → the end handedOver: sent as handedOver
EVENT   House/ReleaseHoldback: holdbackStopped → the end handedOver: sent as handedOver
EVENT   House/Close: closed → the end cancelled: sent as cancelled
EVENT   Clearance/PostingPeriod: postingOver → the end cleared: sent as cleared
EVENT   Clearance/HandleObjection: objectionSettled → the end cleared: sent as cleared
EVENT   Clearance/PublishSoil: soilPublished → the end cleared: sent as cleared
EVENT   Clearance/PublishLoss: lossPublished → the end lost: sent as lost
EVENT   Clearance/ObjectLate: unopposed → the end cleared: sent as cleared
EVENT   SiteTrack/PublishStage: stagePublished → the end done: sent as done
EVENT   SiteTrack/Pay: paid → the end done: sent as done
EVENT   SiteTrack/PayReminded: paid → the end done: sent as done
EVENT   SiteTrack/PayStopped: paid → the end done: sent as done
EVENT   SiteTrack/PublishChanges: changesPublished → the end done: sent as done
EVENT   SiteTrack/PublishCertificate: certificatePublished → the end done: sent as done
EVENT   SiteTrack/Confirm: confirmed → the end done: sent as done
EVENT   SiteTrack/Stop: stopPublished → the end stopped: sent as stopped
```

## Findings

- unchecked `needed:House`: parameter price of SiteTrack (BuildFoundations → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (BuildFoundations → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (BuildFoundations → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:House`: parameter price of SiteTrack (BuildWalls → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (BuildWalls → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (BuildWalls → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:House`: parameter price of SiteTrack (BuildRoof → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (BuildRoof → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (BuildRoof → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:House`: parameter price of SiteTrack (BuildWindows → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (BuildWindows → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (BuildWindows → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:House`: parameter price of SiteTrack (FitTrades → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (FitTrades → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (FitTrades → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:House`: parameter price of SiteTrack (SettleHandover → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (SettleHandover → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (SettleHandover → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:House`: parameter price of SiteTrack (ReleaseHoldback → SiteTrack/ManagerChoice): no path checks it where it is used
- unchecked `needed:House`: parameter delaySoFar of SiteTrack (ReleaseHoldback → SiteTrack/Track): no path checks it where it is used
- unchecked `needed:House`: parameter delayNoticeDays of SiteTrack (ReleaseHoldback → SiteTrack/DelayTold): no path checks it where it is used
- unchecked `needed:SiteTrack`: var changesOutside (PriceChange → ChangeOutside): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `handed-over` | `handedOver` | the shortest route to the end `handedOver` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `refusals-bound` | `cancelled` | loop `refusals` taken 1 time(s), then `refusedTwice` |
| `documents-documents-sent-once` | `handedOver` | `Documents` sends `documentsSent` back to `TownAnswer` once |
| `review-plan-plan-changes` | `handedOver` | `ReviewPlan` sends `planChanges` back to `DraftPlan` twice, the second round with the same answers |
| `save-plan-plan-saved` | `handedOver` | `SavePlan` sends `planSaved` back to `BuildFoundations` once |
| `build-foundations-work-ended` | `cancelled` | `BuildFoundations` sends `workEnded` back to `Close` once |
| `build-walls-work-ended` | `cancelled` | `BuildWalls` sends `workEnded` back to `Close` once |
| `build-roof-work-ended` | `cancelled` | `BuildRoof` sends `workEnded` back to `Close` once |
| `build-windows-work-ended` | `cancelled` | `BuildWindows` sends `workEnded` back to `Close` once |
| `fit-trades-work-ended` | `cancelled` | `FitTrades` sends `workEnded` back to `Close` once |
| `paint-not-painted` | `handedOver` | `Paint` sends `notPainted` back to `ReplaceFinisher` once |
| `next-finish-plastering-next` | `handedOver` | `NextFinish` sends `plasteringNext` back to `Plaster` twice, the second round with the same answers |
| `more-work-put-right` | `handedOver` | `MoreWork` sends `putRight` back to `Visit` twice, the second round with the same answers |
| `more-work-nothing-done` | `handedOver` | `MoreWork` sends `nothingDone` back to `Visit` twice, the second round with the same answers |
| `save-house-file-house-file-saved` | `handedOver` | `SaveHouseFile` sends `houseFileSaved` back to `Keys` once |
| `keys-keys-kept` | `handedOver` | `Keys` sends `keysKept` back to `Keys` twice, the second round with the same answers |
| `town-answer-late-town-silent` | `handedOver` | `TownAnswerLate` sends `townSilent` back to `Submit` twice, the second round with the same answers |
| `draft-plan-revised` | `handedOver` | the check sends a malformed answer back once: `DraftPlan`, `HouseFile` |
| `submit-not-submitted` | `cancelled` | `Submit` sends `cancelled` (`notSubmitted`), declined |
| `town-answer-refused` | `handedOver` | `TownAnswer` sends `refused`, declined |
| `documents-documents-not-sent` | `cancelled` | `Documents` sends `cancelled` (`documentsNotSent`), declined |
| `revise-not-revised` | `cancelled` | `Revise` sends `cancelled` (`notRevised`), declined |
| `return-deposit-deposit-open` | `cancelled` | `ReturnDeposit` sends `cancelled` (`depositOpen`), declined |
| `post-permit-not-posted` | `cancelled` | `PostPermit` sends `cancelled` (`notPosted`), declined |
| `clear-site-site-lost` | `cancelled` | `ClearSite` sends `siteLost` |
| `draft-plan-failed` | `handedOver` | `DraftPlan` sends `failed` |
| `review-plan-plan-dropped` | `cancelled` | `ReviewPlan` sends `cancelled` (`planDropped`), declined |
| `write-plan-plan-not-written` | `cancelled` | `WritePlan` sends `cancelled` (`planNotWritten`), declined |
| `replace-finisher-no-finisher` | `cancelled` | `ReplaceFinisher` sends `cancelled` (`noFinisher`), declined |
| `visit-house-accepted` | `handedOver` | `Visit` sends `houseAccepted` |
| `visit-house-held-back` | `handedOver` | `Visit` sends `houseHeldBack` |
| `visit-house-not-accepted` | `handedOver` | `Visit` sends `houseNotAccepted`, declined |
| `house-file-failed` | `handedOver` | `HouseFile` sends `failed` |
| `assemble-file-file-left-open` | `handedOver` | `AssembleFile` sends `fileLeftOpen`, declined |
| `town-answer-refused-sets` | `handedOver` | `TownAnswer` sets `townNote` where `has(answer.note)` |
| `town-answer-refused-sets-2` | `handedOver` | `TownAnswer` sets `townNote` where not `has(answer.note)` |
| `clearance-object-waived` | `handedOver` | one Clearance: `Object` sends `waived`, on the route of `handed-over` |
| `clearance-object-deadline-passed-late` | `handedOver` | one Clearance: `Object`'s deadline passes, on the route of `handed-over` |
| `clearance-order-survey-survey-not-ordered-elsewhere` | `cancelled` | one Clearance: `OrderSurvey` sends `surveyNotOrdered`, on the route of `clear-site-site-lost` |
| `clearance-soil-report-soil-not-reported-elsewhere` | `cancelled` | one Clearance: `SoilReport` sends `soilNotReported`, on the route of `clear-site-site-lost` |
| `clearance-special-foundations-special-needed` | `handedOver` | one Clearance: `SpecialFoundations` sends `specialNeeded`, on the route of `handed-over` |
| `clearance-price-foundations-foundations-not-priced-elsewhere` | `cancelled` | one Clearance: `PriceFoundations` sends `foundationsNotPriced`, on the route of `clear-site-site-lost` |
| `clearance-accept-cost-cost-refused-elsewhere` | `cancelled` | one Clearance: `AcceptCost` sends `costRefused`, on the route of `clear-site-site-lost` |
| `site-track-inspect-failed-twice` | `handedOver` | one SiteTrack: loop `failedInspections` spent, `Inspect` sends `failedTwice`, on the route of `handed-over` |
| `site-track-foundations-rule-never-with-defects-twice` | `handedOver` | one SiteTrack: `FoundationsRule` sends `neverWithDefects` back to `NewSubcontractor` twice, on the route of `handed-over` |
| `site-track-town-change-town-agreed-twice` | `handedOver` | one SiteTrack: `TownChange` sends `townAgreed` back to `SignChange` twice, on the route of `handed-over` |
| `site-track-town-change-town-disagreed-twice` | `handedOver` | one SiteTrack: `TownChange` sends `townDisagreed` back to `AskChange` twice, on the route of `handed-over` |
| `site-track-sign-change-change-dropped-twice` | `handedOver` | one SiteTrack: `SignChange` sends `changeDropped` back to `AskChange` twice, on the route of `handed-over` |
| `site-track-forecast-weather-bad` | `handedOver` | one SiteTrack: `Forecast` sends `weatherBad`, on the route of `handed-over` |
| `site-track-forecast-forecast-unchecked-elsewhere` | `cancelled` | one SiteTrack: `Forecast` sends `forecastUnchecked`, on the route of `build-foundations-work-ended` |
| `site-track-delay-told-long-delay` | `handedOver` | one SiteTrack: `DelayTold` sends `longDelay`, on the route of `handed-over` |
| `site-track-work-work-refused` | `handedOver` | one SiteTrack: `Work` sends `workRefused`, on the route of `handed-over` |
| `site-track-inspect-not-inspected-elsewhere` | `cancelled` | one SiteTrack: `Inspect` sends `notInspected`, on the route of `build-foundations-work-ended` |
| `site-track-new-subcontractor-not-replaced-elsewhere` | `cancelled` | one SiteTrack: `NewSubcontractor` sends `notReplaced`, on the route of `build-foundations-work-ended` |
| `site-track-price-change-change-not-priced-elsewhere` | `cancelled` | one SiteTrack: `PriceChange` sends `changeNotPriced`, on the route of `build-foundations-work-ended` |
| `site-track-manager-choice-replace-chosen-twice` | `handedOver` | one SiteTrack: `ManagerChoice` sends `replaceChosen` back to `NewSubcontractor` twice, on the route of `handed-over` |
| `site-track-pay-stopped-never-paid-twice` | `handedOver` | one SiteTrack: `PayStopped` sends `neverPaid` back to `PayStopped` twice, on the route of `handed-over` |
| `site-track-manager-choice-reduced-accepted` | `handedOver` | one SiteTrack: `ManagerChoice` sends `reducedAccepted`, on the route of `handed-over` |
| `site-track-manager-choice-not-decided-elsewhere` | `cancelled` | one SiteTrack: `ManagerChoice` sends `notDecided`, on the route of `build-walls-work-ended` |
| `site-track-pay-deadline-passed-late` | `handedOver` | one SiteTrack: `Pay`'s deadline passes, on the route of `handed-over` |
| `site-track-pay-reminded-deadline-passed-late` | `handedOver` | one SiteTrack: `PayReminded`'s deadline passes, on the route of `handed-over` |
| `site-track-new-trade-trade-named-twice` | `handedOver` | one SiteTrack: `NewTrade` sends `tradeNamed` back to `DoTrade` twice, on the route of `handed-over` |
| `site-track-correct-not-corrected-twice` | `handedOver` | one SiteTrack: `Correct` sends `notCorrected` back to `Correct` twice, on the route of `handed-over` |
| `site-track-confirm-not-confirmed-twice` | `handedOver` | one SiteTrack: `Confirm` sends `notConfirmed` back to `Correct` twice, on the route of `handed-over` |
| `site-track-correct-deadline-passed-late` | `handedOver` | one SiteTrack: `Correct`'s deadline passes, on the route of `handed-over` |
| `tile-not-tiled-tiling-next` | `cancelled` | `Tile` sends `notTiled`, declined; there `NextFinish` sends `tilingNext` |
| `documents-documents-sent-once-asked-again` | `handedOver` | `Documents` sends `documentsSent` back to `TownAnswer` once; asked again first (a needed answer left blank, a cancel declined): `PermitFile`, `Submit`, `Documents`, `PostPermit`, `Visit`, `Keys` (speculative) |
| `refusals-bound-asked-again` | `cancelled` | loop `refusals` taken 1 time(s), then `refusedTwice`; asked again first (a needed answer left blank, a cancel declined): `Revise` (speculative) |
| `review-plan-plan-changes-asked-again` | `handedOver` | `ReviewPlan` sends `planChanges` back to `DraftPlan` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `ReviewPlan` (speculative) |

Notes:
- no writer of finishes before it is read
- path next-finish-tiling-next dropped: not realizable by the generated data (NextFinish sends plasteringNext, not tilingNext)
- path settle-handover-handover-stopped dropped: not realizable by the generated data (SettleHandover: SiteTrack has no end outside the join)
- path release-holdback-handed-over dropped: not realizable by the generated data (ReleaseHoldback: SiteTrack has no end outside the join)
- path site-track-manager-choice-replace-chosen-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends ManagerChoice:replaceChosen)
- path site-track-pay-stopped-never-paid-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayStopped:neverPaid)
- path site-track-new-trade-trade-named-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Correct:notCorrected)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-foundations-rule-may-accept dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends FoundationsRule:mayAccept)
- path site-track-foundations-rule-may-accept-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends FoundationsRule:mayAccept)
- path site-track-manager-choice-replace-chosen dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends ManagerChoice:replaceChosen)
- path site-track-manager-choice-replace-chosen-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends ManagerChoice:replaceChosen)
- path site-track-manager-choice-reduced-accepted dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends ManagerChoice:reducedAccepted)
- path site-track-manager-choice-not-decided-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends ManagerChoice:notDecided)
- path site-track-pay-not-paid dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Pay:notPaid)
- path site-track-pay-not-paid-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Pay:notPaid)
- path site-track-pay-deadline-passed-late dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Pay:deadlinePassed)
- path site-track-pay-reminded-done dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayReminded:done)
- path site-track-pay-reminded-done-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayReminded:done)
- path site-track-pay-reminded-still-not-paid dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayReminded:stillNotPaid)
- path site-track-pay-reminded-still-not-paid-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayReminded:stillNotPaid)
- path site-track-pay-reminded-deadline-passed-late dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayReminded:deadlinePassed)
- path site-track-pay-stopped-done dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayStopped:done)
- path site-track-pay-stopped-done-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayStopped:done)
- path site-track-pay-stopped-never-paid dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayStopped:neverPaid)
- path site-track-pay-stopped-never-paid-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayStopped:neverPaid)
- path site-track-new-trade-trade-named dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-new-trade-trade-named-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-not-corrected-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-deadline-passed-late dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Correct:deadlinePassed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends Confirm:notConfirmed)
- path site-track-pay-late-unpaid15 dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayLate:unpaid15)
- path site-track-pay-late-unpaid15-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayLate:unpaid15)
- path site-track-pay-reminded-late-unpaid30 dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayRemindedLate:unpaid30)
- path site-track-pay-reminded-late-unpaid30-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends PayRemindedLate:unpaid30)
- path site-track-correct-late-correction-late dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-elsewhere dropped: not realizable by the generated data (BuildFoundations: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-new-trade-trade-named-twice dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected-twice dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Correct:notCorrected)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-new-trade-trade-named dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-new-trade-trade-named-elsewhere dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-not-corrected-elsewhere dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-deadline-passed-late dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Correct:deadlinePassed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-elsewhere dropped: not realizable by the generated data (BuildWalls: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-new-trade-trade-named-twice dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected-twice dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Correct:notCorrected)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-new-trade-trade-named dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-new-trade-trade-named-elsewhere dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-not-corrected-elsewhere dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-deadline-passed-late dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Correct:deadlinePassed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-elsewhere dropped: not realizable by the generated data (BuildRoof: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-new-trade-trade-named-twice dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected-twice dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Correct:notCorrected)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-new-trade-trade-named dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-new-trade-trade-named-elsewhere dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends NewTrade:tradeNamed)
- path site-track-correct-not-corrected dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-not-corrected-elsewhere dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-deadline-passed-late dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Correct:deadlinePassed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-elsewhere dropped: not realizable by the generated data (BuildWindows: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-not-corrected-twice dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Correct:notCorrected)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-twice dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (FitTrades: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (FitTrades: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-not-corrected dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-not-corrected-elsewhere dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Correct:notCorrected)
- path site-track-correct-deadline-passed-late dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Correct:deadlinePassed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Confirm:notConfirmed)
- path site-track-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (FitTrades: SiteTrack never sends Confirm:notConfirmed)
- path site-track-correct-late-correction-late dropped: not realizable by the generated data (FitTrades: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-elsewhere dropped: not realizable by the generated data (FitTrades: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (SettleHandover: SiteTrack never sends CorrectLate:correctionLate (ed > Correct:corrected > Confirm:notConfirmed > Correct:corrected > Confirm:notConfirmed > Correct:corrected > Confirm:notConfirmed > Correct:corrected > Confirm:notConfirmed > Correct:corrected > Confirm:notConfirmed > Correct:corrected > Confirm:notConfirmed > Correct:corrected > Confirm ends done))
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (SettleHandover: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice dropped: not realizable by the generated data (ReleaseHoldback: SiteTrack never sends CorrectLate:correctionLate)
- path site-track-correct-late-correction-late-twice-elsewhere dropped: not realizable by the generated data (ReleaseHoldback: SiteTrack never sends CorrectLate:correctionLate)
- path settle-handover-handover-stopped-none dropped: not realizable by the generated data (ClearSite sends siteLost, not siteCleared)
- path release-holdback-handed-over-none dropped: not realizable by the generated data (ClearSite sends siteLost, not siteCleared)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `townSilent` | What happens when the town has not answered the permit within two months? | The project manager reminds the town and two more months run. Work does not start without a granted permit. | assume | House.TownAnswer deadline townSilent → Submit → TownAnswer; only granted leads to PostPermit |
| `agent-failure:House.steps[DraftPlan,HouseFile].next.failed` | when an agent step of House fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? DraftPlan; HouseFile | Neither should end the run as failed; both hand off to the project manager. DraftPlan: the project manager writes the work plan and the run continues. HouseFile: the project manager assembles the house file and the handover continues. The house is under contract or already built, so a drafting failure must not discard the work done. | assume | House.DraftPlan failed and checkFailed → WritePlan → SavePlan; House.HouseFile failed and checkFailed → AssembleFile → SaveHouseFile → Keys |
| `depositOtherCancels` | Is the client's deposit also returned when the contract is cancelled for another reason (an objection lost, special foundations refused)? | No step: the source returns it only after the second refusal. The text says 'after a second refusal the contract is cancelled and the client's deposit is returned' and gives no refund for other cancellations; any settlement there is left to the contract. | assume | House.ReturnDeposit is reached only by TownAnswer refusedTwice |
| `weatherStages` | Which stages wait for the weather? | Foundations and roof. The text says 'Concrete is not poured and roofing is not done when frost, heavy rain or strong wind is forecast'. | fact | SiteTrack.WeatherBound |
| `townRefusesChange` | What happens to a change of the outside the town does not agree to? | It is dropped, work continues to the approved plans, and the client may ask for another change until the roof is accepted. This is practice: the text says only that such a change 'needs the town's agreement first', so without agreement it is not made. | fact | SiteTrack.TownChange townDisagreed → AskChange |
| `houseRefused` | What happens when the client does not accept the finished house at all? | The visit is held again after more work. This is practice, not text: a finished house is put right and visited again, and nothing in the process cancels the contract at this point. | fact | House.Visit houseNotAccepted → MoreWork → Visit |
| `correctionLate` | What happens when a reservation is not corrected within 30 days? | The correction stays due: the project manager is told it is late and the client keeps holding back the 5% until it is cleared. The text allows the holdback only 'until they are cleared', so it is not forfeited to the client for good. | fact | SiteTrack.Correct correctionLate → Correct; House.ReleaseHoldback only after SettleHandover |
| `keysWhen` | Are the keys handed over before the last invoice is paid and the reservations are cleared? | Yes: the keys are handed over with the house file at handover, after the visit and acceptance, and the rest follows. The last invoice 'is sent at handover' and with reservations the client may hold back 5% 'until they are cleared', so the keys cannot wait for the reservations to be cleared. | fact | House.Keys → Settlement (SettleHandover, Holdback, ReleaseHoldback) |
| `workTurnedDown` | What happens when a subcontractor or a trade turns the work down? | The project manager always names another subcontractor or trade. This is practice: one subcontractor declining is no reason to cancel the client's building contract. | fact | SiteTrack.Work workRefused → NewSubcontractor; SiteTrack.DoTrade notCertified → NewTrade; House.Plaster, Tile and Paint → ReplaceFinisher |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- An invoice unpaid after 30 days stops the work at the end of the round under way, not in the middle of a stage: The invoice is followed up while the next stage is built, as parallel children; one child cannot halt another, so the next round starts only once the invoice is paid. (source: "after 15 more days work stops until it is paid")
- The client can ask for changes while the foundations, the walls and the roof are built; each of these stages closes once the client says there is no further change, and a request open when the roof is accepted is still settled: The changes run as a child in parallel with the stage; one child cannot close another's form when the roof is accepted. (source: "Until the roof is accepted the client can ask for a change")
- Electricity, plumbing and heating, then plastering, tiling and painting, address one role, trade, with the trade's name shown: The model addresses roles, not a particular person; the three trades are parallel children of one process. (source: "done at the same time by three trades")
- The next morning is one day after the check, and each such day counts as one working day of delay: The model's wait knows durations, not a calendar of mornings, weekends and holidays. (source: "the forecast is checked again the next morning")
- Materials are ordered when the stage's round begins, so a long lead time moves the start date: A timer per material before each stage would need a calendar the model does not have; the check that they arrive before the stage starts is kept. (source: "the materials are ordered so that they arrive before the stage starts")
- One objection form stands for all neighbours; a neighbour who says there is none does not shorten the two months: The model addresses a role, not every neighbour; the period then runs in full from that answer. (source: "during which neighbours can object")

## Assumptions and ambiguities

- The assistant is an AI agent: Its work, a plan and a file from given data, is what an agent does; the project manager reviews the plan. (source: "The assistant prepares the work plan")
- The delay the client is told of is the days waited for the weather, over all stages; each further day above five is told again: The source counts it in the same rule as the weather; the days of a change are signed by the client. (source: "The client is told of every delay of more than five working days in total")
- Each invoice is its percentage of the total price at the time it is sent, with special foundations, signed changes and price reductions: The source gives percentages only; earlier invoices are not corrected. (source: "20% at the foundations, 25% at the walls, 20% at the roof, 15% at windows and doors")
- Invoices, reminders and notices are files in the run's shared data: The source names no system that sends them; the client's forms show the amounts. (source: "a reminder is sent")
- The site supervisor checks the forecast: The source does not say who does; the supervisor is on site. (source: "the forecast is checked again the next morning")
- The site supervisor has the checklist of each stage: The source names the checklists without giving them. (source: "the checklist of the stage")
- After a replacement, a further failed inspection of the stage goes to the project manager at once: The stage has then failed at least twice. (source: "After two failed inspections of the same stage the project manager decides")
- Before the house is finished, a person who declines a task the work cannot go on without ends the contract as cancelled, with the reason; subcontractors and trades are replaced instead: Cancelled is the only other end the source names. (source: "the contract is cancelled")
- The last invoice and the holdback are followed up like the others: The source gives the payment rule for any invoice. (source: "If an invoice is not paid within 15 days")
- What is due after acceptance stays due: the keys, a correction or a payment that is declined is asked for again, and nothing then cancels the contract: The owner says nothing cancels the contract once the house is finished, and the source stops work only until the invoice is paid. (source: "work stops until it is paid")
- A house file the project manager leaves open is saved with its missing parts marked to be attached: The owner wants the handover to continue. (source: "The assistant puts together the house file")
- The stopped events of SettleHandover and ReleaseHoldback never fire: payment and reservation tracks have no way to stop: They share the process SiteTrack with the stages and trades, which can stop, so the model must route the event; it goes on instead of cancelling. (source: "(engine) tracks running at the same time share one process")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `House/DraftPlan` | assistant | normal | medium | `planned` |
| `House/HouseFile` | assistant | normal | medium | `fileReady` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 5761 lines of JSON; 3 process(es), 85 leaves (2 agent), 101 states with composites;
- library: 87 generated files, 57173 lines; 70 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% House
sequenceDiagram
  participant House as House
  actor role_architect as architect
  actor role_project_manager as project manager
  actor role_town as town
  participant Clearance as Clearance
  actor role_neighbour as neighbour
  actor role_lawyer as lawyer
  actor role_surveyor as surveyor
  participant Shared as Run's shared data
  actor role_client as client
  participant House_agent as House agent
  participant SiteTrack as SiteTrack
  actor role_site_supervisor as site supervisor
  actor role_subcontractor as subcontractor
  actor role_trade as trade
  Note over House: Permit
  House->>role_architect: PermitFile: asks permitFile
  role_architect-->>House: answers permitFile
  House->>role_project_manager: Submit: asks submit
  role_project_manager-->>House: answers submit
  House->>role_town: TownAnswer: asks townAnswer
  role_town-->>House: answers townAnswer
  House->>role_project_manager: Documents: asks documents
  role_project_manager-->>House: answers documents
  House->>role_architect: Revise: asks revise
  role_architect-->>House: answers revise
  Note over House: again: Documents —documentsSent→ TownAnswer
  Note over House: again: Revise —revised→ Submit
  Note over House: again: TownAnswerLate —townSilent→ Submit
  House->>role_project_manager: PostPermit: asks postPermit
  role_project_manager-->>House: answers postPermit
  House->>role_project_manager: ReturnDeposit: asks returnDeposit
  role_project_manager-->>House: answers returnDeposit
  loop each item of ["objections", "soil"]
    House->>+Clearance: ClearSite spawns Clearance (track, house, postedOn, plans)
      Note over Clearance: Objections
      Clearance->>role_neighbour: Object: asks object
      role_neighbour-->>Clearance: answers object
      Clearance->>role_lawyer: HandleObjection: asks handleObjection
      role_lawyer-->>Clearance: answers handleObjection
      Note over Clearance: Soil
      Clearance->>role_project_manager: OrderSurvey: asks orderSurvey
      role_project_manager-->>Clearance: answers orderSurvey
      Clearance->>role_surveyor: SoilReport: asks soilReport
      role_surveyor-->>Clearance: answers soilReport
      Clearance->>role_project_manager: PriceFoundations: asks priceFoundations
      role_project_manager-->>Clearance: answers priceFoundations
      Clearance->>Shared: PublishSoil writes clearance/*/report.md
      Clearance->>Shared: PublishSoil writes clearance/*/extra.txt
      Clearance->>role_client: AcceptCost: asks acceptCost
      role_client-->>Clearance: answers acceptCost
      Note over Clearance: again: AcceptCost —costAccepted→ PublishSoil
      Clearance->>Shared: PublishLoss writes clearance/*/stop.txt
      Note over Clearance: again: Soil —surveyNotOrdered→ PublishLoss
      Note over Clearance: again: Soil —soilNotReported→ PublishLoss
      Note over Clearance: again: Soil —foundationsNotPriced→ PublishLoss
      Note over Clearance: again: Soil —costRefused→ PublishLoss
    Clearance-->>-House: cleared | lost (ClearSite joins)
  end
  Shared-->>House: RecordClearance reads clearance/soil/extra.txt
  Shared-->>House: RecordClearance reads clearance/soil/report.md
  Note over House: Planning
  House->>House_agent: DraftPlan (soil-report.md, work-plan.md, house, planNotes, plans, sentDraftPlan)
  House_agent-->>House: work-plan.md, DraftPlan_rounds, sentDraftPlan, trades
  House->>role_project_manager: ReviewPlan: asks reviewPlan
  role_project_manager-->>House: answers reviewPlan
  House->>role_project_manager: WritePlan: asks writePlan
  role_project_manager-->>House: answers writePlan
  Note over House: again: DraftPlan —failed→ WritePlan
  Note over House: again: ReviewPlan —planChanges→ DraftPlan
  Note over House: Construction
  loop each item of [{"key": "stage-foundations", "track": "stage", "name": "foundations", "percent": 0}, {"key": "change-foundations", "track": "change", "name": "foundations", "percent": 0}]
    House->>+SiteTrack: BuildFoundations spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (BuildFoundations joins)
  end
  Shared-->>House: RecordFoundations reads changes/foundations.md
  Shared-->>House: RecordFoundations reads changes/foundations.txt
  Shared-->>House: RecordFoundations reads delays/foundations.txt
  Shared-->>House: RecordFoundations reads reductions/foundations.txt
  Shared-->>House: RecordFoundations reads stages/foundations.md
  loop each item of [{"key": "stage-walls", "track": "stage", "name": "walls", "percent": 0}, {"key": "payment-foundations", "track": "payment", "name": "foundations", "percent": 20}, {"key": "change-walls", "track": "change", "name": "walls", "percent": 0}]
    House->>+SiteTrack: BuildWalls spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (BuildWalls joins)
  end
  Shared-->>House: RecordWalls reads changes/walls.md
  Shared-->>House: RecordWalls reads changes/walls.txt
  Shared-->>House: RecordWalls reads delays/walls.txt
  Shared-->>House: RecordWalls reads reductions/walls.txt
  Shared-->>House: RecordWalls reads stages/walls.md
  loop each item of [{"key": "stage-roof", "track": "stage", "name": "roof", "percent": 0}, {"key": "payment-walls", "track": "payment", "name": "walls", "percent": 25}, {"key": "change-roof", "track": "change", "name": "roof", "percent": 0}]
    House->>+SiteTrack: BuildRoof spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (BuildRoof joins)
  end
  Shared-->>House: RecordRoof reads changes/roof.md
  Shared-->>House: RecordRoof reads changes/roof.txt
  Shared-->>House: RecordRoof reads delays/roof.txt
  Shared-->>House: RecordRoof reads reductions/roof.txt
  Shared-->>House: RecordRoof reads stages/roof.md
  loop each item of [{"key": "stage-windows", "track": "stage", "name": "windows", "percent": 0}, {"key": "payment-roof", "track": "payment", "name": "roof", "percent": 20}]
    House->>+SiteTrack: BuildWindows spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (BuildWindows joins)
  end
  Shared-->>House: RecordWindows reads delays/windows.txt
  Shared-->>House: RecordWindows reads reductions/windows.txt
  Shared-->>House: RecordWindows reads stages/windows.md
  loop each item of [{"key": "trade-electricity", "track": "trade", "name": "electricity", "percent": 0}, {"key": "trade-plumbing", "track": "trade", "name": "plumbing", "percent": 0}, {"key": "trade-heating", "track": "trade", "name": "heating", "percent": 0}, {"key": "payment-windows", "track": "payment", "name": "windows", "percent": 15}]
    House->>+SiteTrack: FitTrades spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (FitTrades joins)
  end
  Note over House: Finishing
  House->>role_trade: Plaster: asks plaster
  role_trade-->>House: answers plaster
  House->>role_trade: Tile: asks tile
  role_trade-->>House: answers tile
  House->>role_project_manager: ReplaceFinisher: asks replaceFinisher
  role_project_manager-->>House: answers replaceFinisher
  House->>role_trade: Paint: asks paint
  role_trade-->>House: answers paint
  Note over House: again: Tile —notTiled→ ReplaceFinisher
  Note over House: again: Paint —notPainted→ ReplaceFinisher
  Note over House: again: NextFinish —plasteringNext→ Plaster
  Note over House: again: NextFinish —tilingNext→ Tile
  Note over House: again: NextFinish —paintingNext→ Paint
  Note over House: Acceptance
  House->>role_client: Visit: asks visit
  role_client-->>House: answers visit
  House->>role_project_manager: MoreWork: asks moreWork
  role_project_manager-->>House: answers moreWork
  Note over House: again: MoreWork —putRight→ Visit
  Note over House: again: MoreWork —nothingDone→ Visit
  Note over House: FilePapers
  Shared-->>House: Certificates reads certificates/*.md
  House->>House_agent: HouseFile (certificates.md, house-file.md, work-plan.md, house, plans, sentHouseFile, signedChanges)
  House_agent-->>House: house-file.md, HouseFile_rounds, sentHouseFile
  House->>role_project_manager: AssembleFile: asks assembleFile
  role_project_manager-->>House: answers assembleFile
  Note over House: again: HouseFile —failed→ AssembleFile
  Note over House: again: AssembleFile —fileLeftOpen→ SaveHouseFile
  House->>role_project_manager: Keys: asks keys
  role_project_manager-->>House: answers keys
  loop each item of [{"key": "payment-handover", "track": "payment", "name": "handover", "percent": vars.holdBack ? 15 : 20}] + vars.reservations.map(r, {"key": "reservation-" + slug(r), "track": "reservation", "name": r, "percent": 0})
    House->>+SiteTrack: SettleHandover spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (SettleHandover joins)
  end
  loop each item of [{"key": "payment-holdback", "track": "payment", "name": "holdback", "percent": 5}]
    House->>+SiteTrack: ReleaseHoldback spawns SiteTrack (house, track, name, amount, price, delaySoFar, delayNoticeDays, plan)
      Note over SiteTrack: StageWork
      SiteTrack->>role_project_manager: OrderMaterials: asks orderMaterials
      role_project_manager-->>SiteTrack: answers orderMaterials
      SiteTrack->>role_site_supervisor: Forecast: asks forecast
      role_site_supervisor-->>SiteTrack: answers forecast
      SiteTrack->>role_subcontractor: Work: asks work
      role_subcontractor-->>SiteTrack: answers work
      SiteTrack->>role_site_supervisor: Inspect: asks inspect
      role_site_supervisor-->>SiteTrack: answers inspect
      SiteTrack->>role_project_manager: NewSubcontractor: asks newSubcontractor
      role_project_manager-->>SiteTrack: answers newSubcontractor
      SiteTrack->>Shared: TellClient writes notices/*-delay-*.md
      SiteTrack->>Shared: PublishStage writes stages/*.md
      SiteTrack->>Shared: PublishStage writes delays/*.txt
      SiteTrack->>Shared: PublishStage writes reductions/*.txt
      SiteTrack->>role_project_manager: ManagerChoice: asks managerChoice
      role_project_manager-->>SiteTrack: answers managerChoice
      Note over SiteTrack: again: Forecast —weatherClear→ Work
      Note over SiteTrack: again: Inspect —defectsFound→ WeatherBound
      Note over SiteTrack: again: NewSubcontractor —replaced→ WeatherBound
      Note over SiteTrack: again: TellClient —clientTold→ NextMorning
      Note over SiteTrack: again: NextMorning —morning→ Forecast
      Note over SiteTrack: again: FoundationsRule —neverWithDefects→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —replaceChosen→ NewSubcontractor
      Note over SiteTrack: again: ManagerChoice —reducedAccepted→ PublishStage
      Note over SiteTrack: Payment
      SiteTrack->>Shared: Invoice writes invoices/*.md
      SiteTrack->>role_client: Pay: asks pay
      role_client-->>SiteTrack: answers pay
      SiteTrack->>Shared: Remind writes reminders/*.md
      SiteTrack->>role_client: PayReminded: asks payReminded
      role_client-->>SiteTrack: answers payReminded
      SiteTrack->>Shared: StopWork writes notices/stopped-*.md
      SiteTrack->>role_client: PayStopped: asks payStopped
      role_client-->>SiteTrack: answers payStopped
      Note over SiteTrack: again: PayLate —unpaid15→ Remind
      Note over SiteTrack: again: PayRemindedLate —unpaid30→ StopWork
      Note over SiteTrack: TradeWork
      SiteTrack->>role_trade: DoTrade: asks doTrade
      role_trade-->>SiteTrack: answers doTrade
      SiteTrack->>Shared: PublishCertificate writes certificates/*.md
      SiteTrack->>role_project_manager: NewTrade: asks newTrade
      role_project_manager-->>SiteTrack: answers newTrade
      Note over SiteTrack: again: NewTrade —tradeNamed→ DoTrade
      Note over SiteTrack: Changes
      SiteTrack->>role_client: AskChange: asks askChange
      role_client-->>SiteTrack: answers askChange
      SiteTrack->>Shared: PublishChanges writes changes/*.md
      SiteTrack->>Shared: PublishChanges writes changes/*.txt
      SiteTrack->>role_project_manager: PriceChange: asks priceChange
      role_project_manager-->>SiteTrack: answers priceChange
      SiteTrack->>role_town: TownChange: asks townChange
      role_town-->>SiteTrack: answers townChange
      SiteTrack->>role_client: SignChange: asks signChange
      role_client-->>SiteTrack: answers signChange
      Note over SiteTrack: again: TownChange —townAgreed→ SignChange
      Note over SiteTrack: again: TownChange —townDisagreed→ AskChange
      Note over SiteTrack: again: SignChange —changeSigned→ AskChange
      Note over SiteTrack: again: SignChange —changeDropped→ AskChange
      Note over SiteTrack: Reservation
      SiteTrack->>role_project_manager: Correct: asks correct
      role_project_manager-->>SiteTrack: answers correct
      SiteTrack->>role_client: Confirm: asks confirm
      role_client-->>SiteTrack: answers confirm
      Note over SiteTrack: again: Confirm —notConfirmed→ Correct
      Note over SiteTrack: again: CorrectLate —correctionLate→ Correct
      SiteTrack->>Shared: Stop writes stops/*-*.txt
      Note over SiteTrack: again: StageWork —forecastUnchecked→ Stop
      Note over SiteTrack: again: StageWork —notInspected→ Stop
      Note over SiteTrack: again: StageWork —notDecided→ Stop
      Note over SiteTrack: again: StageWork —notReplaced→ Stop
      Note over SiteTrack: again: TradeWork —noTrade→ Stop
      Note over SiteTrack: again: Changes —changeNotPriced→ Stop
    SiteTrack-->>-House: done | stopped (ReleaseHoldback joins)
  end
  Note over House: again: Planning —planSaved→ Construction
  Note over House: again: Construction —workEnded→ Close
  Note over House: again: Acceptance —houseAccepted→ FilePapers
  Note over House: again: Acceptance —houseHeldBack→ FilePapers
  Note over House: again: FilePapers —houseFileSaved→ Keys
  Note over House: again: SettleHandover —handoverStopped→ Holdback
```

