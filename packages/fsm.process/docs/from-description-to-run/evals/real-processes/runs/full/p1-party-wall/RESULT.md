# RESULT

Verified with stand-ins, no real agent tried: 6 process(es) compiled by the Formalize3 compiler from `model.json` (5718 lines) into 75 files (28804 lines). 59 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AppealWindow, BuildingWork, DamageClaim, Dispute, Neighbour, WorkPart
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Dispute/process.fsm.json: CourtOnDamage.changedCaused "The court changed the award and found that the work caused the damage." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Dispute/process.fsm.json: CourtOnDamage.changedNotCaused "The court changed the award and found that the work did not cause the damage." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Neighbour/process.fsm.json: Reply.consentWithCounter "The neighbour consented to the notice and served a counter notice." joins two facts ("and served"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/DamageClaim/process.fsm.json: Disputes.notAppointed "The owner did not appoint a surveyor.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
processes/Neighbour/process.fsm.json: Disputes.disputeDropped "The owner did not go on with the dispute.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
routes: ok (AppealWindow 12 pairs, 6 covering routes; BuildingWork 40 pairs, 16 covering routes; DamageClaim 25 pairs, 9 covering routes; Dispute 55 pairs, 27 covering routes; Neighbour 26 pairs, 10 covering routes; WorkPart 27 pairs, 11 covering routes; 12 ms)
RULE  NO CASE     Dispute/Appointing/NeighbourAppoints: counterLate: no case makes its rule hold (when forms.neighbourAppoints.status == "answered" && (forms.neighbourAppoints.value.answer == "counter" && params.subject == ); it reads forms.neighbourAppoints.value.answer, params.subject, forms.neighbourAppoints.value.counterDate, params.counterUntil, forms.neighbourAppoints.value.counterWorks together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Dispute/NeighbourAppoints: no answer its form schema allows takes counterLate)
cases: 1 finding(s) (68 table leaves, 21144 cases, 74 from cases.json; 2 events produced only with route data; 2140 ms)
  warning   NO CASE BuildingWork/Begin: started: no case makes its rule hold (when forms.begin.status == "answered" && (forms.begin.value.action == "start" && has(forms.begin.value.startOn) && forms.begi); it reads forms.begin.value.action, forms.begin.value.startOn, vars.earliest, vars.latest, forms.begin.value.access, vars.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (BuildingWork/Covered: the simulated data takes noNotice, not underNotice (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/WorksAward: pointsOpen: no case makes its rule hold (when forms.worksAward.status == "answered" && (forms.worksAward.value.verdict == "notAgreed" && vars.thirdSurveyor != "") && ); it reads forms.worksAward.value.verdict, vars.thirdSurveyor, forms.worksAward.value.works, forms.worksAward.value.earliest, forms.worksAward.value.awardDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Dispute/Appointed: the simulated data takes noneYet, not known (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/WorksAward: soleUndecided: no case makes its rule hold (when forms.worksAward.status == "answered" && (forms.worksAward.value.verdict == "notAgreed" && vars.thirdSurveyor == "") && ); it reads forms.worksAward.value.verdict, vars.thirdSurveyor, forms.worksAward.value.works, forms.worksAward.value.earliest, forms.worksAward.value.awardDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Dispute/Appointed: the simulated data takes noneYet, not known (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/DamageAward: damageOpen: no case makes its rule hold (when forms.damageAward.status == "answered" && (forms.damageAward.value.verdict == "notAgreed" && vars.thirdSurveyor != "") &); it reads forms.damageAward.value.verdict, vars.thirdSurveyor, forms.damageAward.value.reasons, forms.damageAward.value.awardDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Dispute/Appointed: the simulated data takes noneYet, not known (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/DamageAward: soleUndecided: no case makes its rule hold (when forms.damageAward.status == "answered" && (forms.damageAward.value.verdict == "notAgreed" && vars.thirdSurveyor == "") &); it reads forms.damageAward.value.verdict, vars.thirdSurveyor, forms.damageAward.value.reasons, forms.damageAward.value.awardDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Dispute/Appointed: the simulated data takes noneYet, not known (the route's earlier inputs decide it))
  unreached BuildingWork/Begin: rule 1 (started) never holds in 3136 cases
  unreached Dispute/Appointing/NeighbourAppoints: rule 4 (counterLate) never holds in 3206 cases
  unreached Dispute/Awarding/WorksAward: rule 3 (pointsOpen) never holds in 2981 cases
  unreached Dispute/Awarding/WorksAward: rule 4 (soleUndecided) never holds in 2981 cases
  unreached Dispute/Awarding/DamageAward: rule 3 (damageOpen) never holds in 1585 cases
  unreached Dispute/Awarding/DamageAward: rule 4 (soleUndecided) never holds in 1585 cases
  paths-needed: 87 crossings, 40 covered, 47 no path checks; keep 3 of 51 paths: damage-claim-caused-caused-twice, dispute-neighbour-appoints-counter-late-under-notice, work-part-admit-ordered-admitted-in
  NEEDED      AppealWindow: var grounds (OwnerAppeal, NeighbourAppeal → NoteGrounds): no path checks it where it is used
  NEEDED      BuildingWork: parameter counterMonths of Neighbour (Neighbours → Neighbour/Disputes): no path checks it where it is used
  NEEDED      BuildingWork: parameter owner of WorkPart (Parts → WorkPart/Enforce): no path checks it where it is used
  NEEDED      BuildingWork: parameter owner of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
  NEEDED      BuildingWork: parameter ownerSurveyor of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
  NEEDED      BuildingWork: parameter neighbourSurveyor of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
  NEEDED      BuildingWork: parameter thirdSurveyor of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
  NEEDED      DamageClaim: file cause.txt (ReadAward → Caused): no path checks it where it is used
  NEEDED      DamageClaim: file award.md (ReadAward → Caused): no path checks it where it is used
  NEEDED      DamageClaim: parameter neighbour of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
  NEEDED      DamageClaim: parameter owner of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals): no path checks it where it is used
  NEEDED      DamageClaim: parameter subject of Dispute (Disputes → Dispute/NeighbourAppoints, Dispute/Subject, Dispute/Appeals, Dispute/AppealSubject, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
  NEEDED      DamageClaim: parameter matters of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/WorksAward, Dispute/DamageAward, Dispute/ThirdDecides): no path checks it where it is used
  NEEDED      DamageClaim: parameter counterUntil of Dispute (Disputes → Dispute/NeighbourAppoints): no path checks it where it is used
  NEEDED      DamageClaim: parameter ownerSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
  NEEDED      DamageClaim: parameter neighbourSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
  NEEDED      DamageClaim: parameter thirdSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
  NEEDED      Dispute: var ownerSurveyor (Appointed, Appoint → NeighbourAppoints, AppointFor, SelectThird, WorksAward, DamageAward, NoteAward, NoteConsent): no path checks it where it is used
  NEEDED      Dispute: var neighbourSurveyor (Appointed, Appoint, NeighbourAppoints, AppointFor → SelectThird, WorksAward, DamageAward, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var thirdSurveyor (Appointed, Appoint, SelectThird → WorksAward, DamageAward, ThirdDecides, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var thirdDecision (Appointed, Appoint, ThirdDecides, CourtOnWorks, CourtOnDamage → WorksAward, DamageAward, ThirdDecides): no path checks it where it is used
  NEEDED      Dispute: var setAsideWhy (Appointed, CourtOnWorks, CourtOnDamage → WorksAward, DamageAward): no path checks it where it is used
  NEEDED      Dispute: var counterWorks (NeighbourAppoints → NoteCounter): no path checks it where it is used
  NEEDED      Dispute: var verdict (WorksAward, DamageAward, CourtOnWorks, CourtOnDamage → CourtOnWorks, CourtOnDamage, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var awardTerms (WorksAward, DamageAward, CourtOnWorks, CourtOnDamage → Appeals, CourtOnWorks, CourtOnDamage, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var earliest (WorksAward, DamageAward, CourtOnWorks → CourtOnWorks, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var inForceDate (WorksAward, DamageAward, CourtOnWorks, CourtOnDamage → Appeals, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var amount (WorksAward, DamageAward, CourtOnDamage → CourtOnDamage, NoteAward): no path checks it where it is used
  NEEDED      Dispute: var openPoints (WorksAward, DamageAward → ThirdDecides): no path checks it where it is used
  NEEDED      Dispute: parameter side of AppealWindow (Appeals → AppealWindow/Side, AppealWindow/NoteGrounds, AppealWindow/NoteNone): no path checks it where it is used
  NEEDED      Dispute: parameter name of AppealWindow (Appeals → AppealWindow/OwnerAppeal, AppealWindow/NeighbourAppeal): no path checks it where it is used
  NEEDED      Dispute: parameter award of AppealWindow (Appeals → AppealWindow/OwnerAppeal, AppealWindow/NeighbourAppeal): no path checks it where it is used
  NEEDED      Dispute: parameter awardDate of AppealWindow (Appeals → AppealWindow/OwnerAppeal, AppealWindow/NeighbourAppeal, AppealWindow/NoteGrounds): no path checks it where it is used
  NEEDED      Dispute: parameter key of AppealWindow (Appeals → AppealWindow/NoteGrounds, AppealWindow/NoteNone): no path checks it where it is used
  NEEDED      Neighbour: var consented (Reply, Outcome, ReplyLate → CounterReply, Disputes): no path checks it where it is used
  NEEDED      Neighbour: var counterAnswer (Reply, CounterReply, Outcome, ReplyLate, CounterReplyLate → Disputes, Outcome): no path checks it where it is used
  NEEDED      Neighbour: file dispute.txt (ReadDispute → Outcome): no path checks it where it is used
  NEEDED      Neighbour: file verdict.txt (ReadDispute → Outcome): no path checks it where it is used
  NEEDED      Neighbour: file counter.txt (ReadDispute → Outcome): no path checks it where it is used
  NEEDED      Neighbour: parameter neighbour of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
  NEEDED      Neighbour: parameter owner of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals): no path checks it where it is used
  NEEDED      Neighbour: parameter subject of Dispute (Disputes → Dispute/NeighbourAppoints, Dispute/Subject, Dispute/Appeals, Dispute/AppealSubject, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
  NEEDED      Neighbour: parameter counterUntil of Dispute (Disputes → Dispute/NeighbourAppoints): no path checks it where it is used
  NEEDED      Neighbour: parameter matters of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/WorksAward, Dispute/DamageAward, Dispute/ThirdDecides): no path checks it where it is used
  NEEDED      Neighbour: parameter ownerSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
  NEEDED      Neighbour: parameter neighbourSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
  NEEDED      Neighbour: parameter thirdSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
  branches: 26 decision branches, 18 taken by a path
  BRANCH      AppealWindow/Side:neighbourSide: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AppealWindow/Side:ownerSide: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Appointed:known: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Appointed:noneYet: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Subject:aboutDamage: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Subject:aboutWorks: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealSubject:appealOnDamage: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealSubject:appealOnWorks: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       appeal-window-neighbour-appeal-appeal-filed (done)
PASS       begin-given-up (givenUp)
PASS       begin-lapsed-once-under-notice (givenUp)
PASS       begin-minor-given-up (givenUp)
PASS       begin-minor-plan-changed (done)
PASS       begin-plan-changed-once-asked-again (done)
PASS       begin-plan-changed-once (done)
PASS       begin-started-asked-again (done)
PASS       begin-started (done)
PASS       collect-clear-allowed-neighbour-appoints-under-notice (givenUp)
PASS       damage-claim-caused-caused-twice (done)
PASS       damage-claim-confirm-contested-twice (done)
PASS       damage-claim-remedy-not-yet-twice (done)
PASS       dispute-appoint-for-appointed-for-twice (done)
PASS       dispute-appoint-for-owner-stopped-elsewhere-given-up (givenUp)
PASS       dispute-court-on-damage-changed-caused (done)
PASS       dispute-court-on-damage-changed-not-caused (done)
PASS       dispute-court-on-damage-not-heard (done)
PASS       dispute-court-on-damage-set-aside-twice (done)
PASS       dispute-court-on-damage-upheld (done)
PASS       dispute-court-on-works-changed-as-planned-under-notice (givenUp)
PASS       dispute-court-on-works-changed-plan-elsewhere-under-notice (givenUp)
PASS       dispute-court-on-works-not-heard-under-notice (givenUp)
PASS       dispute-court-on-works-set-aside-twice-under-notice (givenUp)
PASS       dispute-court-on-works-upheld-under-notice (givenUp)
PASS       dispute-damage-award-no-cause (done)
PASS       dispute-damage-award-surveyor-withdrew-twice (done)
PASS       dispute-neighbour-appoints-counter-late-under-notice (givenUp)
PASS       dispute-neighbour-appoints-same-accepted-twice (done)
PASS       dispute-select-third-third-selected-twice (done)
PASS       dispute-third-decides-points-decided-twice (done)
PASS       dispute-third-decides-third-withdrew-twice (done)
PASS       dispute-works-award-sole-undecided-twice-under-notice (givenUp)
PASS       dispute-works-award-surveyor-withdrew-twice-under-notice (givenUp)
PASS       dispute-works-award-works-limited-elsewhere-given-up (givenUp)
PASS       done (done)
PASS       given-up (givenUp)
PASS       neighbour-counter-reply-counter-not-agreed-twice-under-notice (givenUp)
PASS       neighbour-reply-counter-served-under-notice (givenUp)
PASS       not-allowed-as-planned-court-on-works (notAllowedAsPlanned)
PASS       notice-given-up (givenUp)
PASS       plan-minor-work-sets-2-sent-back (done)
PASS       verdict-owner-stopped (givenUp)
PASS       why-cut-changed-plan-again (givenUp)
PASS       work-part-access-notice-access-noticed (done)
PASS       work-part-access-notice-stopped-here-elsewhere-given-up (givenUp)
PASS       work-part-admit-ordered-admitted-in (done)
PASS       work-part-admit-ordered-turned-away-twice (done)
PASS       work-part-do-part-stopped-here-elsewhere-given-up (givenUp)
PASS       work-part-enforce-not-ordered-twice (done)
PASS       work-part-remind-stopped-here-elsewhere-given-up (givenUp)
(the paths a deadline ends, the timers shortened:)
PASS       appeal-window-neighbour-appeal-time-over-late (done)
PASS       appeal-window-owner-appeal-time-over-late (done)
PASS       damage-claim-claim-deadline-passed-late (done)
PASS       damage-claim-confirm-deadline-passed-late (done)
PASS       damage-claim-respond-deadline-passed-late (done)
PASS       dispute-neighbour-appoints-request-lapsed-late (done)
PASS       neighbour-counter-reply-deadline-passed-late-under-notice (givenUp)
PASS       neighbour-reply-deadline-passed-late-under-notice (givenUp)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `damage-claim-claim-deadline-passed-late`, `damage-claim-respond-deadline-passed-late`, `damage-claim-confirm-deadline-passed-late`, `dispute-neighbour-appoints-request-lapsed-late`, `appeal-window-owner-appeal-time-over-late`, `appeal-window-neighbour-appeal-time-over-late`, `neighbour-reply-deadline-passed-late-under-notice`, `neighbour-counter-reply-deadline-passed-late-under-notice`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   BuildingWork/Choose: no generated path sends newPlan (a path made for it stops: Verdict sends givenUp, not limited): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Dispute/WorksAward: no generated path sends pointsOpen (a path made for it stops: Claims: DamageClaim never sends WorksAward:pointsOpen (sed > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:pointsOpen)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
PHASE   BuildingWork/Start: dissolved into its parent: it shares 2 cell(s) inside while 5 cross it (a composite groups states that share cells)
PHASE   BuildingWork/Damage: dissolved into its parent: its steps share no cell of their own (3 cross it) (a composite groups states that share cells)
EVENT   BuildingWork/Verdict: ownerStopped → the end givenUp: sent as givenUp
EVENT   BuildingWork/Choose: notAllowed → the end notAllowedAsPlanned: sent as notAllowedAsPlanned
EVENT   BuildingWork/Close: closedUnfinished → the end givenUp: sent as givenUp
EVENT   AppealWindow/NoteNone: noneNoted → the end noAppeal: sent as noAppeal
EVENT   WorkPart/DoPart: partFinished → the end finished: sent as finished
EVENT   DamageClaim/NoteNoClaim: noClaimNoted → the end noDamage: sent as noDamage
EVENT   DamageClaim/Caused: notCaused → the end noDamage: sent as noDamage
EVENT   DamageClaim/ConfirmLate: notContested → the end madeGood: sent as madeGood
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 0 | 7 | 0 |
| 1 | results | 5 | 4 | 0 |
| 1 | words | 6 | 0 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 0 | 1 | 0 |

Sent to the writer:

- medium `Dispute/WorksAward`: After the court sets an award aside, its reasons are passed only as the transition's reason, which neither WorksAward nor DamageAward shows. The surveyors are asked for an award as if for the first time, without being told it was set aside or why, while any old 'The third surveyor decided: …' from the set-aside award is still shown to them. (it says: "If it is set aside with matters still to settle, the surveyors make a new award.") Suggested: Show state.reason, saying that the court set the award aside, in both award messages, and clear thirdDecision on setAside.
- medium `Dispute/CourtOnDamage`: changedDamage takes the verdict from the money alone: amount 0 means notCaused. When the work did cause damage and the revised award has the owner repair it rather than pay, the claim ends as noDamage at DamageClaim/Caused and nothing is repaired, although DamageAward can say 'caused' with amount 0. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: Ask the court separately whether the work caused the damage (caused or notCaused) and set the verdict from that answer, not from the amount.
- low `Dispute/CourtOnWorks`: appeals/<key>/<side>.md is never cleared. After a set-aside and a new award, or a dispute in a later notice round, if only one side appeals, the court (also in CourtOnDamage) is still shown the other side's grounds against the old award as that side's current grounds. (it says: "You need to file an appellant’s notice in a county court, explaining why you’re appealing.") Suggested: Show a side's grounds only when they name the current award date, or key the file by the appeal round.
- low `Neighbour/RecordConsent`: The written agreement in terms.md states the work, costs and additional works but not the earlier start date the neighbour agreed to in writing. That date only moves earliest.txt, so agreements.md has no record of why the work could start before the two months. (it says: "Any agreement you reach should be in writing.") Suggested: Add the agreed earlier start to terms.md when earlierStart is not empty.
- low `WorkPart/DoPart`: After accessOrdered, the court's order and reasons held in courtOrder are shown to nobody: DoPart does not read them. The owner carries out the part without seeing any condition the court set on the access. Suggested: Give DoPart courtOrder as an optional input and show it in its message.
- high `Dispute/DamageAward`: On a damage award, `awardTerms` holds only the surveyors' `reasons`; the verdict (caused or notCaused) and the amount are kept apart. The appeal windows and CourtOnDamage show only `awardTerms`, so both sides decide whether to appeal, and the court whether to revise what is owed, without being told the cause finding or the sum. A works award likewise reaches the sides without its verdict or first allowed day. (it says: "who will pay for which part and how much will be paid (including surveyor’s fees)") Suggested: Build `awardTerms` with the verdict and the amount owed (for works, the verdict and the first day), and have ReadAward not add the amount a second time.
- medium `Neighbour/Outcome`: `newCounter` overwrites `addedWorks` with the counter notice served during the dispute. A neighbour serves counter notice A with the reply, the owner refuses it, then the neighbour serves B within the month: A is dropped, is in no agreement or later dispute, and is never decided, even if the owner had consented to it. (it says: "If the owner refuses the counter notice or does not answer within 14 days, there is a dispute and the surveyors decide on the additional works in the award.") Suggested: Add the new counter works to the earlier ones, keeping what was answered on each, instead of replacing them.
- medium `Dispute/CourtOnWorks`: `appeals/<subject>-<neighbour>/<side>.md` is written only when a side appeals and is never cleared. After a set-aside and new award, or in a later dispute with the same neighbour, CourtOnWorks and CourtOnDamage show the old grounds of a side that did not appeal this time as its current grounds. (it says: "You need to file an appellant’s notice in a county court, explaining why you’re appealing.") Suggested: Key the grounds by the dispute round and award, or record 'none' for a side that does not appeal, so the court sees only this appeal's grounds.
- medium `Dispute/WorksAward`: When the court sets an award aside, its reasons are passed only as the transition's reason, and neither WorksAward nor DamageAward shows `state.reason`. The surveyors get the same request as before, without being told the award was set aside or why, and still see the earlier `thirdDecision`. (it says: "If it is set aside with matters still to settle, the surveyors make a new award.") Suggested: Show `state.reason`, marked as the court's reasons for setting the award aside, in both award messages.
- low `Dispute/WorksAward`: The third surveyor's decision is only quoted back to the two surveyors in their next request; `awardTerms` is built from what they type again. If they leave it out or word it differently, the award served on the sides and recorded does not contain the third surveyor's decision (the same holds for DamageAward). (it says: "The third surveyor decides any points the two cannot agree, and the decision goes into the award.") Suggested: Append `thirdDecision`, when not empty, to `awardTerms` in the award events.
- low `WorkPart/Entering`: When the court orders access, `courtOrder` and its reasons are read only by AccessNotice, which this route does not visit. The run goes straight to DoPart, whose message leaves the order out, so neither the owner nor the refusing neighbour is told what the court decided. (it says: "Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works.") Suggested: Show `courtOrder` in the DoPart message and tell the neighbour of the order before the part is carried out.
- medium `WorkPart/Enforce`: The new AdmitOrdered route lets a neighbour refuse an ordered access, go through Remind and AdmitAgain, and reach Enforce a second time. Enforce reads and shows only accessReason and the reminder, so the court decides without being told it already ordered access and was not obeyed. A 'noOrder' or declined answer then silently replaces that order in courtOrder. (it says: "Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works.") Suggested: Give Enforce courtOrder as an optional input and show it in its message, saying that access was still refused after it.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Dispute/NeighbourAppoints`: After silence or refusal, the only place to serve a counter notice is the one `counter` choice here, which excludes `sameSurveyor` and `ownSurveyor` and closes on an answer or after 10 days. A neighbour who appoints a surveyor on day 16, or lets the request lapse, and serves a counter notice on day 20 has no route, so the surveyors get "Additional works requested: none". (it says: "A counter notice must be served within a month of the first notice.") Suggested: Let the neighbour record a counter notice dated up to `counterUntil` at any point before the award, alongside the surveyor choice (for example, a question before or with WorksAward), and pass it into the award's matters.
- low `Neighbour/Reply`: Reply neither states nor tests the one-month limit, and Notice accepts a `noticeDate` any time in the past. If the owner records notice given six weeks earlier, a counter notice answered now is accepted and goes to the owner and the surveyors, although it has no effect. (it says: "A counter notice must be served within a month of the first notice.") Suggested: Tell the neighbour the last day for a counter notice, ask the day it was served, and reject `counter` or `consentAndCounter` dated after that day.
- low `Neighbour/Outcome`: A neighbour who answered `consentAndCounter` and was refused is still offered `consent` in the dispute. Choosing it ends the dispute, `counterOpen` asks the owner about the counter notice again, and another refusal starts a new dispute with surveyors to appoint afresh, so this can repeat without any award on the additional works. Suggested: When the neighbour has already consented to the notice, do not offer `consent` in NeighbourAppoints, so a refused counter notice goes on to an award.
- low `Neighbour/Outcome`: When the owner has consented to a counter notice but the neighbour has not consented to the notice, the next dispute still offers `counter`. `newCounter` then replaces `addedWorks` with the new text and clears `counterAnswer`, so the works the owner had already consented to drop out of the matters and the recorded terms. Suggested: Keep the earlier additional works and append the new ones, or do not offer `counter` once one has been served.
- low `Dispute/CourtOnWorks`: `appeals/<subject>-<neighbour>/<side>.md` is written only when a side appeals and is never cleared. After a set-aside and new award, or a later dispute on a new notice, CourtOnWorks or CourtOnDamage shows an earlier appeal's grounds as those of a side that did not appeal this time. Suggested: Put the award's date or round in the grounds path, or have the court prompts show only grounds against the current award.
- low `Neighbour/RecordConsent`: A consent reached through the dispute process (`lateConsent`, or `bothAgreed` after a dispute) writes `clock.txt` as the original notice date, unlike an award. The time spent in the dispute therefore counts towards the year, and a long dispute can leave Begin refusing to start and force a new notice. Suggested: When a dispute preceded the consent, record the day the dispute ended and write it to `clock.txt`.
- low `WorkPart/DoPart`: Whose property must be entered is fixed at Begin or BeginMinor. If access, including emergency access, becomes necessary during the work, DoPart offers only finished, changed or stopped, so no notice of access is given or recorded and a refusal cannot be followed up. (it says: "They must be given 14 days’ notice except in an emergency.") Suggested: Add a DoPart choice that names a neighbour whose property now has to be entered and goes through AccessNotice.
- medium `Neighbour/Outcome`: A counter notice served during the dispute overwrites addedWorks (newCounter), so the works of the first one are lost. Route: consentAndCounter A, owner refuses, dispute, counter B at NeighbourAppoints, owner consents to B: bothAgreed records only B, and nobody ever decides A. If the owner had consented to A without the neighbour's consent to the notice, the agreed A likewise drops out of the terms. (it says: "If the owner refuses the counter notice or does not answer within 14 days, there is a dispute and the surveyors decide on the additional works in the award.") Suggested: Keep the earlier additional works with their answer, add the new ones to them, and send any that are still not agreed to the surveyors.
- medium `Neighbour/RecordStop`: RecordStop writes only verdict.txt, so neighbours/<name>/terms.md from an earlier notice round survives and Collect copies it into agreements.md. The run ends given up with a result that shows an agreement or award for the old plan as settled. In the same way a changed plan that becomes minor work leaves the old agreements.md as the run's result. (it says: "A notice lapses if work has not begun within a year, and consent covers only the work described in it.") Suggested: Have RecordStop overwrite terms.md with a note that nothing was settled, and rewrite or clear agreements.md when a new plan supersedes the old notice.
- medium `DamageClaim/MakingGood`: Only 'no damage claimed' is ever written down. A claim that is accepted, awarded, found not caused, made good or left unconfirmed leaves due, remedy and confirmation inside the child, and no shared file or result names them. The run ends done with no record of what was owed or done, and after a second Claims round an earlier 'No damage has been claimed' note can stand beside a later claim that was made good. (it says: "fix or pay for any damage that is caused") Suggested: Write the claim, the award or acceptance, the remedy and the neighbour's confirmation to damage/<name>.md on every ending, and include it in the run's results.
- low `Neighbour/Disputes`: Surveyor names are written only by NoteAward. When a dispute ends with a counter notice at NeighbourAppoints and the owner then refuses it, the new Dispute starts with empty surveyors, and the owner is asked to appoint afresh as though no surveyor had been appointed and no written request made. (it says: "A counter notice served within a month of the notice still counts, and the surveyors deal with it in the award.") Suggested: Have NoteCounter record the owner's surveyor and pass it to the next dispute, so that only the neighbour's appointment is still asked for.
- medium `Neighbour/CounterReply`: The fix for the overwritten counter notice keeps works A and B but asks for one consent or refusal over both ("Your answer now covers all the works listed"). If the owner consented to A and then refuses B, or says nothing on B, counterAnswer becomes refuse or silent for both. A, already consented to, goes to the surveyors as refused, and the owner cannot accept one and refuse the other. (it says: "If the owner consents in writing, the additional works join the plan.") Suggested: Ask the owner only about the newly served works and keep the earlier answer on the earlier ones, treating the counter notice as not agreed while any of the works is refused or unanswered.

## Findings

- untested `cover:BuildingWork/Choose`: no generated path sends newPlan (a path made for it stops: Verdict sends givenUp, not limited): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Dispute/WorksAward`: no generated path sends pointsOpen (a path made for it stops: Claims: DamageClaim never sends WorksAward:pointsOpen (sed > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:pointsOpen)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `rule-no-case:Dispute/Appointing/NeighbourAppoints`: counterLate: no case makes its rule hold (when forms.neighbourAppoints.status == "answered" && (forms.neighbourAppoints.value.answer == "counter" && params.subject == ); it reads forms.neighbourAppoints.value.answer, params.subject, forms.neighbourAppoints.value.counterDate, params.counterUntil, forms.neighbourAppoints.value.counterWorks together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Dispute/NeighbourAppoints: no answer its form schema allows takes counterLate)
- unchecked `needed:AppealWindow`: var grounds (OwnerAppeal, NeighbourAppeal → NoteGrounds): no path checks it where it is used
- unchecked `needed:BuildingWork`: parameter counterMonths of Neighbour (Neighbours → Neighbour/Disputes): no path checks it where it is used
- unchecked `needed:BuildingWork`: parameter owner of WorkPart (Parts → WorkPart/Enforce): no path checks it where it is used
- unchecked `needed:BuildingWork`: parameter owner of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
- unchecked `needed:BuildingWork`: parameter ownerSurveyor of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
- unchecked `needed:BuildingWork`: parameter neighbourSurveyor of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
- unchecked `needed:BuildingWork`: parameter thirdSurveyor of DamageClaim (Claims → DamageClaim/Disputes): no path checks it where it is used
- unchecked `needed:DamageClaim`: file cause.txt (ReadAward → Caused): no path checks it where it is used
- unchecked `needed:DamageClaim`: file award.md (ReadAward → Caused): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter neighbour of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter owner of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter subject of Dispute (Disputes → Dispute/NeighbourAppoints, Dispute/Subject, Dispute/Appeals, Dispute/AppealSubject, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter matters of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/WorksAward, Dispute/DamageAward, Dispute/ThirdDecides): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter counterUntil of Dispute (Disputes → Dispute/NeighbourAppoints): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter ownerSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter neighbourSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
- unchecked `needed:DamageClaim`: parameter thirdSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
- unchecked `needed:Dispute`: var ownerSurveyor (Appointed, Appoint → NeighbourAppoints, AppointFor, SelectThird, WorksAward, DamageAward, NoteAward, NoteConsent): no path checks it where it is used
- unchecked `needed:Dispute`: var neighbourSurveyor (Appointed, Appoint, NeighbourAppoints, AppointFor → SelectThird, WorksAward, DamageAward, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var thirdSurveyor (Appointed, Appoint, SelectThird → WorksAward, DamageAward, ThirdDecides, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var thirdDecision (Appointed, Appoint, ThirdDecides, CourtOnWorks, CourtOnDamage → WorksAward, DamageAward, ThirdDecides): no path checks it where it is used
- unchecked `needed:Dispute`: var setAsideWhy (Appointed, CourtOnWorks, CourtOnDamage → WorksAward, DamageAward): no path checks it where it is used
- unchecked `needed:Dispute`: var counterWorks (NeighbourAppoints → NoteCounter): no path checks it where it is used
- unchecked `needed:Dispute`: var verdict (WorksAward, DamageAward, CourtOnWorks, CourtOnDamage → CourtOnWorks, CourtOnDamage, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var awardTerms (WorksAward, DamageAward, CourtOnWorks, CourtOnDamage → Appeals, CourtOnWorks, CourtOnDamage, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var earliest (WorksAward, DamageAward, CourtOnWorks → CourtOnWorks, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var inForceDate (WorksAward, DamageAward, CourtOnWorks, CourtOnDamage → Appeals, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var amount (WorksAward, DamageAward, CourtOnDamage → CourtOnDamage, NoteAward): no path checks it where it is used
- unchecked `needed:Dispute`: var openPoints (WorksAward, DamageAward → ThirdDecides): no path checks it where it is used
- unchecked `needed:Dispute`: parameter side of AppealWindow (Appeals → AppealWindow/Side, AppealWindow/NoteGrounds, AppealWindow/NoteNone): no path checks it where it is used
- unchecked `needed:Dispute`: parameter name of AppealWindow (Appeals → AppealWindow/OwnerAppeal, AppealWindow/NeighbourAppeal): no path checks it where it is used
- unchecked `needed:Dispute`: parameter award of AppealWindow (Appeals → AppealWindow/OwnerAppeal, AppealWindow/NeighbourAppeal): no path checks it where it is used
- unchecked `needed:Dispute`: parameter awardDate of AppealWindow (Appeals → AppealWindow/OwnerAppeal, AppealWindow/NeighbourAppeal, AppealWindow/NoteGrounds): no path checks it where it is used
- unchecked `needed:Dispute`: parameter key of AppealWindow (Appeals → AppealWindow/NoteGrounds, AppealWindow/NoteNone): no path checks it where it is used
- unchecked `needed:Neighbour`: var consented (Reply, Outcome, ReplyLate → CounterReply, Disputes): no path checks it where it is used
- unchecked `needed:Neighbour`: var counterAnswer (Reply, CounterReply, Outcome, ReplyLate, CounterReplyLate → Disputes, Outcome): no path checks it where it is used
- unchecked `needed:Neighbour`: file dispute.txt (ReadDispute → Outcome): no path checks it where it is used
- unchecked `needed:Neighbour`: file verdict.txt (ReadDispute → Outcome): no path checks it where it is used
- unchecked `needed:Neighbour`: file counter.txt (ReadDispute → Outcome): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter neighbour of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter owner of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/AppointFor, Dispute/SelectThird, Dispute/Appeals): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter subject of Dispute (Disputes → Dispute/NeighbourAppoints, Dispute/Subject, Dispute/Appeals, Dispute/AppealSubject, Dispute/CourtOnWorks, Dispute/CourtOnDamage, Dispute/NoteAward, Dispute/NoteConsent, Dispute/NoteCounter): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter counterUntil of Dispute (Disputes → Dispute/NeighbourAppoints): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter matters of Dispute (Disputes → Dispute/Appoint, Dispute/NeighbourAppoints, Dispute/WorksAward, Dispute/DamageAward, Dispute/ThirdDecides): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter ownerSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter neighbourSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
- unchecked `needed:Neighbour`: parameter thirdSurveyorBefore of Dispute (Disputes → Dispute/Appointed): no path checks it where it is used
- contested `items-alike:BuildingWork/Parts.spawn.itemKey`: two items of Parts that read alike ("Scratched door!" and "scratched door", two people of one name) would both write parts/${slug(params.part)}.txt, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, `vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1`, with a message that asks to tell them apart), or give each child its place as a parameter (`"id": "string(index + 1)"`) and name the file by it The writer's reason: Plan accepts each neighbour once, compared by slug, and none named like the owner's own side; the parts are taken from that list, so no two read alike.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `done` | `done` | the shortest route to the end `done` |
| `given-up` | `givenUp` | the shortest route to the end `givenUp` |
| `begin-minor-plan-changed` | `done` | `BeginMinor` sends `planChanged` back to `Plan` twice, the second round with the same answers |
| `begin-plan-changed-once` | `done` | `Begin` sends `planChanged` back to `Plan` once |
| `notice-given-up` | `givenUp` | `Notice` sends `givenUp`, declined |
| `verdict-owner-stopped` | `givenUp` | `Verdict` sends `givenUp` (`ownerStopped`) |
| `begin-minor-given-up` | `givenUp` | `BeginMinor` sends `givenUp`, declined |
| `begin-started` | `done` | `Begin` sends `started` |
| `begin-given-up` | `givenUp` | `Begin` sends `givenUp`, declined |
| `work-part-enforce-not-ordered-twice` | `done` | one WorkPart: `Enforce` sends `notOrdered` back to `AccessNotice` twice, on the route of `done` |
| `work-part-admit-ordered-turned-away-twice` | `done` | one WorkPart: `AdmitOrdered` sends `turnedAway` back to `Remind` twice, on the route of `done` |
| `work-part-access-notice-access-noticed` | `done` | one WorkPart: `AccessNotice` sends `accessNoticed`, on the route of `done` |
| `work-part-admit-ordered-admitted-in` | `done` | one WorkPart: `AdmitOrdered` sends `admittedIn`, on the route of `done` |
| `damage-claim-caused-caused-twice` | `done` | one DamageClaim: `Caused` sends `caused` back to `Remedy` twice, on the route of `done` |
| `damage-claim-remedy-not-yet-twice` | `done` | one DamageClaim: `Remedy` sends `notYet` back to `Remedy` twice, on the route of `done` |
| `damage-claim-confirm-contested-twice` | `done` | one DamageClaim: `Confirm` sends `contested` back to `Disputes` twice, on the route of `done` |
| `damage-claim-claim-deadline-passed-late` | `done` | one DamageClaim: `Claim`'s deadline passes, on the route of `done` |
| `damage-claim-respond-deadline-passed-late` | `done` | one DamageClaim: `Respond`'s deadline passes, on the route of `done` |
| `damage-claim-confirm-deadline-passed-late` | `done` | one DamageClaim: `Confirm`'s deadline passes, on the route of `done` |
| `dispute-neighbour-appoints-same-accepted-twice` | `done` | one Dispute: `NeighbourAppoints` sends `sameAccepted` back to `Subject` twice, on the route of `done` |
| `dispute-appoint-for-appointed-for-twice` | `done` | one Dispute: `AppointFor` sends `appointedFor` back to `SelectThird` twice, on the route of `done` |
| `dispute-select-third-third-selected-twice` | `done` | one Dispute: `SelectThird` sends `thirdSelected` back to `Subject` twice, on the route of `done` |
| `dispute-damage-award-surveyor-withdrew-twice` | `done` | one Dispute: `DamageAward` sends `surveyorWithdrew` back to `Appoint` twice, on the route of `done` |
| `dispute-third-decides-points-decided-twice` | `done` | one Dispute: `ThirdDecides` sends `pointsDecided` back to `Subject` twice, on the route of `done` |
| `dispute-third-decides-third-withdrew-twice` | `done` | one Dispute: `ThirdDecides` sends `thirdWithdrew` back to `SelectThird` twice, on the route of `done` |
| `dispute-court-on-damage-set-aside-twice` | `done` | one Dispute: `CourtOnDamage` sends `setAside` back to `Subject` twice, on the route of `done` |
| `dispute-neighbour-appoints-request-lapsed-late` | `done` | one Dispute: `NeighbourAppoints`'s deadline passes, on the route of `done` |
| `dispute-damage-award-no-cause` | `done` | one Dispute: `DamageAward` sends `noCause`, on the route of `done` |
| `dispute-court-on-damage-upheld` | `done` | one Dispute: `CourtOnDamage` sends `upheld`, on the route of `done` |
| `dispute-court-on-damage-changed-caused` | `done` | one Dispute: `CourtOnDamage` sends `changedCaused`, on the route of `done` |
| `dispute-court-on-damage-changed-not-caused` | `done` | one Dispute: `CourtOnDamage` sends `changedNotCaused`, on the route of `done` |
| `dispute-court-on-damage-not-heard` | `done` | one Dispute: `CourtOnDamage` sends `notHeard`, on the route of `done` |
| `appeal-window-owner-appeal-time-over-late` | `done` | one AppealWindow: `OwnerAppeal`'s deadline passes, on the route of `done` |
| `appeal-window-neighbour-appeal-appeal-filed` | `done` | one AppealWindow: `NeighbourAppeal` sends `appealFiled`, on the route of `done` |
| `appeal-window-neighbour-appeal-time-over-late` | `done` | one AppealWindow: `NeighbourAppeal`'s deadline passes, on the route of `done` |
| `begin-lapsed-once-under-notice` | `givenUp` | `Begin` sends `lapsed` back to `Notice` once; there `Covered` sends `underNotice` |
| `why-cut-changed-plan-again` | `givenUp` | `WhyCut` sends `changed` back to `Claims` once; there `Close` sends `planAgain` |
| `neighbour-counter-reply-counter-not-agreed-twice-under-notice` | `givenUp` | one Neighbour: `CounterReply` sends `counterNotAgreed` back to `Disputes` twice, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `neighbour-reply-counter-served-under-notice` | `givenUp` | one Neighbour: `Reply` sends `counterServed`, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `neighbour-reply-deadline-passed-late-under-notice` | `givenUp` | one Neighbour: `Reply`'s deadline passes, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `neighbour-counter-reply-deadline-passed-late-under-notice` | `givenUp` | one Neighbour: `CounterReply`'s deadline passes, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-works-award-sole-undecided-twice-under-notice` | `givenUp` | one Dispute: `WorksAward` sends `soleUndecided` back to `Appoint` twice, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-works-award-surveyor-withdrew-twice-under-notice` | `givenUp` | one Dispute: `WorksAward` sends `surveyorWithdrew` back to `Appoint` twice, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-court-on-works-set-aside-twice-under-notice` | `givenUp` | one Dispute: `CourtOnWorks` sends `setAside` back to `Subject` twice, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-neighbour-appoints-counter-late-under-notice` | `givenUp` | one Dispute: `NeighbourAppoints` sends `counterLate`, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-appoint-for-owner-stopped-elsewhere-given-up` | `givenUp` | one Dispute: `AppointFor` sends `ownerStopped`, on the route of `choose-as-allowed`; there `Verdict` sends `givenUp` |
| `dispute-works-award-works-limited-elsewhere-given-up` | `givenUp` | one Dispute: `WorksAward` sends `worksLimited`, on the route of `choose-as-allowed`; there `Verdict` sends `givenUp` |
| `dispute-court-on-works-upheld-under-notice` | `givenUp` | one Dispute: `CourtOnWorks` sends `upheld`, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-court-on-works-changed-as-planned-under-notice` | `givenUp` | one Dispute: `CourtOnWorks` sends `changedAsPlanned`, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `dispute-court-on-works-changed-plan-elsewhere-under-notice` | `givenUp` | one Dispute: `CourtOnWorks` sends `changedPlan`, on the route of `choose-as-allowed`; there `Covered` sends `underNotice` |
| `dispute-court-on-works-not-heard-under-notice` | `givenUp` | one Dispute: `CourtOnWorks` sends `notHeard`, on the route of `collect-clear-allowed`; there `Covered` sends `underNotice` |
| `work-part-access-notice-stopped-here-elsewhere-given-up` | `givenUp` | one WorkPart: `AccessNotice` sends `stoppedHere`, on the route of `why-cut-stopped`; there `Close` sends `givenUp` |
| `work-part-remind-stopped-here-elsewhere-given-up` | `givenUp` | one WorkPart: `Remind` sends `stoppedHere`, on the route of `why-cut-stopped`; there `Close` sends `givenUp` |
| `work-part-do-part-stopped-here-elsewhere-given-up` | `givenUp` | one WorkPart: `DoPart` sends `stoppedHere`, on the route of `why-cut-stopped`; there `Close` sends `givenUp` |
| `plan-minor-work-sets-2-sent-back` | `done` | `Plan` sets `neighbours` where not `has(answer.neighbours)`; `BeginMinor` sends it back (`planChanged`), and takes it once it is complete |
| `not-allowed-as-planned-court-on-works` | `notAllowedAsPlanned` | the shortest route to the end `notAllowedAsPlanned`; a child sends `changedPlan` at `CourtOnWorks` |
| `collect-clear-allowed-neighbour-appoints-under-notice` | `givenUp` | `CollectClear` sends `allowed` back to `Covered` once; a child sends `sameAccepted` at `NeighbourAppoints`; there `Covered` sends `underNotice` |
| `begin-plan-changed-once-asked-again` | `done` | `Begin` sends `planChanged` back to `Plan` once; asked again first (a needed answer left blank): `Plan`, `Notice`, `BeginMinor` (speculative) |
| `begin-started-asked-again` | `done` | `Begin` sends `started`; asked again first (a needed answer left blank): `Begin` (speculative) |

Notes:
- no writer of verdicts.txt before it is read
- no writer of latest before it is read
- no writer of cut.txt before it is read
- no writer of workResult before it is read
- path collect-clear-allowed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path choose-as-allowed dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path choose-new-plan dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path choose-new-plan-once dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path begin-lapsed dropped: not realizable by the generated data (Notice sends reask, not noticeGiven)
- path why-cut-stopped dropped: not realizable by the generated data (WhyCut sends changed, not stopped)
- path close-plan-again dropped: not realizable by the generated data (WhyCut sends changed, not stopped)
- path close-plan-again-once dropped: not realizable by the generated data (WhyCut sends changed, not stopped)
- path choose-not-allowed dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-notice-open-twice dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReply:noticeOpen)
- path neighbour-counter-reply-notice-open-twice-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReply:noticeOpen)
- path neighbour-counter-reply-counter-not-agreed-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-counter-not-agreed-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-outcome-new-counter-twice dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:newCounter)
- path neighbour-outcome-new-counter-twice-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:newCounter)
- path neighbour-outcome-counter-open-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-outcome-counter-open-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-late-counter-silent-twice dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReplyLate:counterSilent)
- path neighbour-counter-reply-late-counter-silent-twice-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReplyLate:counterSilent)
- path neighbour-reply-consent-with-counter dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-reply-consent-with-counter-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-reply-counter-served-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-reply-deadline-passed-late-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-both-agreed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-counter-reply-both-agreed-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReply:bothAgreed)
- path neighbour-counter-reply-notice-open dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-counter-reply-notice-open-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-counter-not-agreed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-counter-reply-counter-not-agreed-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-counter-not-agreed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-counter-reply-counter-not-agreed-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-counter-reply-deadline-passed-late-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-outcome-new-counter dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:newCounter)
- path neighbour-outcome-new-counter-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:newCounter)
- path neighbour-outcome-counter-open dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-outcome-counter-open-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path neighbour-outcome-late-consent dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path neighbour-outcome-late-consent-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:lateConsent)
- path neighbour-outcome-award-limits dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:awardLimits)
- path neighbour-outcome-award-limits-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:awardLimits)
- path neighbour-outcome-award-in-force dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:awardInForce)
- path neighbour-outcome-award-in-force-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Outcome:awardInForce)
- path neighbour-reply-late-no-reply dropped: not realizable by the generated data (Neighbours: Neighbour never sends ReplyLate:noReply)
- path neighbour-reply-late-no-reply-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends ReplyLate:noReply)
- path neighbour-counter-reply-late-counter-silent dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReplyLate:counterSilent)
- path neighbour-counter-reply-late-counter-silent-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CounterReplyLate:counterSilent)
- path dispute-neighbour-appoints-same-accepted-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-appoint-for-appointed-for-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-select-third-third-selected-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-select-third-surveyor-withdrew-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-select-third-surveyor-withdrew-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-works-award-sole-undecided-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-works-award-surveyor-withdrew-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-damage-award-sole-undecided-twice dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:soleUndecided (rOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:soleUndecided))
- path dispute-damage-award-sole-undecided-twice-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:soleUndecided (rOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:soleUndecided))
- path dispute-damage-award-surveyor-withdrew-twice dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:surveyorWithdrew (en > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:surveyorWithdrew))
- path dispute-third-decides-points-decided-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-third-decides-third-withdrew-twice dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-court-on-works-set-aside-twice-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-court-on-damage-set-aside-twice dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:setAside (nterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:setAside))
- path dispute-appointed-known dropped: not realizable by the generated data (Neighbours: Neighbour never sends Appointed:known (ome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends Appointed:known))
- path dispute-appointed-known-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Appointed:known (ome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends Appointed:known))
- path dispute-appoint-surveyor-named dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-appoint-surveyor-named-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-neighbour-appoints-own-appointed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-neighbour-appoints-own-appointed-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-neighbour-appoints-same-accepted dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-neighbour-appoints-same-accepted-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-neighbour-appoints-consent-late dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-neighbour-appoints-consent-late-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-neighbour-appoints-counter-late-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-neighbour-appoints-not-appointed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-neighbour-appoints-not-appointed-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-neighbour-appoints-request-lapsed-late dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-appoint-for-appointed-for dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-appoint-for-appointed-for-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-appoint-for-owner-stopped dropped: not realizable by the generated data (Neighbours: Neighbour never sends AppointFor:ownerStopped (terOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends AppointFor:ownerStopped))
- path dispute-select-third-third-selected dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-select-third-third-selected-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-select-third-surveyor-withdrew dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-select-third-surveyor-withdrew-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-subject-about-damage dropped: not realizable by the generated data (Neighbours: Neighbour never sends Subject:aboutDamage (counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends Subject:aboutDamage))
- path dispute-subject-about-damage-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends Subject:aboutDamage (counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends Subject:aboutDamage))
- path dispute-subject-about-works dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-subject-about-works-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-works-award-works-awarded dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-works-award-works-awarded-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-works-award-works-limited dropped: not realizable by the generated data (Neighbours: Neighbour never sends WorksAward:worksLimited)
- path dispute-works-award-points-open dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-works-award-points-open-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-works-award-sole-undecided dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-works-award-sole-undecided-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-works-award-surveyor-withdrew dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-works-award-surveyor-withdrew-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-damage-award-damage-awarded dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:damageAwarded (rOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:damageAwarded))
- path dispute-damage-award-damage-awarded-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:damageAwarded (rOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:damageAwarded))
- path dispute-damage-award-no-cause dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:noCause (counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:noCause))
- path dispute-damage-award-damage-open dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:damageOpen (nterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:damageOpen))
- path dispute-damage-award-damage-open-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:damageOpen (nterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:damageOpen))
- path dispute-damage-award-sole-undecided dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:soleUndecided (rOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:soleUndecided))
- path dispute-damage-award-sole-undecided-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:soleUndecided (rOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:soleUndecided))
- path dispute-damage-award-surveyor-withdrew dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:surveyorWithdrew (en > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:surveyorWithdrew))
- path dispute-damage-award-surveyor-withdrew-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends DamageAward:surveyorWithdrew (en > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends DamageAward:surveyorWithdrew))
- path dispute-third-decides-points-decided dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-third-decides-points-decided-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-third-decides-third-withdrew dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-third-decides-third-withdrew-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-appeal-subject-appeal-on-damage dropped: not realizable by the generated data (Neighbours: Neighbour never sends AppealSubject:appealOnDamage (en > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends AppealSubject:appealOnDamage))
- path dispute-appeal-subject-appeal-on-damage-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends AppealSubject:appealOnDamage (en > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends AppealSubject:appealOnDamage))
- path dispute-appeal-subject-appeal-on-works dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-appeal-subject-appeal-on-works-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-court-on-works-upheld-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnWorks:upheld (counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnWorks:upheld))
- path dispute-court-on-works-changed-as-planned-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnWorks:changedAsPlanned (n > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnWorks:changedAsPlanned))
- path dispute-court-on-works-changed-plan dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnWorks:changedPlan (erOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnWorks:changedPlan))
- path dispute-court-on-works-set-aside dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path dispute-court-on-works-set-aside-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path dispute-court-on-works-not-heard-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnWorks:notHeard (unterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnWorks:notHeard))
- path dispute-court-on-damage-upheld dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:upheld (ounterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:upheld))
- path dispute-court-on-damage-changed-caused dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:changedCaused (pen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:changedCaused))
- path dispute-court-on-damage-changed-not-caused dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:changedNotCaused ( > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:changedNotCaused))
- path dispute-court-on-damage-set-aside dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:setAside (nterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:setAside))
- path dispute-court-on-damage-set-aside-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:setAside (nterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:setAside))
- path dispute-court-on-damage-not-heard dropped: not realizable by the generated data (Neighbours: Neighbour never sends CourtOnDamage:notHeard (nterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends CourtOnDamage:notHeard))
- path appeal-window-side-neighbour-side dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-side-neighbour-side-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path appeal-window-side-owner-side dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-side-owner-side-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path appeal-window-owner-appeal-appeal-filed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-owner-appeal-appeal-filed-elsewhere dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path appeal-window-owner-appeal-not-appealed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-owner-appeal-not-appealed-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends OwnerAppeal:notAppealed (terOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends OwnerAppeal:notAppealed))
- path appeal-window-owner-appeal-time-over-late dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-neighbour-appeal-appeal-filed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-neighbour-appeal-not-appealed dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path appeal-window-neighbour-appeal-not-appealed-elsewhere dropped: not realizable by the generated data (Neighbours: Neighbour never sends NeighbourAppeal:notAppealed (pen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes:disputeOver > ReadDispute:disputeRead > Outcome:counterOpen > CounterReply:counterNotAgreed > Disputes Dispute never sends NeighbourAppeal:notAppealed))
- path appeal-window-neighbour-appeal-time-over-late dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path work-part-access-notice-stopped-here dropped: not realizable by the generated data (Parts: WorkPart never sends AccessNotice:stoppedHere)
- path work-part-remind-stopped-here dropped: not realizable by the generated data (Parts: WorkPart never sends Remind:stoppedHere)
- path work-part-do-part-plan-changed dropped: not realizable by the generated data (Parts: WorkPart never sends DoPart:planChanged)
- path work-part-do-part-plan-changed-elsewhere dropped: not realizable by the generated data (WhyCut sends changed, not stopped)
- path work-part-do-part-stopped-here dropped: not realizable by the generated data (Parts: WorkPart never sends DoPart:stoppedHere)
- path work-part-do-part-stopped-here dropped: not realizable by the generated data (Parts: WorkPart never sends DoPart:stoppedHere)
- path damage-claim-respond-late-no-answer-twice dropped: not realizable by the generated data (Claims: DamageClaim never sends RespondLate:noAnswer (sputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm ends madeGood))
- path damage-claim-caused-no-damage dropped: not realizable by the generated data (Claims: DamageClaim never sends Caused:noDamage (nd:disputed > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm ends madeGood))
- path dispute-neighbour-appoints-consent-late dropped: not realizable by the generated data (Claims: DamageClaim never sends NeighbourAppoints:consentLate (medy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends NeighbourAppoints:consentLate))
- path dispute-subject-about-works dropped: not realizable by the generated data (Claims: DamageClaim never sends Subject:aboutWorks (caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends Subject:aboutWorks))
- path dispute-works-award-works-awarded dropped: not realizable by the generated data (Claims: DamageClaim never sends WorksAward:worksAwarded (d > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:worksAwarded))
- path dispute-works-award-works-limited dropped: not realizable by the generated data (Claims: DamageClaim never sends WorksAward:worksLimited (d > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:worksLimited))
- path dispute-works-award-points-open dropped: not realizable by the generated data (Claims: DamageClaim never sends WorksAward:pointsOpen (sed > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:pointsOpen))
- path dispute-works-award-sole-undecided dropped: not realizable by the generated data (Claims: DamageClaim never sends WorksAward:soleUndecided ( > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:soleUndecided))
- path dispute-works-award-surveyor-withdrew dropped: not realizable by the generated data (Claims: DamageClaim never sends WorksAward:surveyorWithdrew (Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends WorksAward:surveyorWithdrew))
- path dispute-appeal-subject-appeal-on-works dropped: not realizable by the generated data (Claims: DamageClaim never sends AppealSubject:appealOnWorks (Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends AppealSubject:appealOnWorks))
- path dispute-court-on-works-changed-plan dropped: not realizable by the generated data (Claims: DamageClaim never sends CourtOnWorks:changedPlan ( > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends CourtOnWorks:changedPlan))
- path dispute-court-on-works-set-aside dropped: not realizable by the generated data (Claims: DamageClaim never sends CourtOnWorks:setAside (sed > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:remedied > Confirm:contested > Disputes:decided > ReadAward:awardRead > Caused:caused > Remedy:notYet > Remedy:remedied > Confirm:contested > Disputes Dispute never sends CourtOnWorks:setAside))
- path not-allowed-as-planned-none dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path choose-as-allowed-none dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path choose-new-plan-none dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path choose-new-plan-once-none dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path why-cut-stopped-none dropped: not realizable by the generated data (Claims: DamageClaim has no end outside the join)
- path why-cut-changed-none dropped: not realizable by the generated data (WhyCut sends stopped, not changed)
- path close-plan-again-none dropped: not realizable by the generated data (Claims: DamageClaim has no end outside the join)
- path close-plan-again-once-none dropped: not realizable by the generated data (Claims: DamageClaim has no end outside the join)
- path choose-not-allowed-none dropped: not realizable by the generated data (Verdict sends givenUp, not limited)
- path close-closed-unfinished-none dropped: not realizable by the generated data (Claims: DamageClaim has no end outside the join)
- path why-cut-stopped-changed dropped: not realizable by the generated data (Close sends planAgain, not done)
- path begin-lapsed-once-neighbour-appoints dropped: not realizable by the generated data (Covered sends underNotice, not noNotice)
- path close-plan-again-access-notice dropped: not realizable by the generated data (Close sends givenUp, not planAgain)
- path close-plan-again-once-access-notice dropped: not realizable by the generated data (Close sends givenUp, not planAgain)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The work touches two neighbours: one consents in writing, the other refuses. Does the whole work wait, and does the dispute process involve both neighbours? | Each neighbour gets their own notice and answers separately. Only one who refuses or does not answer goes through the dispute process. The whole piece of work starts only when every neighbour has consented in writing or is covered by an award. This is practice applied to the text. | fact | BuildingWork/Neighbours starts a Neighbour process for each; Start follows only when all are settled. |
| `i2` | The neighbour has said nothing by day 14, then serves a counter notice on day 20, still within the month. Has the dispute process already started, or does the counter notice still count? | With no reply in 14 days, the dispute process has started ('if they do not respond to your notice within the given time'). A counter notice served within a month of the notice still counts, and the surveyors deal with it in the award. The dispute ends by agreement only if the neighbour consents in writing to the notice and the owner consents in writing to the counter notice. A counter notice served after the month has no effect. This is text plus practice. | fact | Neighbour/Reply.noReply; Dispute/NeighbourAppoints.counterLate and consentLate; Neighbour/Outcome and CounterReply; Dispute/WorksAward. |
| `i3` | The neighbour serves a counter notice asking for additional works, and the owner refuses it or does not answer within 14 days. What happens next? | If the owner refuses the counter notice or does not answer within 14 days, there is a dispute and the surveyors decide on the additional works in the award. If the owner consents in writing, the additional works join the plan. That neighbour counts as agreed only if they have also consented in writing to the original notice. This is practice. | fact | Neighbour/CounterReply: bothAgreed, noticeOpen, counterNotAgreed, counterSilent. |
| `i4` | The dispute process has started and the neighbour neither joins in appointing a surveyor nor appoints their own. When may the owner appoint one on their behalf? | The text allows it if the neighbour 'refuse[s] or fail[s]' to appoint. The period is practice, not text: the owner asks in writing, and if the neighbour refuses or has not appointed within 10 days of the request, the owner appoints a surveyor for them. The owner cannot be that surveyor. | fact | Dispute/NeighbourAppoints (10 days) and AppointFor. |
| `i5` | The owner and the neighbour each appointed a surveyor, and the two surveyors cannot agree on the award. Who decides? | The two appointed surveyors select a third surveyor, normally at the outset. The third surveyor decides any points the two cannot agree, and the decision goes into the award. This is practice, not text. | fact | Dispute/SelectThird and ThirdDecides. |
| `i6` | The award has been served on both sides today. May the work start at once, or must it wait until the 14 days for an appeal have passed, and until any appeal is decided? | Wait. Start only once the 14 days have passed with no appeal from either side, or once any appeal has been decided, and no earlier than the notice period and the award allow. The text does not say an appeal suspends the work, but starting on an award that may still change risks work having to be undone. | assume | Dispute/Appeals and the two court steps come before the award is handed back; BuildingWork/Begin checks the earliest day. |
| `i7` | The owner or the neighbour appeals to the county court. What can the court's decision lead to? | The court can uphold the award, change it, or set it aside. If changed, the changed award governs. If it is set aside with matters still to settle, the surveyors make a new award. The court's decision is final for this process. This is practice. | fact | Dispute/CourtOnWorks and CourtOnDamage: upheld, changedAsPlanned, changedPlan, changedCaused, changedNotCaused, setAside. |
| `i8` | When does a run end as 'not allowed as planned', given that a neighbour's refusal alone cannot stop lawful work? | A neighbour's refusal never ends the run. It ends as 'not allowed as planned' only when an award or court decision does not permit the work as planned and the owner does not go on. The owner may instead do the work as allowed, or give a new notice with a changed plan, and either continues the run. Stopping for any other reason is 'given up'. | assume | BuildingWork/Verdict and Choose; the ends notAllowedAsPlanned and givenUp. |
| `i9` | The neighbour consents in writing two weeks after the notice. May the work start then, or only once 2 months have passed since the notice? | Consent after two weeks does not by itself bring the start forward. Start once 2 months have passed since the notice, unless the neighbour agrees in writing to an earlier date. The 2 months is from the text; the earlier date by agreement is practice. | fact | Neighbour/Reply (earlierStart) and RecordConsent; BuildingWork/Begin. |
| `i10` | A year has passed since the notice and the work has not started, or the owner changes the plan after the neighbour has consented. Do the notice and the consent still hold? | A notice lapses if work has not begun within a year, and consent covers only the work described in it. The owner gives a new notice and the neighbour answers afresh, or the owner gives the work up. A material change needs this; a minor change that would need no notice does not. Time spent in the dispute process or an appeal does not by itself make the notice lapse. This is practice. | fact | BuildingWork/Begin.lapsed and planChanged; WorkPart/DoPart.planChanged; the year counts from the last award or court decision. |
| `i11` | The building is finished, but the neighbour says the works cracked their wall and the owner disagrees about the cause or the cost. Is the run done, and who decides? | The run is not done while a damage claim is open, since the owner must 'fix or pay for any damage that is caused'. If the two disagree, the surveyors decide cause and amount in an award, and are appointed for this if there are none yet. The usual 14-day appeal applies. The run ends as done when the building work is finished and any damage found to be caused by it is fixed or paid for. This is text plus practice. | fact | BuildingWork/Damage; DamageClaim (surveyors already appointed are kept), with Dispute for damage. |
| `i12` | The neighbour was given 14 days' notice of access but turns the workmen away on the day. What happens to the work? | The work needing access waits while the rest goes on. The owner reminds the neighbour in writing of the duty to allow access and the notice given, involves the surveyors, and if access is still refused seeks enforcement through the court. That part resumes once access is given. Refused access does not end the run unless the owner gives the work up. The duty is from the text; the steps are practice. | fact | BuildingWork/Parts runs the parts side by side; WorkPart/Remind, AdmitAgain, Enforce and AdmitOrdered. |
| `q1` | The work is finished and a neighbour does not say whether it caused damage, or the owner leaves a damage claim unanswered. What does the silence lead to? | Take the first option, with one limit. If the neighbour reports no damage within a reasonable window (14 days is acceptable), the workflow records that no damage has been claimed and can close. This is not consent or a waiver: the duty to 'fix or pay for any damage that is caused' still stands if damage is raised later. If the owner leaves a damage claim unanswered for 14 days, treat it as a failure to agree and send it to the surveyors ('You must appoint a surveyor if you and your neighbour cannot agree'). The text sets no time limit for either, so the 14 days is a working assumption, not a rule of the guide. | assume | DamageClaim/Claim.noClaim and NoteNoClaim (recorded, no waiver); DamageClaim/Respond.noAnswer leads to Disputes; the assumptions on the 14 days and on damage raised later. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The files of the parts are named by the neighbours' names: Plan accepts each neighbour once, compared by slug, and none named like the owner's own side; the parts are taken from that list, so no two read alike.
- A form for one particular neighbour or surveyor is addressed to the role, and its message names the person: The model can address only roles; the two surveyors answer one form together.
- The planned dates and the day of the notice, the award and the start are what people enter: No step can read today's date; the rules compare the dates entered.
- The start of the year after a dispute is the day of the last award or court decision: The owner's answer says time in dispute does not make the notice lapse; the days in dispute are not counted one by one. (source: "You must give notice to your neighbour between 2 months and a year before you plan to start building works.")

