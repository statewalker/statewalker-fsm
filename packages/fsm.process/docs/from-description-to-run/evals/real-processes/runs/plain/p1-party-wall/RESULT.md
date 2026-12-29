# RESULT

Verified with stand-ins, no real agent tried: 3 process(es) compiled by the Formalize3 compiler from `model.json` (5422 lines) into 66 files (33747 lines). 56 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AppealRight, NeighbourMatter, PartyWall
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AppealRight 13 pairs, 6 covering routes; NeighbourMatter 133 pairs, 51 covering routes; PartyWall 13 pairs, 9 covering routes; 26 ms)
cases: ok (63 table leaves, 25141 cases, 65 from cases.json; 4 events produced only with route data; 1469 ms)
  warning   NO CASE NeighbourMatter/Award/DraftAward: awardDrafted: no case makes its rule hold (when forms.draftAward.status == "answered" && (forms.draftAward.value.start.matches("^[0-9]{4}-[0-9]{2}-[0-9]{2}$") && ((int(); it reads forms.draftAward.value.start, vars.noticeDate, params.noticeMinMonths, params.noticeMaxMonths, forms.draftAward.value.neighbourPays, forms.draftAward.value.totalCost, forms.draftAward.value.surveyorFees, forms.draftAward.value.work, forms.draftAward.value.how, forms.draftAward.value.payments, forms.draftAward.value.allows together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NeighbourMatter/HaveSurveyors: the simulated data takes noSurveyors, not surveyorsStand (the route's earlier inputs decide it))
  warning   NO CASE NeighbourMatter/Court/SetTerms: awardChanged: no case makes its rule hold (when forms.setTerms.status == "answered" && (forms.setTerms.value.start.matches("^[0-9]{4}-[0-9]{2}-[0-9]{2}$") && ((int(form); it reads forms.setTerms.value.start, vars.noticeDate, params.noticeMinMonths, params.noticeMaxMonths, forms.setTerms.value.neighbourPays, forms.setTerms.value.totalCost, vars.surveyorFees, forms.setTerms.value.work, forms.setTerms.value.how, forms.setTerms.value.payments together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NeighbourMatter/HaveSurveyors: the simulated data takes noSurveyors, not surveyorsStand (the route's earlier inputs decide it))
  unreached NeighbourMatter/Award/DraftAward: rule 1 (awardDrafted) never holds in 3110 cases
  unreached NeighbourMatter/Court/SetTerms: rule 1 (awardChanged) never holds in 3107 cases
  paths-needed: 61 crossings, 30 covered, 31 no path checks; keep 3 of 47 paths: appeal-right-neighbour-appeal-appeal-made, neighbour-matter-agree-damage-damage-changes-asked-twice-elsewhere-done-damage-outstanding, neighbour-matter-answer-counter-chosen
  NEEDED      AppealRight: var grounds (OwnerAppeal, NeighbourAppeal, OwnerAppealLate, NeighbourAppealLate → FileNotice): no path checks it where it is used
  NEEDED      AppealRight: var appellant (OwnerAppeal, NeighbourAppeal, OwnerAppealLate, NeighbourAppealLate → FileNotice): no path checks it where it is used
  NEEDED      NeighbourMatter: var noticeDate (GiveNotice → ServeNotice, WriteAgreement, DraftAward, SetTerms, BeginWorks): no path checks it where it is used
  NEEDED      NeighbourMatter: var spokenBefore (GiveNotice → ServeNotice): no path checks it where it is used
  NEEDED      NeighbourMatter: var counterDue (GiveNotice → Counter, LateCounter): no path checks it where it is used
  NEEDED      NeighbourMatter: var surveyorsAppointed (GiveNotice, NeighbourSurveyor, OnBehalf, WhoReplaces, OwnerReplaces → HaveSurveyors): no path checks it where it is used
  NEEDED      NeighbourMatter: var surveyorMode (GiveNotice, OwnerSurveyor, NeighbourSurveyor, OnBehalf → RequestAppointment, NeighbourSurveyor, HowMany, WhoReplaces, HowManyDecide): no path checks it where it is used
  NEEDED      NeighbourMatter: var surveyorName (GiveNotice, OwnerSurveyor, OwnerReplaces → RequestAppointment, NeighbourSurveyor, OnBehalf, DraftAward, NeighbourReplaces, OwnerReplaces, DecideDamage): no path checks it where it is used
  NEEDED      NeighbourMatter: var neighbourSurveyorName (GiveNotice, NeighbourSurveyor, OnBehalf, NeighbourSurveyorLate, NeighbourReplaces, OwnerReplaces → AgreeAward, RequestReplacement, OwnerReplaces, AgreeDamage): no path checks it where it is used
  NEEDED      NeighbourMatter: var neighbourSurveyorBy (GiveNotice, NeighbourSurveyor, OnBehalf, OwnerReplaces → WhoReplaces, OwnerReplaces): no path checks it where it is used
  NEEDED      NeighbourMatter: var damageClaim (GiveNotice, DamageClaim → DecideDamage): no path checks it where it is used
  NEEDED      NeighbourMatter: var counterMade (GiveNotice, Counter, LateCounter → CounterOpen): no path checks it where it is used
  NEEDED      NeighbourMatter: var signatureNote (SignAgreement → RecordAgreement): no path checks it where it is used
  NEEDED      NeighbourMatter: var awardAllows (DraftAward, SetTerms → AgreeAward, ServeAward, AmendAward, Standing): no path checks it where it is used
  NEEDED      NeighbourMatter: var surveyorFees (DraftAward → AgreeAward, ServeAward, SetTerms, AmendAward): no path checks it where it is used
  NEEDED      NeighbourMatter: var withdrawn (DraftAward, AgreeAward, DecideDamage, AgreeDamage → WhoReplaces, OwnerReplaces): no path checks it where it is used
  NEEDED      NeighbourMatter: var awardNotes (AgreeAward, AgreeDamage → DraftAward, DecideDamage): no path checks it where it is used
  NEEDED      NeighbourMatter: var awardNumber (ServeAward → FileAppeal, AppealWindow): no path checks it where it is used
  NEEDED      NeighbourMatter: var rulingReasons (Hear → SetTerms, AmendAward): no path checks it where it is used
  NEEDED      NeighbourMatter: var accessPlan (BeginWorks → AllowAccess, AccessDispute, Works): no path checks it where it is used
  NEEDED      NeighbourMatter: var accessNote (AllowAccess → BeginWorks, AccessDispute, Works): no path checks it where it is used
  NEEDED      NeighbourMatter: var damageDue (DecideDamage → AgreeDamage, WriteDamage, DamageDue): no path checks it where it is used
  NEEDED      NeighbourMatter: var damageRuling (DecideDamage → Repair, DamageClaim, AgreeDamage, WriteDamage): no path checks it where it is used
  NEEDED      NeighbourMatter: file appointment-request.md (RequestAppointment, RequestReplacement → NeighbourSurveyor, NeighbourReplaces): no path checks it where it is used
  NEEDED      NeighbourMatter: file appellants-notice.md (FileAppeal → Hear): no path checks it where it is used
  NEEDED      NeighbourMatter: parameter party of AppealRight (AppealWindow → AppealRight/WhichOwner, AppealRight/FileNotice): no path checks it where it is used
  NEEDED      NeighbourMatter: parameter ownerName of AppealRight (AppealWindow → AppealRight/OwnerAppeal, AppealRight/OwnerAppealLate): no path checks it where it is used
  NEEDED      NeighbourMatter: parameter neighbourName of AppealRight (AppealWindow → AppealRight/NeighbourAppeal, AppealRight/FileNotice, AppealRight/NeighbourAppealLate): no path checks it where it is used
  NEEDED      NeighbourMatter: parameter award of AppealRight (AppealWindow → AppealRight/OwnerAppeal, AppealRight/NeighbourAppeal): no path checks it where it is used
  NEEDED      NeighbourMatter: parameter awardNumber of AppealRight (AppealWindow → AppealRight/FileNotice): no path checks it where it is used
  NEEDED      PartyWall: parameter accessNoticeDays of NeighbourMatter (Matters → NeighbourMatter/BeginWorks, NeighbourMatter/AccessDispute): no path checks it where it is used
  branches: 29 decision branches, 26 taken by a path
  BRANCH      AppealRight/WhichOwner:ownersRight: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AppealRight/WhichOwner:neighboursRight: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      NeighbourMatter/HaveSurveyors:surveyorsStand: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       appeal-right-neighbour-appeal-appeal-made (done)
PASS       done-asked-again (done)
PASS       done (done)
PASS       given-up (givenUp)
PASS       matters-part-not-done-given-up (givenUp)
PASS       neighbour-matter-access-dispute-access-notice-missing-twice (done)
PASS       neighbour-matter-access-dispute-access-to-surveyors-twice (done)
PASS       neighbour-matter-access-dispute-owner-gave-up-elsewhere-given-up (givenUp)
PASS       neighbour-matter-agree-award-changes-asked-twice (done)
PASS       neighbour-matter-agree-award-surveyor-withdrew-twice-elsewhere-given-up (givenUp)
PASS       neighbour-matter-agree-award-surveyor-withdrew (done)
PASS       neighbour-matter-agree-damage-damage-changes-asked-twice-elsewhere-done-damage-outstanding (doneDamageOutstanding)
PASS       neighbour-matter-agree-damage-damage-changes-asked (done)
PASS       neighbour-matter-agree-damage-surveyor-withdrew (done)
PASS       neighbour-matter-allow-access-access-allowed (done)
PASS       neighbour-matter-answer-counter-chosen (done)
PASS       neighbour-matter-begin-works-owner-gave-up-elsewhere-given-up (givenUp)
PASS       neighbour-matter-check-damage-reported-twice (done)
PASS       neighbour-matter-counter-counter-dropped (done)
PASS       neighbour-matter-counter-open-countered (done)
PASS       neighbour-matter-counter-reply-counter-refused (done)
PASS       neighbour-matter-damage-claim-damage-claimed-twice (done)
PASS       neighbour-matter-damage-claim-damage-left-elsewhere-done-damage-outstanding (doneDamageOutstanding)
PASS       neighbour-matter-damage-due-due (done)
PASS       neighbour-matter-decide-damage-surveyor-withdrew (done)
PASS       neighbour-matter-draft-award-surveyor-withdrew-twice-elsewhere-given-up (givenUp)
PASS       neighbour-matter-hear-change-ordered (done)
PASS       neighbour-matter-hear-set-aside-elsewhere-not-allowed (notAllowed)
PASS       neighbour-matter-hear-upheld (done)
PASS       neighbour-matter-how-many-decide-two-decide (done)
PASS       neighbour-matter-late-counter-no-late-counter-twice (done)
PASS       neighbour-matter-matter-damage-matter (done)
PASS       neighbour-matter-neighbour-replaces-neighbour-replaced-elsewhere-given-up (givenUp)
PASS       neighbour-matter-neighbour-surveyor-joint-surveyor-twice-elsewhere-not-allowed (notAllowed)
PASS       neighbour-matter-neighbour-surveyor-joint-surveyor (done)
PASS       neighbour-matter-neighbour-surveyor-none-appointed (done)
PASS       neighbour-matter-on-behalf-owner-stopped-elsewhere-given-up (givenUp)
PASS       neighbour-matter-owner-replaces-owner-replaced-twice-elsewhere-given-up (givenUp)
PASS       neighbour-matter-set-terms-award-changed (done)
PASS       neighbour-matter-sign-agreement-not-signed-twice (done)
PASS       neighbour-matter-who-replaces-joint-withdrew-twice-elsewhere-given-up (givenUp)
PASS       neighbour-matter-who-replaces-joint-withdrew (done)
PASS       neighbour-matter-who-replaces-neighbour-replaces (done)
PASS       neighbour-matter-works-workmen-stopped-elsewhere-given-up (givenUp)
PASS       neighbour-matter-write-agreement-owner-gave-up-elsewhere-given-up (givenUp)
PASS       no-notice-needed (noNoticeNeeded)
PASS       other-rules (otherRules)
  unproved  AppealRight: 6 of 13 pair(s) no path's trace takes, each on a covering route: OwnerAppeal:deadlinePassed, OwnerAppeal:reask, NeighbourAppeal:deadlinePassed, NeighbourAppeal:reask, OwnerAppealLate:noAppeal, NeighbourAppealLate:noAppeal
  unproved  NeighbourMatter: 37 of 133 pair(s) no path's trace takes, each on a covering route: Notice/GiveNotice:reask, Response/Answer:deadlinePassed, Response/Answer:reask, Agreement/WriteAgreement:reask, Response/Counter:deadlinePassed, Response/Counter:reask, Surveyors/HaveSurveyors:surveyorsStand, Response/AnswerLate:silent, Agreement/SignAgreement:reask, Response/CounterReply:deadlinePassed, Response/CounterReply:reask, Response/CounterLate:noCounter …
  unproved  PartyWall: 1 of 13 pair(s) no path's trace takes, each on a covering route: Matters:childFailed
(the paths a deadline ends, the timers shortened:)
PASS       appeal-right-neighbour-appeal-deadline-passed-late (done)
PASS       appeal-right-owner-appeal-deadline-passed-late (done)
PASS       neighbour-matter-answer-deadline-passed-late (done)
PASS       neighbour-matter-counter-deadline-passed-late (done)
PASS       neighbour-matter-counter-reply-deadline-passed-late (done)
PASS       neighbour-matter-late-counter-counter-window-closed-late (done)
PASS       neighbour-matter-late-counter-counter-window-closed-twice-elsewhere-given-up (givenUp)
PASS       neighbour-matter-neighbour-replaces-replacement-lapsed-late (done)
PASS       neighbour-matter-neighbour-surveyor-deadline-passed-late (done)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `neighbour-matter-answer-deadline-passed-late`, `neighbour-matter-counter-deadline-passed-late`, `neighbour-matter-counter-reply-deadline-passed-late`, `neighbour-matter-neighbour-surveyor-deadline-passed-late`, `neighbour-matter-neighbour-replaces-replacement-lapsed-late`, `neighbour-matter-late-counter-counter-window-closed-late`, `appeal-right-owner-appeal-deadline-passed-late`, `appeal-right-neighbour-appeal-deadline-passed-late`, `neighbour-matter-late-counter-counter-window-closed-twice-elsewhere-given-up`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   NeighbourMatter/HaveSurveyors: no generated path sends surveyorsStand (a path made for it stops: Matters: NeighbourMatter never sends HaveSurveyors:surveyorsStand (notSigned > HaveSurveyors:noSurveyors > OwnerSurveyor:settling > Settled:workSettled > WriteAgreement:termsWritten > SignAgreement:signed > RecordAgreement:agreed > BeginWorks:begunWithoutAccess > Works:worksDone > DamageKnown:noDamageKnown > Check:damageReported > Repair:putRight > Check ends reask)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   PartyWall/Outcome: partBarred → the end notAllowed: sent as notAllowed
EVENT   PartyWall/Outcome: partGivenUp → the end givenUp: sent as givenUp
EVENT   PartyWall/Outcome: damageOpen → the end doneDamageOutstanding: sent as doneDamageOutstanding
EVENT   PartyWall/Outcome: allDone → the end done: sent as done
EVENT   AppealRight/FileNotice: noticeFiled → the end appealed: sent as appealed
EVENT   AppealRight/OwnerAppealLate: appealLapsed → the end noAppeal: sent as noAppeal
EVENT   AppealRight/NeighbourAppealLate: appealLapsed → the end noAppeal: sent as noAppeal
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

The library was not reviewed.

## Findings

- untested `cover:NeighbourMatter/HaveSurveyors`: no generated path sends surveyorsStand (a path made for it stops: Matters: NeighbourMatter never sends HaveSurveyors:surveyorsStand (notSigned > HaveSurveyors:noSurveyors > OwnerSurveyor:settling > Settled:workSettled > WriteAgreement:termsWritten > SignAgreement:signed > RecordAgreement:agreed > BeginWorks:begunWithoutAccess > Works:worksDone > DamageKnown:noDamageKnown > Check:damageReported > Repair:putRight > Check ends reask)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:AppealRight`: var grounds (OwnerAppeal, NeighbourAppeal, OwnerAppealLate, NeighbourAppealLate → FileNotice): no path checks it where it is used
- unchecked `needed:AppealRight`: var appellant (OwnerAppeal, NeighbourAppeal, OwnerAppealLate, NeighbourAppealLate → FileNotice): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var noticeDate (GiveNotice → ServeNotice, WriteAgreement, DraftAward, SetTerms, BeginWorks): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var spokenBefore (GiveNotice → ServeNotice): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var counterDue (GiveNotice → Counter, LateCounter): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var surveyorsAppointed (GiveNotice, NeighbourSurveyor, OnBehalf, WhoReplaces, OwnerReplaces → HaveSurveyors): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var surveyorMode (GiveNotice, OwnerSurveyor, NeighbourSurveyor, OnBehalf → RequestAppointment, NeighbourSurveyor, HowMany, WhoReplaces, HowManyDecide): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var surveyorName (GiveNotice, OwnerSurveyor, OwnerReplaces → RequestAppointment, NeighbourSurveyor, OnBehalf, DraftAward, NeighbourReplaces, OwnerReplaces, DecideDamage): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var neighbourSurveyorName (GiveNotice, NeighbourSurveyor, OnBehalf, NeighbourSurveyorLate, NeighbourReplaces, OwnerReplaces → AgreeAward, RequestReplacement, OwnerReplaces, AgreeDamage): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var neighbourSurveyorBy (GiveNotice, NeighbourSurveyor, OnBehalf, OwnerReplaces → WhoReplaces, OwnerReplaces): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var damageClaim (GiveNotice, DamageClaim → DecideDamage): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var counterMade (GiveNotice, Counter, LateCounter → CounterOpen): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var signatureNote (SignAgreement → RecordAgreement): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var awardAllows (DraftAward, SetTerms → AgreeAward, ServeAward, AmendAward, Standing): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var surveyorFees (DraftAward → AgreeAward, ServeAward, SetTerms, AmendAward): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var withdrawn (DraftAward, AgreeAward, DecideDamage, AgreeDamage → WhoReplaces, OwnerReplaces): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var awardNotes (AgreeAward, AgreeDamage → DraftAward, DecideDamage): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var awardNumber (ServeAward → FileAppeal, AppealWindow): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var rulingReasons (Hear → SetTerms, AmendAward): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var accessPlan (BeginWorks → AllowAccess, AccessDispute, Works): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var accessNote (AllowAccess → BeginWorks, AccessDispute, Works): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var damageDue (DecideDamage → AgreeDamage, WriteDamage, DamageDue): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: var damageRuling (DecideDamage → Repair, DamageClaim, AgreeDamage, WriteDamage): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: file appointment-request.md (RequestAppointment, RequestReplacement → NeighbourSurveyor, NeighbourReplaces): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: file appellants-notice.md (FileAppeal → Hear): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: parameter party of AppealRight (AppealWindow → AppealRight/WhichOwner, AppealRight/FileNotice): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: parameter ownerName of AppealRight (AppealWindow → AppealRight/OwnerAppeal, AppealRight/OwnerAppealLate): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: parameter neighbourName of AppealRight (AppealWindow → AppealRight/NeighbourAppeal, AppealRight/FileNotice, AppealRight/NeighbourAppealLate): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: parameter award of AppealRight (AppealWindow → AppealRight/OwnerAppeal, AppealRight/NeighbourAppeal): no path checks it where it is used
- unchecked `needed:NeighbourMatter`: parameter awardNumber of AppealRight (AppealWindow → AppealRight/FileNotice): no path checks it where it is used
- unchecked `needed:PartyWall`: parameter accessNoticeDays of NeighbourMatter (Matters → NeighbourMatter/BeginWorks, NeighbourMatter/AccessDispute): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `done` | `done` | the shortest route to the end `done` |
| `no-notice-needed` | `noNoticeNeeded` | the shortest route to the end `noNoticeNeeded` |
| `other-rules` | `otherRules` | the shortest route to the end `otherRules` |
| `given-up` | `givenUp` | the shortest route to the end `givenUp` |
| `neighbour-matter-sign-agreement-not-signed-twice` | `done` | one NeighbourMatter: `SignAgreement` sends `notSigned` back to `HaveSurveyors` twice, on the route of `done` |
| `neighbour-matter-agree-award-changes-asked-twice` | `done` | one NeighbourMatter: `AgreeAward` sends `changesAsked` back to `DraftAward` twice, on the route of `done` |
| `neighbour-matter-check-damage-reported-twice` | `done` | one NeighbourMatter: `Check` sends `damageReported` back to `Repair` twice, on the route of `done` |
| `neighbour-matter-late-counter-no-late-counter-twice` | `done` | one NeighbourMatter: `LateCounter` sends `noLateCounter` back to `DraftAward` twice, on the route of `done` |
| `neighbour-matter-access-dispute-access-to-surveyors-twice` | `done` | one NeighbourMatter: `AccessDispute` sends `accessToSurveyors` back to `HaveSurveyors` twice, on the route of `done` |
| `neighbour-matter-access-dispute-access-notice-missing-twice` | `done` | one NeighbourMatter: `AccessDispute` sends `accessNoticeMissing` back to `BeginWorks` twice, on the route of `done` |
| `neighbour-matter-damage-claim-damage-claimed-twice` | `done` | one NeighbourMatter: `DamageClaim` sends `damageClaimed` back to `HaveSurveyors` twice, on the route of `done` |
| `neighbour-matter-answer-counter-chosen` | `done` | one NeighbourMatter: `Answer` sends `counterChosen`, on the route of `done` |
| `neighbour-matter-answer-deadline-passed-late` | `done` | one NeighbourMatter: `Answer`'s deadline passes, on the route of `done` |
| `neighbour-matter-counter-counter-dropped` | `done` | one NeighbourMatter: `Counter` sends `counterDropped`, on the route of `done` |
| `neighbour-matter-counter-deadline-passed-late` | `done` | one NeighbourMatter: `Counter`'s deadline passes, on the route of `done` |
| `neighbour-matter-counter-reply-counter-refused` | `done` | one NeighbourMatter: `CounterReply` sends `counterRefused`, on the route of `done` |
| `neighbour-matter-counter-reply-deadline-passed-late` | `done` | one NeighbourMatter: `CounterReply`'s deadline passes, on the route of `done` |
| `neighbour-matter-neighbour-surveyor-joint-surveyor` | `done` | one NeighbourMatter: `NeighbourSurveyor` sends `jointSurveyor`, on the route of `done` |
| `neighbour-matter-neighbour-surveyor-none-appointed` | `done` | one NeighbourMatter: `NeighbourSurveyor` sends `noneAppointed`, on the route of `done` |
| `neighbour-matter-neighbour-surveyor-deadline-passed-late` | `done` | one NeighbourMatter: `NeighbourSurveyor`'s deadline passes, on the route of `done` |
| `neighbour-matter-agree-award-surveyor-withdrew` | `done` | one NeighbourMatter: `AgreeAward` sends `surveyorWithdrew`, on the route of `done` |
| `neighbour-matter-hear-upheld` | `done` | one NeighbourMatter: `Hear` sends `upheld`, on the route of `done` |
| `neighbour-matter-hear-change-ordered` | `done` | one NeighbourMatter: `Hear` sends `changeOrdered`, on the route of `done` |
| `neighbour-matter-set-terms-award-changed` | `done` | one NeighbourMatter: `SetTerms` sends `awardChanged`, on the route of `done` |
| `neighbour-matter-allow-access-access-allowed` | `done` | one NeighbourMatter: `AllowAccess` sends `accessAllowed`, on the route of `done` |
| `neighbour-matter-matter-damage-matter` | `done` | one NeighbourMatter: `Matter` sends `damageMatter`, on the route of `done` |
| `neighbour-matter-who-replaces-joint-withdrew` | `done` | one NeighbourMatter: `WhoReplaces` sends `jointWithdrew`, on the route of `done` |
| `neighbour-matter-who-replaces-neighbour-replaces` | `done` | one NeighbourMatter: `WhoReplaces` sends `neighbourReplaces`, on the route of `done` |
| `neighbour-matter-neighbour-replaces-replacement-lapsed-late` | `done` | one NeighbourMatter: `NeighbourReplaces`'s deadline passes, on the route of `done` |
| `neighbour-matter-counter-open-countered` | `done` | one NeighbourMatter: `CounterOpen` sends `countered`, on the route of `done` |
| `neighbour-matter-late-counter-counter-window-closed-late` | `done` | one NeighbourMatter: `LateCounter`'s deadline passes, on the route of `done` |
| `neighbour-matter-decide-damage-surveyor-withdrew` | `done` | one NeighbourMatter: `DecideDamage` sends `surveyorWithdrew`, on the route of `done` |
| `neighbour-matter-how-many-decide-two-decide` | `done` | one NeighbourMatter: `HowManyDecide` sends `twoDecide`, on the route of `done` |
| `neighbour-matter-agree-damage-damage-changes-asked` | `done` | one NeighbourMatter: `AgreeDamage` sends `damageChangesAsked`, on the route of `done` |
| `neighbour-matter-agree-damage-surveyor-withdrew` | `done` | one NeighbourMatter: `AgreeDamage` sends `surveyorWithdrew`, on the route of `done` |
| `neighbour-matter-damage-due-due` | `done` | one NeighbourMatter: `DamageDue` sends `due`, on the route of `done` |
| `appeal-right-owner-appeal-deadline-passed-late` | `done` | one AppealRight: `OwnerAppeal`'s deadline passes, on the route of `done` |
| `appeal-right-neighbour-appeal-appeal-made` | `done` | one AppealRight: `NeighbourAppeal` sends `appealMade`, on the route of `done` |
| `appeal-right-neighbour-appeal-deadline-passed-late` | `done` | one AppealRight: `NeighbourAppeal`'s deadline passes, on the route of `done` |
| `matters-part-not-done-given-up` | `givenUp` | `Matters` sends `partNotDone`; there `Outcome` sends `givenUp` |
| `neighbour-matter-neighbour-surveyor-joint-surveyor-twice-elsewhere-not-allowed` | `notAllowed` | one NeighbourMatter: `NeighbourSurveyor` sends `jointSurveyor` back to `Matter` twice, on the route of `matters-part-not-done`; there `Outcome` sends `notAllowed` |
| `neighbour-matter-draft-award-surveyor-withdrew-twice-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `DraftAward` sends `surveyorWithdrew` back to `WhoReplaces` twice, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-agree-award-surveyor-withdrew-twice-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `AgreeAward` sends `surveyorWithdrew` back to `WhoReplaces` twice, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-who-replaces-joint-withdrew-twice-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `WhoReplaces` sends `jointWithdrew` back to `HaveSurveyors` twice, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-owner-replaces-owner-replaced-twice-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `OwnerReplaces` sends `ownerReplaced` back to `Matter` twice, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-late-counter-counter-window-closed-twice-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `LateCounter` sends `counterWindowClosed` back to `DraftAward` twice, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-agree-damage-damage-changes-asked-twice-elsewhere-done-damage-outstanding` | `doneDamageOutstanding` | one NeighbourMatter: `AgreeDamage` sends `damageChangesAsked` back to `DecideDamage` twice, on the route of `matters-part-not-done`; there `Outcome` sends `doneDamageOutstanding` |
| `neighbour-matter-write-agreement-owner-gave-up-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `WriteAgreement` sends `ownerGaveUp`, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-on-behalf-owner-stopped-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `OnBehalf` sends `ownerStopped`, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-hear-set-aside-elsewhere-not-allowed` | `notAllowed` | one NeighbourMatter: `Hear` sends `setAside`, on the route of `matters-part-not-done`; there `Outcome` sends `notAllowed` |
| `neighbour-matter-begin-works-owner-gave-up-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `BeginWorks` sends `ownerGaveUp`, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-works-workmen-stopped-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `Works` sends `workmenStopped`, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-neighbour-replaces-neighbour-replaced-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `NeighbourReplaces` sends `neighbourReplaced`, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-access-dispute-owner-gave-up-elsewhere-given-up` | `givenUp` | one NeighbourMatter: `AccessDispute` sends `ownerGaveUp`, on the route of `matters-part-not-done`; there `Outcome` sends `givenUp` |
| `neighbour-matter-damage-claim-damage-left-elsewhere-done-damage-outstanding` | `doneDamageOutstanding` | one NeighbourMatter: `DamageClaim` sends `damageLeft`, on the route of `matters-part-not-done`; there `Outcome` sends `doneDamageOutstanding` |
| `done-asked-again` | `done` | the shortest route to the end `done`; asked again first (a needed answer left blank): `Plan` (speculative) |

Notes:
- no writer of results.txt before it is read
- path done-damage-outstanding dropped: not realizable by the generated data (Outcome sends done, not doneDamageOutstanding)
- path not-allowed dropped: not realizable by the generated data (Outcome sends done, not notAllowed)
- path outcome-part-given-up dropped: not realizable by the generated data (Outcome sends done, not givenUp)
- path neighbour-matter-neighbour-surveyor-joint-surveyor-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourSurveyor:jointSurveyor (yors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:oneSurveyor > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-neighbour-surveyor-own-surveyor-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourSurveyor:ownSurveyor (rAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:damageMatter > DecideDamage:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-surveyor-own-surveyor-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourSurveyor:ownSurveyor (rAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:damageMatter > DecideDamage:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-on-behalf-appointed-on-behalf-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OnBehalf:appointedOnBehalf (rdAgreement:agreed > BeginWorks:begunWithoutAccess > Works:worksDone > DamageKnown:noDamageKnown > Check:damageReported > Repair:notPutRight > DamageClaim:damageClaimed > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-on-behalf-appointed-on-behalf-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OnBehalf:appointedOnBehalf (rdAgreement:agreed > BeginWorks:begunWithoutAccess > Works:worksDone > DamageKnown:noDamageKnown > Check:damageReported > Repair:notPutRight > DamageClaim:damageClaimed > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-draft-award-surveyor-withdrew-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends DraftAward:surveyorWithdrew (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-award-award-agreed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeAward:awardAgreed (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-award-award-agreed-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeAward:awardAgreed (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-award-surveyor-withdrew-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeAward:surveyorWithdrew (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-hear-upheld-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Hear:upheld (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-hear-upheld-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Hear:upheld (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-hear-upheld-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Hear:upheld (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-hear-upheld-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Hear:upheld (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-set-terms-upheld-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends SetTerms:upheld (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-set-terms-upheld-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends SetTerms:upheld (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-standing-award-allowed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Standing:awardAllowed (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-standing-award-allowed-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Standing:awardAllowed (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-allow-access-access-allowed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AllowAccess:accessAllowed (DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-allow-access-access-allowed-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AllowAccess:accessAllowed (DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-works-works-done-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Works:worksDone (DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-works-works-done-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Works:worksDone (DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-works-works-damaged-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Works:worksDamaged (DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-works-works-damaged-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Works:worksDamaged (DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-who-replaces-joint-withdrew-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends WhoReplaces:jointWithdrew (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-replaces-neighbour-replaced-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:neighbourReplaced (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-replaces-neighbour-replaced-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:neighbourReplaced (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-replaces-not-replaced-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:notReplaced (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-replaces-not-replaced-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:notReplaced (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-replaces-replacement-lapsed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:replacementLapsed (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-replaces-replacement-lapsed-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:replacementLapsed (> NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:mayCounter > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-owner-replaces-owner-replaced-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OwnerReplaces:ownerReplaced (er > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces ends reask))
- path neighbour-matter-owner-replaces-settling-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OwnerReplaces:settling (er > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces ends reask))
- path neighbour-matter-owner-replaces-settling-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OwnerReplaces:settling (er > LateCounter:lateCounterServed > DraftAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:surveyorWithdrew > WhoReplaces:ownerReplaces > OwnerReplaces ends reask))
- path neighbour-matter-late-counter-late-counter-served-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends LateCounter:lateCounterServed (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-late-counter-late-counter-served-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends LateCounter:lateCounterServed (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-late-counter-counter-window-closed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends LateCounter:counterWindowClosed (places:ownerReplaces > OwnerReplaces:ownerReplaced > Matter:workMatter > CounterOpen:mayCounter > LateCounter:counterWindowClosed > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-agree-damage-damage-agreed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeDamage:damageAgreed (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-damage-damage-agreed-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeDamage:damageAgreed (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-damage-damage-changes-asked-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeDamage:damageChangesAsked (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-damage-surveyor-withdrew-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeDamage:surveyorWithdrew (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-agree-damage-surveyor-withdrew-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AgreeDamage:surveyorWithdrew (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-damage-due-due-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends DamageDue:due (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-damage-due-due-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends DamageDue:due (Appointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:workMatter > CounterOpen:countered > DraftAward:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-surveyor-late-appointment-lapsed-twice dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourSurveyorLate:appointmentLapsed (rAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:damageMatter > DecideDamage:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-neighbour-surveyor-late-appointment-lapsed-twice-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourSurveyorLate:appointmentLapsed (rAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor:jointSurveyor > Matter:damageMatter > DecideDamage:surveyorWithdrew > WhoReplaces:jointWithdrew > HaveSurveyors:noSurveyors > OwnerSurveyor:ownerAppointed > RequestAppointment:appointmentRequested > NeighbourSurveyor ends reask))
- path neighbour-matter-give-notice-owner-gave-up dropped: not realizable by the generated data (Matters: NeighbourMatter never sends GiveNotice:ownerGaveUp)
- path neighbour-matter-give-notice-owner-gave-up-elsewhere dropped: not realizable by the generated data (Outcome sends givenUp, not done)
- path neighbour-matter-write-agreement-owner-gave-up dropped: not realizable by the generated data (Matters: NeighbourMatter never sends WriteAgreement:ownerGaveUp)
- path neighbour-matter-owner-surveyor-owner-stopped dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OwnerSurveyor:ownerStopped)
- path neighbour-matter-owner-surveyor-owner-stopped-elsewhere dropped: not realizable by the generated data (Outcome sends givenUp, not done)
- path neighbour-matter-on-behalf-owner-stopped dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OnBehalf:ownerStopped)
- path neighbour-matter-hear-set-aside dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Hear:setAside)
- path neighbour-matter-standing-award-bars dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Standing:awardBars)
- path neighbour-matter-standing-award-bars-elsewhere dropped: not realizable by the generated data (Outcome sends notAllowed, not done)
- path neighbour-matter-begin-works-owner-gave-up dropped: not realizable by the generated data (Matters: NeighbourMatter never sends BeginWorks:ownerGaveUp)
- path neighbour-matter-works-workmen-stopped dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Works:workmenStopped)
- path neighbour-matter-have-surveyors-surveyors-stand dropped: not realizable by the generated data (Matters: NeighbourMatter never sends HaveSurveyors:surveyorsStand (notSigned > HaveSurveyors:noSurveyors > OwnerSurveyor:settling > Settled:workSettled > WriteAgreement:termsWritten > SignAgreement:signed > RecordAgreement:agreed > BeginWorks:begunWithoutAccess > Works:worksDone > DamageKnown:noDamageKnown > Check:damageReported > Repair:putRight > Check ends reask))
- path neighbour-matter-have-surveyors-surveyors-stand-elsewhere dropped: not realizable by the generated data (Matters: NeighbourMatter never sends HaveSurveyors:surveyorsStand (notSigned > HaveSurveyors:noSurveyors > OwnerSurveyor:settling > Settled:workSettled > WriteAgreement:termsWritten > SignAgreement:signed > RecordAgreement:agreed > BeginWorks:begunWithoutAccess > Works:worksDone > DamageKnown:noDamageKnown > Check:damageReported > Repair:putRight > Check ends reask))
- path neighbour-matter-stopping-damage-open dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Stopping:damageOpen)
- path neighbour-matter-stopping-damage-open-elsewhere dropped: not realizable by the generated data (Outcome sends doneDamageOutstanding, not done)
- path neighbour-matter-stopping-work-open dropped: not realizable by the generated data (Matters: NeighbourMatter never sends Stopping:workOpen)
- path neighbour-matter-stopping-work-open-elsewhere dropped: not realizable by the generated data (Outcome sends givenUp, not done)
- path neighbour-matter-neighbour-replaces-neighbour-replaced dropped: not realizable by the generated data (Matters: NeighbourMatter never sends NeighbourReplaces:neighbourReplaced (laces > RequestReplacement:replacementRequested > NeighbourReplaces:neighbourReplaced > Matter:workMatter > CounterOpen:countered > DraftAward:awardDrafted > HowMany:twoSurveyors > AgreeAward:awardAgreed > ServeAward:awardServed > AppealWindow:noAppeal > Standing:awardAllowed > BeginWorks ends reask))
- path neighbour-matter-owner-replaces-owner-stopped dropped: not realizable by the generated data (Matters: NeighbourMatter never sends OwnerReplaces:ownerStopped)
- path neighbour-matter-owner-replaces-owner-stopped-elsewhere dropped: not realizable by the generated data (Outcome sends givenUp, not done)
- path neighbour-matter-access-dispute-owner-gave-up dropped: not realizable by the generated data (Matters: NeighbourMatter never sends AccessDispute:ownerGaveUp)
- path neighbour-matter-damage-claim-damage-left dropped: not realizable by the generated data (Matters: NeighbourMatter never sends DamageClaim:damageLeft)
- path matters-part-not-done-none dropped: not realizable by the generated data (Outcome sends givenUp, not done)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `severalNeighbours` | When the work touches several neighbours, how is each told? | One run that tells them all at the same time. A run is one piece of building work, but each neighbour gets their own notice and responds separately (consent, refusal, counter notice, surveyor, award, appeal). One neighbour's consent does not bind another, and work affecting a neighbour waits until that neighbour's matter is settled. This follows the brief's 'one piece of building work ... with everybody who takes part'. | assume | Plan names every neighbour; Matters starts one NeighbourMatter for each at the same time, with its own notice, answer, surveyors, award, appeal and start of the works; Outcome joins them. |
| `counterWindow` | A counter notice has a month, an answer 14 days. What if the neighbour is silent for 14 days and then serves a counter notice? | Neither option exactly. After 14 days of silence the dispute process has started. A counter notice served within a month of the first notice is still in time, whether or not it was announced. It does not stop the dispute process: the requested additional works are taken into it and the surveyors deal with them. The text says 'A counter notice must be served within a month of the first notice' and 'The dispute resolution process will also start if they do not respond to your notice within the given time'. That the two combine this way is practice (Party Wall etc. Act 1996), not text. | fact | NeighbourMatter: Answer.silent starts the dispute; Award/CounterOpen and LateCounter take a counter notice until counterDue, announced or not, and DraftAward deals with it. |
| `surveyorWait` | How long does the neighbour have to appoint a surveyor before the owner may appoint one for them? | 10 days, counted from a written request to the neighbour to appoint one. After that the owner may appoint one for them. This is practice (Party Wall etc. Act 1996, s.10(4)), not in the guide. | fact | NeighbourMatter: RequestAppointment writes the request, NeighbourSurveyor waits 10 days from it, then OnBehalf. |
| `awardBars` | Can the surveyors’ award say that the work may not go ahead as planned, and what if a surveyor withdraws before an award? | Yes. The award says 'what work should happen', so it can refuse or limit the work, which then is not allowed as planned. A surveyor withdrawing does not end the process: a replacement is appointed (by the owner who appointed them, or jointly again for an agreed surveyor) and the dispute continues until there is an award. Work in dispute cannot go ahead without an award. It only ends without one if the owner gives the work up, or the neighbours settle in writing. Replacing the surveyor is practice (the 1996 Act), not text. | fact | NeighbourMatter: DraftAward.allows and Standing.awardBars end notAllowed; surveyorWithdrew goes to the phase Replacement; OwnerSurveyor and OwnerReplaces let the owner give up or settle in writing (Settled: the work in Agreement, damage in Repair and Check). |
| `whoAppeals` | Who may appeal against the award in this process? | Either owner: the building owner or an adjoining neighbour, within 14 days of receiving the award. The guide addresses 'you', but the right of appeal belonging to either party is practice and law (1996 Act, s.10(17)), not text. | fact | AppealWindow starts AppealRight for the owner and the neighbour at the same time, 14 days each. |
| `courtResult` | What can the court’s decision lead to? | The award stands, stands as changed, or is set aside. If it is set aside and nothing replaces it, the work in dispute is not allowed as planned. The court may confirm, modify or rescind an award. This is practice and law (1996 Act, s.10(17)), not in the guide. | fact | NeighbourMatter: Hear upholds, changes (SetTerms, AmendAward) or sets aside; setAside ends notAllowed. |
| `accessRefused` | What if the neighbour does not allow the access they must allow? | The surveyors settle it, because it is a disagreement between the owners: 'You must appoint a surveyor if you and your neighbour cannot agree'. The owner must not force entry, and should first make sure the 14 days' notice was given ('Your neighbour must allow surveyors and workmen access'). The owner can still choose to give the work up. | assume | NeighbourMatter: AllowAccess.accessRefused leads to AccessDispute, which checks the notice and goes to Surveyors, or gives the work up. |
| `damageLeft` | How does the process end if the owner neither fixes nor pays for the damage? | Not as given up, since the work was carried out. The neighbour can take the unremedied damage to the surveyors, who decide what must be fixed or paid. The process should not close as cleanly done while that is pending. If it closes with the duty still unmet, it ends as done with the damage recorded as outstanding, because the text's duty to 'fix or pay for any damage that is caused' survives the end of the works. | assume | NeighbourMatter: Repair.notPutRight leads to DamageClaim, Surveyors and DamageDecision; a duty left unmet ends damageOutstanding, and the run doneDamageOutstanding. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- A run addresses the roles neighbour, surveyor and neighbour’s surveyor, not the named persons.: The model addresses roles; the names given are shown in the forms. (source: "each appoint your own")

## Assumptions and ambiguities

- A refusal by the neighbour leads to surveyors, never to an end.: It carries the rule that neighbours affect how and when, but cannot stop lawful work. (source: "Your neighbours cannot stop you from making changes to your property that are within the law")
- Consent is followed by a written agreement on terms and costs; if the neighbour does not agree to it, surveyors are appointed.: The guide wants agreements in writing, and a surveyor where the owners cannot agree who pays. (source: "An appointed surveyor will set out who pays what if you cannot agree")
- The start an agreement, an award or the court sets keeps to the 2 months and the year after the notice.: The guide gives the limit without exceptions; a later start takes a new notice, a new run. (source: "between 2 months and a year before you plan to start building works")
- The surveyors’ own access is asked for with the workmen’s, before the works start.: The guide names the two together, to carry out the building works. (source: "surveyors and workmen access")
- Speaking to the neighbour first is an optional field of the notice, not a step.: The guide leaves it to the owner. (source: "You can speak to your neighbour to explain the work")
- The work affecting one neighbour starts when that neighbour’s matter is settled, without waiting for the others; the workmen report on it for each neighbour.: The owner answered that work affecting a neighbour waits for that neighbour’s matter, and that one consent binds no other. (source: "You must tell your neighbours")
- The run ends notAllowed or givenUp when the work affecting even one neighbour ended so; the record tells the parts apart.: The whole piece of work was then not done as planned. (source: "not allowed as planned")
- The surveyors’ decision on damage has no appeal of its own.: The guide speaks of appeals against the party wall award only. (source: "You can appeal against an award at a county court")
- The award goes to the court once both owners have appealed, let it stand or let their 14 days pass; the court hears both appeals together.: Each owner has the full 14 days, and one hearing settles one award. (source: "You can appeal against an award at a county court")
- The surveyors make the award once the month for a counter notice has passed, or the neighbour said there is none; appointing them goes on meanwhile.: The owner answered that a counter notice in time is taken into the dispute, and the award must deal with it. (source: "A counter notice must be served within a month of the first notice")

## Out of scope

- The licence, the address of the guide and its date.: They are about the text, not the process. (source: "Contains public sector information licensed under the")
- Planning permission and building regulations approval.: The guide says they are something else; the plan form says so. (source: "Party wall agreements are different from planning permission or building regulations approval")
- The rules in Scotland.: The guide only says they differ; such work ends otherRules. (source: "There are different rules in Scotland")
- The booklet’s letter templates and list of works.: A document the guide links to; the notice and counter notice forms point to it. (source: "Find letter templates and more information on giving notice in the party wall explanatory booklet")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 5422 lines of JSON; 3 process(es), 63 leaves (0 agent), 76 states with composites;
- library: 66 generated files, 33747 lines; 56 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PartyWall
sequenceDiagram
  participant PartyWall as PartyWall
  actor role_owner as owner
  participant NeighbourMatter as NeighbourMatter
  participant Shared as Run's shared data
  actor role_neighbour as neighbour
  actor role_workmen as workmen
  actor role_surveyor as surveyor
  actor role_neighbour_surveyor as neighbour-surveyor
  participant AppealRight as AppealRight
  actor role_court as court
  PartyWall->>role_owner: Plan: asks plan
  role_owner-->>PartyWall: answers plan
  loop each item of vars.neighbours
    PartyWall->>+NeighbourMatter: Matters spawns NeighbourMatter (neighbourName, ownerName, wholeWork, noticeMinMonths, noticeMaxMonths, accessNoticeDays)
      Note over NeighbourMatter: Notice
      NeighbourMatter->>role_owner: GiveNotice: asks giveNotice
      role_owner-->>NeighbourMatter: answers giveNotice
      NeighbourMatter->>Shared: CloseGivenUp writes matters/*.md
      NeighbourMatter->>Shared: CloseGivenUp writes results/*.txt
      Note over NeighbourMatter: Response
      NeighbourMatter->>role_neighbour: Answer: asks answer
      role_neighbour-->>NeighbourMatter: answers answer
      NeighbourMatter->>role_neighbour: Counter: asks counter
      role_neighbour-->>NeighbourMatter: answers counter
      NeighbourMatter->>role_owner: CounterReply: asks counterReply
      role_owner-->>NeighbourMatter: answers counterReply
      Note over NeighbourMatter: Agreement
      NeighbourMatter->>role_owner: WriteAgreement: asks writeAgreement
      role_owner-->>NeighbourMatter: answers writeAgreement
      NeighbourMatter->>role_neighbour: SignAgreement: asks signAgreement
      role_neighbour-->>NeighbourMatter: answers signAgreement
      Note over NeighbourMatter: Surveyors
      NeighbourMatter->>role_owner: OwnerSurveyor: asks ownerSurveyor
      role_owner-->>NeighbourMatter: answers ownerSurveyor
      NeighbourMatter->>role_neighbour: NeighbourSurveyor: asks neighbourSurveyor
      role_neighbour-->>NeighbourMatter: answers neighbourSurveyor
      NeighbourMatter->>role_owner: OnBehalf: asks onBehalf
      role_owner-->>NeighbourMatter: answers onBehalf
      Note over NeighbourMatter: again: NeighbourSurveyorLate —appointmentLapsed→ OnBehalf
      Note over NeighbourMatter: Begin
      NeighbourMatter->>role_owner: BeginWorks: asks beginWorks
      role_owner-->>NeighbourMatter: answers beginWorks
      NeighbourMatter->>role_neighbour: AllowAccess: asks allowAccess
      role_neighbour-->>NeighbourMatter: answers allowAccess
      NeighbourMatter->>role_owner: AccessDispute: asks accessDispute
      role_owner-->>NeighbourMatter: answers accessDispute
      Note over NeighbourMatter: again: AccessDispute —accessNoticeMissing→ BeginWorks
      NeighbourMatter->>role_workmen: Works: asks works
      role_workmen-->>NeighbourMatter: answers works
      Note over NeighbourMatter: Damage
      NeighbourMatter->>role_owner: Repair: asks repair
      role_owner-->>NeighbourMatter: answers repair
      NeighbourMatter->>role_neighbour: Check: asks check
      role_neighbour-->>NeighbourMatter: answers check
      NeighbourMatter->>role_neighbour: DamageClaim: asks damageClaim
      role_neighbour-->>NeighbourMatter: answers damageClaim
      Note over NeighbourMatter: again: Repair —putRight→ Check
      Note over NeighbourMatter: again: Check —damageReported→ Repair
      NeighbourMatter->>Shared: CloseOutstanding writes matters/*.md
      NeighbourMatter->>Shared: CloseOutstanding writes results/*.txt
      Note over NeighbourMatter: DamageDecision
      NeighbourMatter->>role_surveyor: DecideDamage: asks decideDamage
      role_surveyor-->>NeighbourMatter: answers decideDamage
      NeighbourMatter->>role_neighbour_surveyor: AgreeDamage: asks agreeDamage
      role_neighbour_surveyor-->>NeighbourMatter: answers agreeDamage
      Note over NeighbourMatter: again: AgreeDamage —damageAgreed→ WriteDamage
      Note over NeighbourMatter: again: AgreeDamage —damageChangesAsked→ DecideDamage
      Note over NeighbourMatter: Award
      NeighbourMatter->>role_neighbour: LateCounter: asks lateCounter
      role_neighbour-->>NeighbourMatter: answers lateCounter
      NeighbourMatter->>role_surveyor: DraftAward: asks draftAward
      role_surveyor-->>NeighbourMatter: answers draftAward
      NeighbourMatter->>role_neighbour_surveyor: AgreeAward: asks agreeAward
      role_neighbour_surveyor-->>NeighbourMatter: answers agreeAward
      Note over NeighbourMatter: again: LateCounter —lateCounterServed→ DraftAward
      Note over NeighbourMatter: again: LateCounter —noLateCounter→ DraftAward
      Note over NeighbourMatter: again: LateCounter —counterWindowClosed→ DraftAward
      Note over NeighbourMatter: again: AgreeAward —awardAgreed→ ServeAward
      Note over NeighbourMatter: again: AgreeAward —changesAsked→ DraftAward
      NeighbourMatter->>Shared: CloseDone writes matters/*.md
      NeighbourMatter->>Shared: CloseDone writes results/*.txt
      Note over NeighbourMatter: Replacement
      NeighbourMatter->>role_owner: OwnerReplaces: asks ownerReplaces
      role_owner-->>NeighbourMatter: answers ownerReplaces
      NeighbourMatter->>role_neighbour: NeighbourReplaces: asks neighbourReplaces
      role_neighbour-->>NeighbourMatter: answers neighbourReplaces
      Note over NeighbourMatter: again: NeighbourReplaces —notReplaced→ OwnerReplaces
      Note over NeighbourMatter: again: NeighbourReplaces —replacementLapsed→ OwnerReplaces
      loop each item of ["owner", "neighbour"]
        NeighbourMatter->>+AppealRight: AppealWindow spawns AppealRight (party, ownerName, neighbourName, award, awardNumber)
          AppealRight->>role_owner: OwnerAppeal: asks ownerAppeal
          role_owner-->>AppealRight: answers ownerAppeal
          AppealRight->>role_neighbour: NeighbourAppeal: asks neighbourAppeal
          role_neighbour-->>AppealRight: answers neighbourAppeal
          AppealRight->>Shared: FileNotice writes appeals/*-*-*.md
          Note over AppealRight: again: NeighbourAppeal —appealMade→ FileNotice
        AppealRight-->>-NeighbourMatter: noAppeal | appealed (AppealWindow joins)
      end
      Note over NeighbourMatter: Court
      NeighbourMatter->>role_court: Hear: asks hear
      role_court-->>NeighbourMatter: answers hear
      NeighbourMatter->>role_court: SetTerms: asks setTerms
      role_court-->>NeighbourMatter: answers setTerms
      NeighbourMatter->>Shared: CloseNotAllowed writes matters/*.md
      NeighbourMatter->>Shared: CloseNotAllowed writes results/*.txt
      Note over NeighbourMatter: again: Response —counterDropped→ Surveyors
      Note over NeighbourMatter: again: Response —counterAccepted→ Agreement
      Note over NeighbourMatter: again: Response —counterRefused→ Surveyors
      Note over NeighbourMatter: again: Response —silent→ Surveyors
      Note over NeighbourMatter: again: Response —noCounter→ Surveyors
      Note over NeighbourMatter: again: Response —counterSilent→ Surveyors
      Note over NeighbourMatter: again: Agreement —ownerGaveUp→ CloseGivenUp
      Note over NeighbourMatter: again: Agreement —notSigned→ Surveyors
      Note over NeighbourMatter: again: Surveyors —ownSurveyor→ Matter
      Note over NeighbourMatter: again: Surveyors —appointedOnBehalf→ Matter
      Note over NeighbourMatter: again: Surveyors —surveyorsStand→ Matter
      Note over NeighbourMatter: again: Begin —ownerGaveUp→ CloseGivenUp
      Note over NeighbourMatter: again: Begin —accessAllowed→ Works
      Note over NeighbourMatter: again: Begin —accessToSurveyors→ Surveyors
      Note over NeighbourMatter: again: Settled —workSettled→ Agreement
      Note over NeighbourMatter: again: Stopping —workOpen→ CloseGivenUp
      Note over NeighbourMatter: again: Works —worksDone→ Damage
      Note over NeighbourMatter: again: Works —worksDamaged→ Damage
      Note over NeighbourMatter: again: Works —workmenStopped→ CloseGivenUp
      Note over NeighbourMatter: again: Damage —damageClaimed→ Surveyors
      Note over NeighbourMatter: again: Damage —damageLeft→ CloseOutstanding
      Note over NeighbourMatter: again: DamageDecision —due→ Damage
      Note over NeighbourMatter: again: DamageDecision —nothingDue→ CloseDone
      Note over NeighbourMatter: again: Award —surveyorWithdrew→ Replacement
      Note over NeighbourMatter: again: Replacement —jointWithdrew→ Surveyors
      Note over NeighbourMatter: again: Replacement —neighbourReplaced→ Matter
      Note over NeighbourMatter: again: Replacement —ownerReplaced→ Matter
      Note over NeighbourMatter: again: Replacement —settling→ Settled
      Note over NeighbourMatter: again: Replacement —ownerStopped→ Stopping
      Note over NeighbourMatter: again: Standing —awardAllowed→ Begin
      Note over NeighbourMatter: again: Court —upheld→ Standing
      Note over NeighbourMatter: again: Court —setAside→ CloseNotAllowed
      Note over NeighbourMatter: again: Court —awardAmended→ Standing
    NeighbourMatter-->>-PartyWall: childFailed | done | damageOutstanding | notAllowed | givenUp (Matters joins)
  end
  Shared-->>PartyWall: Gather reads matters/*.md
  Shared-->>PartyWall: Gather reads results/*.txt
  Note over PartyWall: again: Matters —partNotDone→ Gather
```