## Assumptions and ambiguities

- Damage is claimed once the building has ended or stopped: The source sets no time for a claim; damage is settled before the run closes on every way out after the start. (source: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused")
- Minor work goes straight to its start, with the same duties of care: The guide asks no notice for it, and its duties when works begin hold for any work. (source: "You do not need to tell your neighbour about minor changes")
- A surveyor who does not act is replaced by a new appointment: The dispute still needs an award. (source: "You must appoint a surveyor if you and your neighbour cannot agree.")
- The owner gives the work up on one of their own forms, not while others are answering; once the work has begun, damage is settled first: The source names giving up as an end, not a stop at any moment; a cancel under way would leave damage open. (source: "given up")
- A neighbour has 14 days to claim damage, and the owner 14 days to answer a claim: The guide sets no time limit for either; the owner of the process accepts 14 days as a working assumption. (source: "fix or pay for any damage that is caused")
- Damage raised after the run has closed is settled outside this run: The record of no claim is no waiver: the duty to fix or pay still stands, but a closed run takes no new claim. (source: "fix or pay for any damage that is caused")
- A surveyor appointed together who cannot decide every point is replaced by a new appointment: There is no third surveyor to turn to, and the dispute still needs an award. (source: "You must appoint a surveyor if you and your neighbour cannot agree.")

## Out of scope

- Scotland: The run is for work in England and Wales, as the guide is. (source: "There are different rules in Scotland.")
- Planning permission and building regulations approval: The guide only says that they are something else. (source: "Party wall agreements are different from planning permission or building regulations approval.")
- The explanatory booklet's templates and examples: Further reading; the notice form points to it. (source: "Find letter templates and more information on giving notice in the party wall explanatory booklet.")
- What party walls and party structures are: Definitions; the plan form names the kinds of work. (source: "Walls on one owner’s land used by other owners (2 or more) to separate their buildings are also party walls.")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 5718 lines of JSON; 6 process(es), 68 leaves (0 agent), 82 states with composites;
- library: 75 generated files, 28804 lines; 59 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% BuildingWork
sequenceDiagram
  participant BuildingWork as BuildingWork
  actor role_owner as owner
  participant Neighbour as Neighbour
  actor role_neighbour as neighbour
  participant Dispute as Dispute
  actor role_surveyor as surveyor
  actor role_third_surveyor as third surveyor
  participant AppealWindow as AppealWindow
  participant Shared as Run's shared data
  actor role_county_court as county court
  participant WorkPart as WorkPart
  participant DamageClaim as DamageClaim
  BuildingWork->>role_owner: Plan: asks plan
  role_owner-->>BuildingWork: answers plan
  BuildingWork->>role_owner: Notice: asks notice
  role_owner-->>BuildingWork: answers notice
  Note over BuildingWork: Settle
  loop each item of vars.neighbours
    BuildingWork->>+Neighbour: Neighbours spawns Neighbour (neighbour, owner, work, noticeDate, plannedStart, costs, minNoticeMonths, counterMonths)
      Note over Neighbour: Agreeing
      Neighbour->>role_neighbour: Reply: asks reply
      role_neighbour-->>Neighbour: answers reply
      Neighbour->>role_owner: CounterReply: asks counterReply
      role_owner-->>Neighbour: answers counterReply
      loop each item of [params.neighbour]
        Neighbour->>+Dispute: Disputes spawns Dispute (neighbour, owner, subject, counterUntil, matters, ownerSurveyorBefore, neighbourSurveyorBefore, thirdSurveyorBefore)
          Note over Dispute: Awarding
          Dispute->>role_surveyor: DamageAward: asks damageAward
          role_surveyor-->>Dispute: answers damageAward
          Dispute->>role_surveyor: WorksAward: asks worksAward
          role_surveyor-->>Dispute: answers worksAward
          Dispute->>role_third_surveyor: ThirdDecides: asks thirdDecides
          role_third_surveyor-->>Dispute: answers thirdDecides
          Note over Dispute: again: WorksAward —pointsOpen→ ThirdDecides
          Note over Dispute: again: ThirdDecides —pointsDecided→ Subject
          Note over Dispute: Appointing
          Dispute->>role_owner: Appoint: asks appoint
          role_owner-->>Dispute: answers appoint
          Dispute->>role_neighbour: NeighbourAppoints: asks neighbourAppoints
          role_neighbour-->>Dispute: answers neighbourAppoints
          Dispute->>role_owner: AppointFor: asks appointFor
          role_owner-->>Dispute: answers appointFor
          Note over Dispute: again: NeighbourAppoints —requestLapsed→ AppointFor
          Note over Dispute: Appealing
          loop each item of ["owner", "neighbour"]
            Dispute->>+AppealWindow: Appeals spawns AppealWindow (side, name, award, awardDate, key)
              AppealWindow->>role_neighbour: NeighbourAppeal: asks neighbourAppeal
              role_neighbour-->>AppealWindow: answers neighbourAppeal
              AppealWindow->>role_owner: OwnerAppeal: asks ownerAppeal
              role_owner-->>AppealWindow: answers ownerAppeal
              AppealWindow->>Shared: NoteGrounds writes appeals/*/*.md
              AppealWindow->>Shared: NoteNone writes appeals/*/*.md
              Note over AppealWindow: again: NeighbourAppeal —timeOver→ NoteNone
              Note over AppealWindow: again: OwnerAppeal —appealFiled→ NoteGrounds
              Note over AppealWindow: again: OwnerAppeal —notAppealed→ NoteNone
              Note over AppealWindow: again: OwnerAppeal —timeOver→ NoteNone
            AppealWindow-->>-Dispute: appealed | noAppeal (Appeals joins)
          end
          Dispute->>role_county_court: CourtOnDamage: asks courtOnDamage
          role_county_court-->>Dispute: answers courtOnDamage
          Shared-->>Dispute: CourtOnDamage reads appeals/*-*/neighbour.md
          Shared-->>Dispute: CourtOnDamage reads appeals/*-*/owner.md
          Dispute->>role_county_court: CourtOnWorks: asks courtOnWorks
          role_county_court-->>Dispute: answers courtOnWorks
          Shared-->>Dispute: CourtOnWorks reads appeals/*-*/neighbour.md
          Shared-->>Dispute: CourtOnWorks reads appeals/*-*/owner.md
          Dispute->>role_surveyor: SelectThird: asks selectThird
          role_surveyor-->>Dispute: answers selectThird
          Dispute->>Shared: NoteConsent writes disputes/*-*/result.txt
          Dispute->>Shared: NoteCounter writes disputes/*-*/result.txt
          Dispute->>Shared: NoteCounter writes disputes/*-*/counter.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/result.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/verdict.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/earliest.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/date.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/amount.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/terms.md
          Dispute->>Shared: NoteAward writes disputes/*-*/surveyor1.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/surveyor2.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/surveyor3.txt
          Note over Dispute: again: Awarding —worksLimited→ Appealing
          Note over Dispute: again: Awarding —soleUndecided→ Appointing
          Note over Dispute: again: Awarding —surveyorWithdrew→ Appointing
          Note over Dispute: again: Awarding —damageAwarded→ Appealing
          Note over Dispute: again: Awarding —noCause→ Appealing
          Note over Dispute: again: Appointing —ownAppointed→ SelectThird
          Note over Dispute: again: Appointing —sameAccepted→ Awarding
          Note over Dispute: again: Appointing —appointedFor→ SelectThird
          Note over Dispute: again: Appealing —upheld→ NoteAward
          Note over Dispute: again: Appealing —changedAsPlanned→ NoteAward
          Note over Dispute: again: Appealing —changedPlan→ NoteAward
          Note over Dispute: again: Appealing —setAside→ Awarding
          Note over Dispute: again: Appealing —notHeard→ NoteAward
          Note over Dispute: again: Appealing —changedCaused→ NoteAward
          Note over Dispute: again: Appealing —changedNotCaused→ NoteAward
          Note over Dispute: again: SelectThird —thirdSelected→ Awarding
          Note over Dispute: again: SelectThird —surveyorWithdrew→ Appointing
        Dispute-->>-Neighbour: ownerStopped | childFailed | inForce | consented | counterServed (Disputes joins)
      end
      Shared-->>Neighbour: ReadDispute reads disputes/works-*/counter.txt
      Shared-->>Neighbour: ReadDispute reads disputes/works-*/result.txt
      Shared-->>Neighbour: ReadDispute reads disputes/works-*/verdict.txt
      Note over Neighbour: again: Reply —counterServed→ CounterReply
      Note over Neighbour: again: CounterReply —noticeOpen→ Disputes
      Note over Neighbour: again: CounterReply —counterNotAgreed→ Disputes
      Note over Neighbour: again: ReplyLate —noReply→ Disputes
      Note over Neighbour: again: CounterReplyLate —counterSilent→ Disputes
      Note over Neighbour: again: Outcome —newCounter→ CounterReply
      Note over Neighbour: again: Outcome —counterOpen→ CounterReply
      Neighbour->>Shared: RecordConsent writes neighbours/*/verdict.txt
      Neighbour->>Shared: RecordConsent writes neighbours/*/earliest.txt
      Neighbour->>Shared: RecordConsent writes neighbours/*/clock.txt
      Neighbour->>Shared: RecordConsent writes neighbours/*/terms.md
      Neighbour->>Shared: RecordStop writes neighbours/*/verdict.txt
      Shared-->>Neighbour: RecordLimits reads disputes/works-*/date.txt
      Shared-->>Neighbour: RecordLimits reads disputes/works-*/earliest.txt
      Shared-->>Neighbour: RecordLimits reads disputes/works-*/terms.md
      Shared-->>Neighbour: RecordLimits reads disputes/works-*/verdict.txt
      Neighbour->>Shared: RecordLimits writes neighbours/*/verdict.txt
      Neighbour->>Shared: RecordLimits writes neighbours/*/earliest.txt
      Neighbour->>Shared: RecordLimits writes neighbours/*/clock.txt
      Neighbour->>Shared: RecordLimits writes neighbours/*/terms.md
      Shared-->>Neighbour: RecordAward reads disputes/works-*/date.txt
      Shared-->>Neighbour: RecordAward reads disputes/works-*/earliest.txt
      Shared-->>Neighbour: RecordAward reads disputes/works-*/terms.md
      Shared-->>Neighbour: RecordAward reads disputes/works-*/verdict.txt
      Neighbour->>Shared: RecordAward writes neighbours/*/verdict.txt
      Neighbour->>Shared: RecordAward writes neighbours/*/earliest.txt
      Neighbour->>Shared: RecordAward writes neighbours/*/clock.txt
      Neighbour->>Shared: RecordAward writes neighbours/*/terms.md
      Note over Neighbour: again: Agreeing —bothAgreed→ RecordConsent
      Note over Neighbour: again: Agreeing —lateConsent→ RecordConsent
    Neighbour-->>-BuildingWork: childFailed | agreed | awarded | limited | ownerStopped (Neighbours joins)
  end
  Shared-->>BuildingWork: CollectClear reads neighbours/*/clock.txt
  Shared-->>BuildingWork: CollectClear reads neighbours/*/earliest.txt
  Shared-->>BuildingWork: CollectClear reads neighbours/*/terms.md
  Shared-->>BuildingWork: CollectClear reads neighbours/*/verdict.txt
  Shared-->>BuildingWork: Collect reads neighbours/*/clock.txt
  Shared-->>BuildingWork: Collect reads neighbours/*/earliest.txt
  Shared-->>BuildingWork: Collect reads neighbours/*/terms.md
  Shared-->>BuildingWork: Collect reads neighbours/*/verdict.txt
  BuildingWork->>role_owner: BeginMinor: asks beginMinor
  role_owner-->>BuildingWork: answers beginMinor
  BuildingWork->>role_owner: Begin: asks begin
  role_owner-->>BuildingWork: answers begin
  BuildingWork->>role_owner: Choose: asks choose
  role_owner-->>BuildingWork: answers choose
  Note over BuildingWork: Works
  loop each item of vars.parts
    BuildingWork->>+WorkPart: Parts spawns WorkPart (part, neighbour, owner, work, terms)
      Note over WorkPart: Entering
      WorkPart->>role_owner: AccessNotice: asks accessNotice
      role_owner-->>WorkPart: answers accessNotice
      WorkPart->>role_neighbour: Admit: asks admit
      role_neighbour-->>WorkPart: answers admit
      WorkPart->>role_owner: Remind: asks remind
      role_owner-->>WorkPart: answers remind
      WorkPart->>role_neighbour: AdmitAgain: asks admitAgain
      role_neighbour-->>WorkPart: answers admitAgain
      WorkPart->>role_county_court: Enforce: asks enforce
      role_county_court-->>WorkPart: answers enforce
      WorkPart->>role_neighbour: AdmitOrdered: asks admitOrdered
      role_neighbour-->>WorkPart: answers admitOrdered
      Note over WorkPart: again: NoticeRuns —noticeRun→ Admit
      Note over WorkPart: again: Enforce —notOrdered→ AccessNotice
      Note over WorkPart: again: AdmitOrdered —turnedAway→ Remind
      WorkPart->>role_owner: DoPart: asks doPart
      role_owner-->>WorkPart: answers doPart
      WorkPart->>Shared: NotePart writes parts/*.txt
      Note over WorkPart: again: Entering —admittedIn→ DoPart
      Note over WorkPart: again: DoPart —planChanged→ NotePart
      Note over WorkPart: again: DoPart —stoppedHere→ NotePart
    WorkPart-->>-BuildingWork: finished | cutShort (Parts joins)
  end
  Shared-->>BuildingWork: CollectCut reads parts/*.txt
  Shared-->>BuildingWork: Claims reads disputes/works-*/surveyor1.txt
  Shared-->>BuildingWork: Claims reads disputes/works-*/surveyor2.txt
  Shared-->>BuildingWork: Claims reads disputes/works-*/surveyor3.txt
  loop each item of vars.neighbours
    BuildingWork->>+DamageClaim: Claims spawns DamageClaim (neighbour, owner, work, ownerSurveyor, neighbourSurveyor, thirdSurveyor)
      DamageClaim->>role_neighbour: Claim: asks claim
      role_neighbour-->>DamageClaim: answers claim
      Note over DamageClaim: MakingGood
      DamageClaim->>role_owner: Respond: asks respond
      role_owner-->>DamageClaim: answers respond
      DamageClaim->>role_owner: Remedy: asks remedy
      role_owner-->>DamageClaim: answers remedy
      Shared-->>DamageClaim: Disputes reads disputes/damage-*/surveyor1.txt
      Shared-->>DamageClaim: Disputes reads disputes/damage-*/surveyor2.txt
      Shared-->>DamageClaim: Disputes reads disputes/damage-*/surveyor3.txt
      loop each item of [params.neighbour]
        DamageClaim->>+Dispute: Disputes spawns Dispute (neighbour, owner, subject, matters, counterUntil, ownerSurveyorBefore, neighbourSurveyorBefore, thirdSurveyorBefore)
          Note over Dispute: Awarding
          Dispute->>role_surveyor: DamageAward: asks damageAward
          role_surveyor-->>Dispute: answers damageAward
          Dispute->>role_surveyor: WorksAward: asks worksAward
          role_surveyor-->>Dispute: answers worksAward
          Dispute->>role_third_surveyor: ThirdDecides: asks thirdDecides
          role_third_surveyor-->>Dispute: answers thirdDecides
          Note over Dispute: again: WorksAward —pointsOpen→ ThirdDecides
          Note over Dispute: again: ThirdDecides —pointsDecided→ Subject
          Note over Dispute: Appointing
          Dispute->>role_owner: Appoint: asks appoint
          role_owner-->>Dispute: answers appoint
          Dispute->>role_neighbour: NeighbourAppoints: asks neighbourAppoints
          role_neighbour-->>Dispute: answers neighbourAppoints
          Dispute->>role_owner: AppointFor: asks appointFor
          role_owner-->>Dispute: answers appointFor
          Note over Dispute: again: NeighbourAppoints —requestLapsed→ AppointFor
          Note over Dispute: Appealing
          loop each item of ["owner", "neighbour"]
            Dispute->>+AppealWindow: Appeals spawns AppealWindow (side, name, award, awardDate, key)
              AppealWindow->>role_neighbour: NeighbourAppeal: asks neighbourAppeal
              role_neighbour-->>AppealWindow: answers neighbourAppeal
              AppealWindow->>role_owner: OwnerAppeal: asks ownerAppeal
              role_owner-->>AppealWindow: answers ownerAppeal
              AppealWindow->>Shared: NoteGrounds writes appeals/*/*.md
              AppealWindow->>Shared: NoteNone writes appeals/*/*.md
              Note over AppealWindow: again: NeighbourAppeal —timeOver→ NoteNone
              Note over AppealWindow: again: OwnerAppeal —appealFiled→ NoteGrounds
              Note over AppealWindow: again: OwnerAppeal —notAppealed→ NoteNone
              Note over AppealWindow: again: OwnerAppeal —timeOver→ NoteNone
            AppealWindow-->>-Dispute: appealed | noAppeal (Appeals joins)
          end
          Dispute->>role_county_court: CourtOnDamage: asks courtOnDamage
          role_county_court-->>Dispute: answers courtOnDamage
          Shared-->>Dispute: CourtOnDamage reads appeals/*-*/neighbour.md
          Shared-->>Dispute: CourtOnDamage reads appeals/*-*/owner.md
          Dispute->>role_county_court: CourtOnWorks: asks courtOnWorks
          role_county_court-->>Dispute: answers courtOnWorks
          Shared-->>Dispute: CourtOnWorks reads appeals/*-*/neighbour.md
          Shared-->>Dispute: CourtOnWorks reads appeals/*-*/owner.md
          Dispute->>role_surveyor: SelectThird: asks selectThird
          role_surveyor-->>Dispute: answers selectThird
          Dispute->>Shared: NoteConsent writes disputes/*-*/result.txt
          Dispute->>Shared: NoteCounter writes disputes/*-*/result.txt
          Dispute->>Shared: NoteCounter writes disputes/*-*/counter.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/result.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/verdict.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/earliest.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/date.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/amount.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/terms.md
          Dispute->>Shared: NoteAward writes disputes/*-*/surveyor1.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/surveyor2.txt
          Dispute->>Shared: NoteAward writes disputes/*-*/surveyor3.txt
          Note over Dispute: again: Awarding —worksLimited→ Appealing
          Note over Dispute: again: Awarding —soleUndecided→ Appointing
          Note over Dispute: again: Awarding —surveyorWithdrew→ Appointing
          Note over Dispute: again: Awarding —damageAwarded→ Appealing
          Note over Dispute: again: Awarding —noCause→ Appealing
          Note over Dispute: again: Appointing —ownAppointed→ SelectThird
          Note over Dispute: again: Appointing —sameAccepted→ Awarding
          Note over Dispute: again: Appointing —appointedFor→ SelectThird
          Note over Dispute: again: Appealing —upheld→ NoteAward
          Note over Dispute: again: Appealing —changedAsPlanned→ NoteAward
          Note over Dispute: again: Appealing —changedPlan→ NoteAward
          Note over Dispute: again: Appealing —setAside→ Awarding
          Note over Dispute: again: Appealing —notHeard→ NoteAward
          Note over Dispute: again: Appealing —changedCaused→ NoteAward
          Note over Dispute: again: Appealing —changedNotCaused→ NoteAward
          Note over Dispute: again: SelectThird —thirdSelected→ Awarding
          Note over Dispute: again: SelectThird —surveyorWithdrew→ Appointing
        Dispute-->>-DamageClaim: ownerStopped | childFailed | inForce | consented | counterServed (Disputes joins)
      end
      DamageClaim->>role_neighbour: Confirm: asks confirm
      role_neighbour-->>DamageClaim: answers confirm
      Shared-->>DamageClaim: ReadAward reads disputes/damage-*/terms.md
      Shared-->>DamageClaim: ReadAward reads disputes/damage-*/verdict.txt
      Note over DamageClaim: again: Disputes —notAppointed→ Respond
      Note over DamageClaim: again: RespondLate —noAnswer→ Disputes
      Note over DamageClaim: again: Confirm —contested→ Disputes
      Note over DamageClaim: again: Caused —caused→ Remedy
      DamageClaim->>Shared: NoteNoClaim writes damage/*.md
      Note over DamageClaim: again: ClaimLate —noClaim→ NoteNoClaim
    DamageClaim-->>-BuildingWork: noDamage | childFailed | madeGood (Claims joins)
  end
  Note over BuildingWork: again: Settle —allowed→ Covered
  Note over BuildingWork: again: BeginMinor —planChanged→ Plan
  Note over BuildingWork: again: Begin —started→ Works
  Note over BuildingWork: again: Begin —lapsed→ Notice
  Note over BuildingWork: again: Begin —planChanged→ Plan
  Note over BuildingWork: again: Choose —asAllowed→ Covered
  Note over BuildingWork: again: Choose —newPlan→ Plan
  Note over BuildingWork: again: Works —stopped→ Claims
  Note over BuildingWork: again: Works —changed→ Claims
  Note over BuildingWork: again: Close —planAgain→ Plan
```

