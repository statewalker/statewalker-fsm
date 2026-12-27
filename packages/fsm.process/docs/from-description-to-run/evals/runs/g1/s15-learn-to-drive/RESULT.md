# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (4953 lines) into 123 files (37227 lines). 104 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: LearnToDrive, PrepareTrack
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
MAPPING.md lacks: LearnToDrive/reask
processes/LearnToDrive/process.fsm.json: ApplyAge.applyAgeReached "The learner reached the age to apply for a provisional licence.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/LearnToDrive/process.fsm.json: Prepare.trackStopped "The learner stopped on a track.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
processes/PrepareTrack/process.fsm.json: StartAge.ageReached "The learner reached the age for this track.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
routes: ok (LearnToDrive 165 pairs, 73 covering routes; PrepareTrack 47 pairs, 19 covering routes; 22 ms)
cases: ok (66 table leaves, 10643 cases, 97 from cases.json; 462 ms)
  redundant LearnToDrive/UpdateLicence: forms.updateLicence.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/ChaseLicence: forms.chaseLicence.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/DrivingTest/CourtAppeal: forms.courtAppeal.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/DriveAlone: forms.driveAlone.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/ApplyFullLicence: forms.applyFullLicence.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/FullLicenceArrival: forms.fullLicenceArrival.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/ContactDvla: forms.contactDvla.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/FullLicenceAwaited: forms.fullLicenceAwaited.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/ContactPassPlus: forms.contactPassPlus.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  redundant LearnToDrive/InsuranceDiscount: forms.insuranceDiscount.value.choice != "" on a required enum field: the schema refuses an empty answer, drop the test
  paths-needed: 45 crossings, 31 covered, 14 no path checks; keep 4 of 82 paths: apply-age-cancelled-asked-again, court-appeal-appeal-settled, prepare-track-theory-retest-date-theory-date-fits-twice, real-driving
  NEEDED      PrepareTrack: var supervisor (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var supervisorQualified (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var supervisorAge (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var supervisorLicenceYears (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var carLegal (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var insured (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var plates (SetUpPractice → PracticeRules): no path checks it where it is used
  NEEDED      PrepareTrack: var theoryTestAt (BookTheory, RebookTheory → TheoryDay): no path checks it where it is used
  NEEDED      PrepareTrack: var theorySupport (BookTheory → TheoryChecklist): no path checks it where it is used
  NEEDED      PrepareTrack: var theoryDaysAway (RebookTheory → TheoryRetestDate): no path checks it where it is used
  NEEDED      PrepareTrack: var multipleChoiceScore (TheoryResult → TheoryMark): no path checks it where it is used
  NEEDED      PrepareTrack: var hazardScore (TheoryResult → TheoryMark): no path checks it where it is used
  NEEDED      PrepareTrack: file revision-plan.md (RevisionPlan → BookTheory): no path checks it where it is used
  NEEDED      PrepareTrack: file theory-checklist.md (TheoryChecklist → TheoryReady, TheoryResult): no path checks it where it is used
  branches: 24 decision branches, 22 taken by a path
  BRANCH      LearnToDrive/LapsedTests:onlyDrivingAgain: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LearnToDrive/LapsedTests:bothTestsAgain: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       after-fail-cancelled (cancelled)
PASS       apply-age-cancelled-asked-again (cancelled)
PASS       apply-age-cancelled (cancelled)
PASS       apply-full-licence-driving (driving)
PASS       apply-full-licence-full-licence-asked (driving)
PASS       apply-licence-applied-by-post (driving)
PASS       apply-licence-cancelled (cancelled)
PASS       apply-pass-plus-driving-2 (driving)
PASS       apply-pass-plus-driving (driving)
PASS       book-driving-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       check-car-car-not-usable (driving)
PASS       check-car-car-usable (driving)
PASS       check-car-failed (driving)
PASS       check-car-revised (driving)
PASS       check-car-yourself-cancelled-asked-again (cancelled)
PASS       check-car-yourself-cancelled (cancelled)
PASS       check-car-yourself-car-found-fit (driving)
PASS       check-car-yourself-instructors-car-instead (driving)
PASS       choose-car-cancelled (cancelled)
PASS       complaint-cancelled (cancelled)
PASS       complaint-complaint-agreed (driving)
PASS       court-appeal-appeal-settled (driving)
PASS       court-appeal-cancelled (cancelled)
PASS       driving-date-certificate-ended-once (driving)
PASS       driving-date-not-resident-once (driving)
PASS       driving-ready-cancelled (cancelled)
PASS       driving-ready-driving-rearranged (driving)
PASS       driving-result-cancelled (cancelled)
PASS       driving-result-test-not-completed (driving)
PASS       driving-retest-date-driving-too-soon-once (driving)
PASS       driving (driving)
PASS       eye-test-cancelled (cancelled)
PASS       eye-test-corrected (driving)
PASS       eye-test-not-eligible (notEligible)
PASS       full-licence-applies-later (driving)
PASS       insurance-discount-driving (driving)
PASS       licence-arrival-cancelled (cancelled)
PASS       licence-arrival-licence-arrived (driving)
PASS       licence-arrival-not-eligible (notEligible)
PASS       licence-cancelled (cancelled)
PASS       licence-first-week-cancelled (cancelled)
PASS       licence-first-week-licence-arrived (driving)
PASS       licence-first-week-not-eligible (notEligible)
PASS       new-test-date-cancelled (cancelled)
PASS       new-test-date-new-date-set (driving)
PASS       not-eligible (notEligible)
PASS       pass-plus-arrival-certificate-came (driving)
PASS       pass-plus-arrival-driving (driving)
PASS       pass-plus-course-driving-2 (driving)
PASS       pass-plus-course-driving (driving)
PASS       pass-plus-driving (driving)
PASS       prepare-cancelled (cancelled)
PASS       prepare-track-book-theory-stopped-elsewhere (driving)
PASS       prepare-track-keep-certificate-stopped-elsewhere (driving)
PASS       prepare-track-plan-problem-plan-retried-twice (driving)
PASS       prepare-track-plan-problem-plan-skipped (driving)
PASS       prepare-track-plan-problem-stopped-elsewhere (driving)
PASS       prepare-track-practice-rules-car-not-allowed-twice (driving)
PASS       prepare-track-practice-rules-supervisor-not-allowed-twice (driving)
PASS       prepare-track-practise-setup-changes-twice (driving)
PASS       prepare-track-practise-stopped-elsewhere (driving)
PASS       prepare-track-rebook-theory-stopped-elsewhere (driving)
PASS       prepare-track-revision-plan-revise (driving)
PASS       prepare-track-theory-ready-stopped-elsewhere (driving)
PASS       prepare-track-theory-ready-theory-rearranged-twice (driving)
PASS       prepare-track-theory-result-stopped-elsewhere (driving)
PASS       prepare-track-theory-result-theory-cancelled-twice (driving)
PASS       prepare-track-theory-retest-date-theory-date-fits-twice (driving)
PASS       prepare-track-theory-retest-date-theory-too-soon-twice (driving)
PASS       reapply-licence-cancelled (cancelled)
PASS       reapply-licence-licence-regained (driving)
PASS       reapply-licence-not-eligible (notEligible)
PASS       rebook-driving-cancelled (cancelled)
PASS       rules-met-condition-found (driving)
PASS       tell-dvla-cancelled (cancelled)
PASS       tell-dvla-not-eligible (notEligible)
PASS       track-problem-cancelled (cancelled)
PASS       track-problem-not-eligible (notEligible)
PASS       track-problem-track-retried (driving)
PASS       update-licence-cancelled (cancelled)
AMBIGUOUS  driving: its checks also pass on prepare-track-plan-problem-plan-retried-twice, prepare-track-plan-problem-plan-skipped, prepare-track-revision-plan-revise, prepare-track-theory-ready-theory-rearranged-twice, prepare-track-theory-result-theory-cancelled-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  LearnToDrive: 63 of 165 pair(s) no path's trace takes, each on a covering route: Eligibility/CheckRules:reask, Eligibility/EyeTest:reask, Eligibility/TellDvla:reask, Licence:reask, Prepare:childFailed, UpdateLicence:reask, ApplyLicence:reask, TrackProblem:reask, LicenceArrival:licenceOverdue, LicenceArrival:reask, LicenceFirstWeek:licenceLate, LicenceFirstWeek:reask …
  unproved  PrepareTrack: 10 of 47 pair(s) no path's trace takes, each on a covering route: Practice/SetUpPractice:reask, Theory/RevisionPlan:timedOut, Theory/BookTheory:reask, Theory/PlanProblem:reask, Practise:reask, Theory/RevisionPlan:checkFailed, Theory/TheoryReady:reask, Theory/TheoryResult:reask, Theory/KeepCertificate:reask, Theory/RebookTheory:reask
(the paths a deadline ends, the timers shortened:)
PASS       chase-licence-cancelled (cancelled)
PASS       contact-dvla-driving (driving)
PASS       contact-pass-plus-driving (driving)
PASS       court-appeal-appeal-time-spent (driving)
PASS       driving-date-certificate-ended-lapsed-tests-both-tests-again (driving)
PASS       driving-date-not-resident-lapsed-tests-both-tests-again (driving)
PASS       driving-date-not-resident-lapsed-tests-only-driving-again (driving)
PASS       full-licence-awaited-driving (driving)
PASS       full-licence-awaited-full-licence-came (driving)
PASS       lapsed-tests-both-tests-again-driving-date-certificate-ended (driving)
PASS       lapsed-tests-both-tests-again-driving-date-not-resident (driving)
PASS       lapsed-tests-both-tests-again (driving)
PASS       lapsed-tests-only-driving-again-driving-date-not-resident (driving)
PASS       lapsed-tests-only-driving-again (driving)
PASS       licence-arrival-licence-overdue (driving)
PASS       licence-reminder-cancelled (cancelled)
PASS       licence-reminder-licence-arrived (driving)
PASS       licence-reminder-licence-still-missing (driving)
PASS       licence-reminder-not-eligible (notEligible)
PASS       pass-plus-awaited-certificate-came (driving)
PASS       pass-plus-awaited-driving (driving)
PASS       provisional-awaited-cancelled (cancelled)
PASS       provisional-awaited-not-eligible (notEligible)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   LearnToDrive/RulesMet: noPermission → the end notEligible: sent as notEligible
EVENT   LearnToDrive/EyeTest: notCorrected → the end notEligible: sent as notEligible
EVENT   LearnToDrive/TellDvla: notCleared → the end notEligible: sent as notEligible
EVENT   LearnToDrive/LicenceFirstWeek: licenceRefused → the end notEligible: sent as notEligible
EVENT   LearnToDrive/LicenceReminder: licenceRefused → the end notEligible: sent as notEligible
EVENT   LearnToDrive/LicenceArrival: licenceRefused → the end notEligible: sent as notEligible
EVENT   LearnToDrive/ProvisionalAwaited: licenceRefused → the end notEligible: sent as notEligible
EVENT   LearnToDrive/TrackProblem: mayNotLearn → the end notEligible: sent as notEligible
EVENT   LearnToDrive/ReapplyLicence: eyesightNotMet → the end notEligible: sent as notEligible
EVENT   LearnToDrive/DriveAlone: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/ApplyFullLicence: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/FullLicenceArrival: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/ContactDvla: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/FullLicenceAwaited: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/PassPlus: courseSkipped → the end driving: sent as driving
EVENT   LearnToDrive/PassPlusCourse: courseNotPassed → the end driving: sent as driving
EVENT   LearnToDrive/ApplyPassPlus: certificateNotWanted → the end driving: sent as driving
EVENT   LearnToDrive/PassPlusArrival: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/ContactPassPlus: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/PassPlusAwaited: leftAfterPass → the end driving: sent as driving
EVENT   LearnToDrive/InsuranceDiscount: discountSettled → the end driving: sent as driving
EVENT   PrepareTrack/ShareCertificate: certificateShared → the end theoryPassed: sent as theoryPassed
EVENT   PrepareTrack/SharePractice: practiceShared → the end practiceReady: sent as practiceReady
```

## Findings

- contested `reopen-why:PrepareTrack/PlanProblem.form.message`: PlanProblem is asked again after RevisionPlan:checkFailed, but its message shows none of what the loop wrote (revision-plan.md) and the event carries no reason The writer's reason: What brings the learner there is the assistant's failure to prepare the revision plan: the message says exactly that. The cells the check names come from other steps and do not explain it.
- contested `reopen-why:PrepareTrack/PlanProblem.form.message`: PlanProblem is asked again after RevisionPlan:failed, but its message shows none of what the loop wrote (revision-plan.md) and the event carries no reason The writer's reason: What brings the learner there is the assistant's failure to prepare the revision plan: the message says exactly that. The cells the check names come from other steps and do not explain it.
- contested `reopen-why:PrepareTrack/PlanProblem.form.message`: PlanProblem is asked again after RevisionPlan:timedOut, but its message shows none of what the loop wrote (revision-plan.md) and the event carries no reason The writer's reason: What brings the learner there is the assistant's failure to prepare the revision plan: the message says exactly that. The cells the check names come from other steps and do not explain it.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `driving` | `driving` | the shortest route to the end `driving` |
| `not-eligible` | `notEligible` | the shortest route to the end `notEligible` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `eye-test-corrected` | `driving` | `EyeTest` sends `corrected` back to `RulesMet` once |
| `licence-first-week-licence-arrived` | `driving` | `LicenceFirstWeek` sends `licenceArrived` back to `Prepare` once |
| `licence-reminder-licence-arrived` | `driving` | `LicenceReminder` sends `licenceArrived` back to `Prepare` once |
| `licence-reminder-licence-still-missing` | `driving` | `LicenceReminder` sends `licenceStillMissing` back to `ChaseLicence` once |
| `licence-arrival-licence-arrived` | `driving` | `LicenceArrival` sends `licenceArrived` back to `Prepare` once |
| `track-problem-track-retried` | `driving` | `TrackProblem` sends `trackRetried` back to `Prepare` twice, the second round with the same answers |
| `check-car-car-usable` | `driving` | `CheckCar` sends `carUsable` back to `BookDriving` once |
| `check-car-car-not-usable` | `driving` | `CheckCar` sends `carNotUsable` back to `ChooseCar` twice, the second round with the same answers |
| `check-car-yourself-car-found-fit` | `driving` | `CheckCarYourself` sends `carFoundFit` back to `BookDriving` once |
| `check-car-yourself-instructors-car-instead` | `driving` | `CheckCarYourself` sends `instructorsCarInstead` back to `BookDriving` once |
| `driving-retest-date-driving-too-soon-once` | `driving` | `DrivingRetestDate` sends `drivingTooSoon` back to `RebookDriving` once |
| `driving-date-not-resident-once` | `driving` | `DrivingDate` sends `notResident` back to `BookDriving` once |
| `driving-date-certificate-ended-once` | `driving` | `DrivingDate` sends `certificateEnded` back to `Prepare` once |
| `driving-ready-driving-rearranged` | `driving` | `DrivingReady` sends `drivingRearranged` back to `BookDriving` twice, the second round with the same answers |
| `driving-result-test-not-completed` | `driving` | `DrivingResult` sends `testNotCompleted` back to `BookDriving` twice, the second round with the same answers |
| `new-test-date-new-date-set` | `driving` | `NewTestDate` sends `newDateSet` back to `DrivingDate` twice, the second round with the same answers |
| `reapply-licence-licence-regained` | `driving` | `ReapplyLicence` sends `licenceRegained` back to `BookDriving` twice, the second round with the same answers |
| `complaint-complaint-agreed` | `driving` | `Complaint` sends `complaintAgreed` back to `RebookDriving` once |
| `court-appeal-appeal-settled` | `driving` | `CourtAppeal` sends `appealSettled` back to `RebookDriving` once |
| `court-appeal-appeal-time-spent` | `driving` | `CourtAppeal` sends `appealTimeSpent` back to `RebookDriving` once |
| `apply-full-licence-full-licence-asked` | `driving` | `ApplyFullLicence` sends `fullLicenceAsked` back to `FullLicenceArrival` once |
| `lapsed-tests-only-driving-again` | `driving` | `LapsedTests` sends `onlyDrivingAgain` back to `ChooseCar` twice, the second round with the same answers |
| `lapsed-tests-both-tests-again` | `driving` | `LapsedTests` sends `bothTestsAgain` back to `Prepare` twice, the second round with the same answers |
| `full-licence-awaited-full-licence-came` | `driving` | `FullLicenceAwaited` sends `fullLicenceCame` back to `PassPlus` once |
| `pass-plus-awaited-certificate-came` | `driving` | `PassPlusAwaited` sends `certificateCame` back to `InsuranceDiscount` once |
| `check-car-revised` | `driving` | the check sends a malformed answer back once: `CheckCar` |
| `apply-age-cancelled` | `cancelled` | `ApplyAge` is cancelled: `cancelled` |
| `licence-arrival-licence-overdue` | `driving` | `LicenceArrival`'s deadline passes: `licenceOverdue` |
| `prepare-cancelled` | `cancelled` | `Prepare` is cancelled: `cancelled` (speculative) |
| `rules-met-condition-found` | `driving` | `RulesMet` sends `conditionFound` |
| `eye-test-not-eligible` | `notEligible` | `EyeTest` sends `notEligible` |
| `eye-test-cancelled` | `cancelled` | `EyeTest` sends `cancelled`, declined |
| `tell-dvla-not-eligible` | `notEligible` | `TellDvla` sends `notEligible` |
| `tell-dvla-cancelled` | `cancelled` | `TellDvla` sends `cancelled`, declined |
| `licence-cancelled` | `cancelled` | `Licence` sends `cancelled`, declined |
| `apply-licence-applied-by-post` | `driving` | `ApplyLicence` sends `appliedByPost` |
| `apply-licence-cancelled` | `cancelled` | `ApplyLicence` sends `cancelled`, declined |
| `update-licence-cancelled` | `cancelled` | `UpdateLicence` sends `cancelled`, declined |
| `licence-first-week-not-eligible` | `notEligible` | `LicenceFirstWeek` sends `notEligible` |
| `licence-first-week-cancelled` | `cancelled` | `LicenceFirstWeek` sends `cancelled`, declined |
| `licence-reminder-not-eligible` | `notEligible` | `LicenceReminder` sends `notEligible` |
| `licence-reminder-cancelled` | `cancelled` | `LicenceReminder` sends `cancelled`, declined |
| `licence-arrival-not-eligible` | `notEligible` | `LicenceArrival` sends `notEligible` |
| `licence-arrival-cancelled` | `cancelled` | `LicenceArrival` sends `cancelled`, declined |
| `chase-licence-cancelled` | `cancelled` | `ChaseLicence` sends `cancelled`, declined |
| `provisional-awaited-not-eligible` | `notEligible` | `ProvisionalAwaited` sends `notEligible` |
| `provisional-awaited-cancelled` | `cancelled` | `ProvisionalAwaited` sends `cancelled`, declined |
| `track-problem-not-eligible` | `notEligible` | `TrackProblem` sends `notEligible` |
| `track-problem-cancelled` | `cancelled` | `TrackProblem` sends `cancelled`, declined |
| `choose-car-cancelled` | `cancelled` | `ChooseCar` sends `cancelled`, declined |
| `check-car-failed` | `driving` | `CheckCar` sends `failed` |
| `check-car-yourself-cancelled` | `cancelled` | `CheckCarYourself` sends `cancelled`, declined |
| `book-driving-cancelled` | `cancelled` | `BookDriving` sends `cancelled`, declined |
| `rebook-driving-cancelled` | `cancelled` | `RebookDriving` sends `cancelled`, declined |
| `driving-ready-cancelled` | `cancelled` | `DrivingReady` sends `cancelled`, declined |
| `driving-result-cancelled` | `cancelled` | `DrivingResult` sends `cancelled`, declined |
| `new-test-date-cancelled` | `cancelled` | `NewTestDate` sends `cancelled`, declined |
| `reapply-licence-not-eligible` | `notEligible` | `ReapplyLicence` sends `notEligible` |
| `reapply-licence-cancelled` | `cancelled` | `ReapplyLicence` sends `cancelled`, declined |
| `after-fail-cancelled` | `cancelled` | `AfterFail` sends `cancelled`, declined |
| `complaint-cancelled` | `cancelled` | `Complaint` sends `cancelled`, declined |
| `court-appeal-cancelled` | `cancelled` | `CourtAppeal` sends `cancelled`, declined |
| `full-licence-applies-later` | `driving` | `FullLicence` sends `appliesLater`, declined |
| `apply-full-licence-driving` | `driving` | `ApplyFullLicence` sends `driving`, declined |
| `contact-dvla-driving` | `driving` | `ContactDvla` sends `driving`, declined |
| `full-licence-awaited-driving` | `driving` | `FullLicenceAwaited` sends `driving`, declined |
| `pass-plus-driving` | `driving` | `PassPlus` sends `driving`, declined |
| `pass-plus-course-driving` | `driving` | `PassPlusCourse` sends `driving` |
| `pass-plus-course-driving-2` | `driving` | `PassPlusCourse` sends `driving`, declined |
| `apply-pass-plus-driving` | `driving` | `ApplyPassPlus` sends `driving` |
| `apply-pass-plus-driving-2` | `driving` | `ApplyPassPlus` sends `driving`, declined |
| `pass-plus-arrival-certificate-came` | `driving` | `PassPlusArrival` sends `certificateCame` |
| `pass-plus-arrival-driving` | `driving` | `PassPlusArrival` sends `driving`, declined |
| `contact-pass-plus-driving` | `driving` | `ContactPassPlus` sends `driving`, declined |
| `pass-plus-awaited-driving` | `driving` | `PassPlusAwaited` sends `driving`, declined |
| `insurance-discount-driving` | `driving` | `InsuranceDiscount` sends `driving`, declined |
| `driving-date-not-resident-lapsed-tests-only-driving-again` | `driving` | `DrivingDate` sends `notResident`, then `LapsedTests` sends `onlyDrivingAgain` |
| `driving-date-not-resident-lapsed-tests-both-tests-again` | `driving` | `DrivingDate` sends `notResident`, then `LapsedTests` sends `bothTestsAgain` |
| `driving-date-certificate-ended-lapsed-tests-both-tests-again` | `driving` | `DrivingDate` sends `certificateEnded`, then `LapsedTests` sends `bothTestsAgain` |
| `lapsed-tests-only-driving-again-driving-date-not-resident` | `driving` | `LapsedTests` sends `onlyDrivingAgain`, then `DrivingDate` sends `notResident` |
| `lapsed-tests-both-tests-again-driving-date-not-resident` | `driving` | `LapsedTests` sends `bothTestsAgain`, then `DrivingDate` sends `notResident` |
| `lapsed-tests-both-tests-again-driving-date-certificate-ended` | `driving` | `LapsedTests` sends `bothTestsAgain`, then `DrivingDate` sends `certificateEnded` |
| `prepare-track-practice-rules-supervisor-not-allowed-twice` | `driving` | one PrepareTrack: `PracticeRules` sends `supervisorNotAllowed` back to `SetUpPractice` twice, on the route of `driving` |
| `prepare-track-practice-rules-car-not-allowed-twice` | `driving` | one PrepareTrack: `PracticeRules` sends `carNotAllowed` back to `SetUpPractice` twice, on the route of `driving` |
| `prepare-track-practise-setup-changes-twice` | `driving` | one PrepareTrack: `Practise` sends `setupChanges` back to `SetUpPractice` twice, on the route of `driving` |
| `prepare-track-plan-problem-plan-retried-twice` | `driving` | one PrepareTrack: `PlanProblem` sends `planRetried` back to `RevisionPlan` twice, on the route of `driving` |
| `prepare-track-theory-retest-date-theory-too-soon-twice` | `driving` | one PrepareTrack: `TheoryRetestDate` sends `theoryTooSoon` back to `RebookTheory` twice, on the route of `driving` |
| `prepare-track-theory-retest-date-theory-date-fits-twice` | `driving` | one PrepareTrack: `TheoryRetestDate` sends `theoryDateFits` back to `TheoryChecklist` twice, on the route of `driving` |
| `prepare-track-theory-ready-theory-rearranged-twice` | `driving` | one PrepareTrack: `TheoryReady` sends `theoryRearranged` back to `BookTheory` twice, on the route of `driving` |
| `prepare-track-theory-result-theory-cancelled-twice` | `driving` | one PrepareTrack: `TheoryResult` sends `theoryCancelled` back to `BookTheory` twice, on the route of `driving` |
| `prepare-track-practise-stopped-elsewhere` | `driving` | one PrepareTrack: `Practise` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-plan-problem-plan-skipped` | `driving` | one PrepareTrack: `PlanProblem` sends `planSkipped`, on the route of `driving` |
| `prepare-track-plan-problem-stopped-elsewhere` | `driving` | one PrepareTrack: `PlanProblem` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-book-theory-stopped-elsewhere` | `driving` | one PrepareTrack: `BookTheory` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-rebook-theory-stopped-elsewhere` | `driving` | one PrepareTrack: `RebookTheory` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-theory-ready-stopped-elsewhere` | `driving` | one PrepareTrack: `TheoryReady` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-theory-result-stopped-elsewhere` | `driving` | one PrepareTrack: `TheoryResult` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-keep-certificate-stopped-elsewhere` | `driving` | one PrepareTrack: `KeepCertificate` sends `stopped`, on the route of `track-problem-track-retried` |
| `prepare-track-revision-plan-revise` | `driving` | one PrepareTrack: the check sends `RevisionPlan`'s malformed answer back once, on the route of `driving` |
| `apply-age-cancelled-asked-again` | `cancelled` | `ApplyAge` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `ApplyAge` (speculative) |
| `check-car-yourself-cancelled-asked-again` | `cancelled` | `CheckCarYourself` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `ChooseCar` (speculative) |

Notes:
- no writer of certificateUntil before it is read
- path prepare-child-failed dropped: not realizable by the generated data (Prepare: PrepareTrack has no agent on its way to fail)
- path driving-date-certificate-ended-lapsed-tests-only-driving-again dropped: not realizable by the generated data (DrivingDate sends dateFits, not certificateEnded)
- LearnToDrive: a cancel during CheckCar takes effect at the next step that waits

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `order` | In which order does the learner start practising and take the theory test? The source only says the theory test comes before booking the driving test. | Both at the same time, tracked separately. Once the provisional licence is held, practice (from driving age) and the theory test (from its minimum age) run independently and neither gates the other. Both lead to the driving test, which needs the theory pass before booking. This is practice; the text only fixes that last point. | fact | LearnToDrive/Prepare spawns PrepareTrack for practice and theory at once; both join before BookDriving |
| `wait-untimed:LearnToDrive/LicenceArrival.deadline` | the source asks LicenceArrival to wait ("within one week"): until when, and what happens then? The model has no timer here | Wait one week from an online application. If the licence has not arrived, remind the learner to check for DVLA messages and keep waiting, since extra checks can take longer. If there is still nothing about 3 weeks after applying, the learner contacts DVLA. The run does not end just because the licence is late; waiting continues until it arrives, DVLA refuses or the learner gives up. A postal application takes longer, so chase it at about 3 weeks. The one week is from the text; the follow-up timing is practice. | fact | LearnToDrive/LicenceFirstWeek (7d), LicenceReminder (14d more), LicenceArrival (21d, by post), ChaseLicence, then ProvisionalAwaited without a limit |
| `pipAge` | May a learner with the higher rate of PIP also start driving at 16, or only take the theory test then? | Both at 16. A learner who gets, or has applied for, the higher (enhanced) rate of the PIP mobility component may drive a car from 16 as well as take the theory test from 16. This is the known GB rule. The text does not state it for driving; it only says the rules differ for disability. | fact | pipAgeYears; LearnToDrive/Licence sets driveFromAt, which starts both tracks |
| `notEligible` | What happens to a learner without the permission to live here, the eyesight or DVLA's clearance? | The run ends as not eligible, and a new run starts when that changes, because nothing in the process can be done until then. A fixable matter is not a refusal: eyesight met with glasses or contact lenses passes, and a pending DVLA decision is waited for. | assume | the end notEligible; EyeTest returns to RulesMet with correction; TellDvla waits for DVLA's decision |
| `stop` | Where does a run go when the learner gives up? | Giving up before the driving test is passed ends the run as cancelled. Leaving after passing ends it as driving, because the learner may already drive on their own and the process's aim is met. | assume | LearnToDrive.cancel before FullLicence, and the forms' declines: cancelled before the pass, driving after it |
| `lateFullLicence` | What happens when the learner does not apply for the full licence within 2 years of passing? | The tests must be passed again. A test pass not claimed within 2 years lapses, so the learner has to retake the theory and driving tests to get a full licence. The text gives the 2-year limit; the consequence is practitioner knowledge. | fact | LearnToDrive/ApplyFullLicence deadline passLapsed → LapsedTests → the theory track, then the driving test |
| `finish` | Does the run end once the learner may drive, or follow the full licence and Pass Plus too? | Follow both, and the learner may leave at any of these steps. Passing already lets them drive, but the full licence has a 2-year limit worth reminding them about. Pass Plus is optional, so declining it still ends the run successfully. | assume | LearnToDrive/FullLicence to InsuranceDiscount; leaving any of them ends the run as driving |
| `child-failure:LearnToDrive/Prepare.next.childFailed` | when one PrepareTrack child fails, what happens to the others and to LearnToDrive? Today the whole run fails | One track's setback should not fail LearnToDrive or stop the other tracks. A failed theory test is not a failure at all: the learner waits at least 3 full working days, rebooks and retakes it ("You must book and take the full test again"), while lessons and practice carry on. If a track cannot go on for some other reason (it errors, times out or gets stuck), keep the other tracks running, tell the learner, and let them decide whether to retry that track or stop. The practical test still cannot be booked until the theory test is passed. End the whole run only if the learner chooses to give up, or can no longer lawfully learn to drive (for example, the provisional licence is revoked or they are disqualified), and in that case stop the other tracks too. The text settles only the retake; the rest is a choice, made because preparation can take months and progress in one track stays valid when another hits a problem. | assume | PrepareTrack/RebookTheory (retake on its own track); PrepareTrack/PlanProblem (the agent's error or timeout settled on the track, the other runs on); LearnToDrive/Prepare trackStopped and childFailed → TrackProblem (retry, sparing finished tracks, or stop); LearnToDrive.cancel stops every track |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The 6 months to appeal to a court in England and Wales are counted as 182 days, and the 2 years to apply for the full licence as 730 days from the learner's answer: Timers take days, not calendar months; the shorter count never misses the limit by more than the day it was recorded. (source: "6 months of your driving test in England and Wales")
- The learner counts the working days until a retest: The process has no calendar of public holidays; it checks the number the learner gives. (source: "Monday to Saturday count as working days but Sundays and public holidays do not.")
- If a track's process itself fails, the other track's open step is stopped too and starts again when the learner retries: The engine leaves the spawn as soon as a child fails. The one step that can fail or time out, the revision plan, is therefore settled inside its track, where the other runs on; a finished track is never repeated. (source: "You can book your driving test when you’ve passed your theory test.")
- A learner who loses the right to learn while the tracks run stops through the cancel, and the run ends cancelled, not notEligible: Only a cancel stops running tracks at once, and it has one end; asked in TrackProblem, the same fact ends the run as notEligible. (source: "the learner decides and acts")
- TrackProblem opens on an event of the engine, which carries no reason and writes no cell: What brings the learner there is a track that stopped or failed: the message says so and names the tracks under way. The cells the check names come from other steps and do not explain it.
- PlanProblem opens on an event of the engine, which carries no reason and writes no cell: What brings the learner there is the assistant's failure to prepare the revision plan: the message says exactly that. The cells the check names come from other steps and do not explain it.

## Assumptions and ambiguities

- DVLA, DVSA, opticians, instructors, examiners, insurers and courts are no roles: the learner deals with them and records what they answered: They do not take part in the run, and the source says the learner decides and acts. (source: "the learner decides and acts")
- A test date on the last day of the theory certificate is accepted: The source says the test must be passed within the 2 years. (source: "Your pass certificate number lasts for 2 years.")
- An updated or replaced provisional licence is chased at 3 weeks, as a postal application is: The owner gave times for new applications only, and the source allows a replacement up to 15 days. (source: "This could take up to 15 days to arrive.")

## Out of scope

- Rules for Northern Ireland: speed limit, R plates, instructors, booking service: The run is one person learning in Great Britain; only papers from Northern Ireland are in the checklists. (source: "In Northern Ireland you must use ‘R’ plates (restricted driver plates) for one year after you pass your test.")
- Lorry, bus, motorcycle, taxi, tractor and instructor licences and tests: The run learns to drive a car. (source: "Lorry and bus drivers")
- Upgrading an automatic licence to a manual one, which needs a call to DVSA and no theory test: That person already drives a car on their own. (source: "You must call the Driver and Vehicle Standards Agency (DVSA) if you need an ‘upgrade’ test")
- Driving on a licence from outside Great Britain: That person may not need to learn or take a test. (source: "Find out if you can drive in Great Britain (GB) with your non-GB licence without taking a theory and driving test.")
- Welsh versions of the pages, call charges, troubleshooting of the booking website and the licence of the text: They are about the pages, not the learner's process. (source: "This page is also available in Welsh (Cymraeg).")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `LearnToDrive/CheckCar` | assistant | normal | medium | `carUsable`, `carNotUsable` |
| `PrepareTrack/RevisionPlan` | assistant | normal | medium | `planned` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4953 lines of JSON; 2 process(es), 66 leaves (2 agent), 72 states with composites;
- library: 123 generated files, 37227 lines; 104 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% LearnToDrive
sequenceDiagram
  participant LearnToDrive as LearnToDrive
  actor role_learner as learner
  participant Shared as Run's shared data
  participant PrepareTrack as PrepareTrack
  participant PrepareTrack_agent as PrepareTrack agent
  participant LearnToDrive_agent as LearnToDrive agent
  Note over LearnToDrive: Eligibility
  LearnToDrive->>role_learner: CheckRules: asks checkRules
  role_learner-->>LearnToDrive: answers checkRules
  LearnToDrive->>role_learner: EyeTest: asks eyeTest
  role_learner-->>LearnToDrive: answers eyeTest
  LearnToDrive->>role_learner: TellDvla: asks tellDvla
  role_learner-->>LearnToDrive: answers tellDvla
  Note over LearnToDrive: again: EyeTest —corrected→ RulesMet
  LearnToDrive->>role_learner: Licence: asks licence
  role_learner-->>LearnToDrive: answers licence
  LearnToDrive->>role_learner: ApplyAge: asks withdrawApplyAge
  role_learner-->>LearnToDrive: answers withdrawApplyAge
  LearnToDrive->>role_learner: Prepare: asks withdrawPrepare
  role_learner-->>LearnToDrive: answers withdrawPrepare
  Shared-->>LearnToDrive: Prepare reads tracks/*.md
  loop each item of vars.tracks
    LearnToDrive->>+PrepareTrack: Prepare spawns PrepareTrack (track, startFromAt)
      Note over PrepareTrack: Practice
      PrepareTrack->>role_learner: SetUpPractice: asks setUpPractice
      role_learner-->>PrepareTrack: answers setUpPractice
      Note over PrepareTrack: again: PracticeRules —supervisorNotAllowed→ SetUpPractice
      Note over PrepareTrack: again: PracticeRules —carNotAllowed→ SetUpPractice
      Note over PrepareTrack: Theory
      PrepareTrack->>PrepareTrack_agent: RevisionPlan (revision-plan.md, hazardPassMark, multipleChoicePassMark, theoryFeedback)
      PrepareTrack_agent-->>PrepareTrack: revision-plan.md, RevisionPlan_rounds
      PrepareTrack->>role_learner: BookTheory: asks bookTheory
      role_learner-->>PrepareTrack: answers bookTheory
      PrepareTrack->>role_learner: PlanProblem: asks planProblem
      role_learner-->>PrepareTrack: answers planProblem
      PrepareTrack->>role_learner: TheoryReady: asks theoryReady
      role_learner-->>PrepareTrack: answers theoryReady
      PrepareTrack->>role_learner: TheoryResult: asks theoryResult
      role_learner-->>PrepareTrack: answers theoryResult
      PrepareTrack->>role_learner: KeepCertificate: asks keepCertificate
      role_learner-->>PrepareTrack: answers keepCertificate
      PrepareTrack->>role_learner: RebookTheory: asks rebookTheory
      role_learner-->>PrepareTrack: answers rebookTheory
      Note over PrepareTrack: again: RevisionPlan —failed→ PlanProblem
      Note over PrepareTrack: again: RevisionPlan —timedOut→ PlanProblem
      Note over PrepareTrack: again: PlanProblem —planRetried→ RevisionPlan
      Note over PrepareTrack: again: PlanProblem —planSkipped→ BookTheory
      Note over PrepareTrack: again: TheoryReady —theoryRearranged→ BookTheory
      Note over PrepareTrack: again: TheoryResult —theoryCancelled→ BookTheory
      Note over PrepareTrack: again: TheoryRetestDate —theoryTooSoon→ RebookTheory
      Note over PrepareTrack: again: TheoryRetestDate —theoryDateFits→ TheoryChecklist
      PrepareTrack->>role_learner: Practise: asks practise
      role_learner-->>PrepareTrack: answers practise
      PrepareTrack->>Shared: ShareCertificate writes tracks/*.md
      PrepareTrack->>Shared: SharePractice writes tracks/*.md
      Note over PrepareTrack: again: Practise —setupChanges→ Practice
    PrepareTrack-->>-LearnToDrive: stopped | theoryPassed | practiceReady (Prepare joins)
  end
  LearnToDrive->>role_learner: UpdateLicence: asks updateLicence
  role_learner-->>LearnToDrive: answers updateLicence
  LearnToDrive->>role_learner: ApplyLicence: asks applyLicence
  role_learner-->>LearnToDrive: answers applyLicence
  Shared-->>LearnToDrive: TakeCertificate reads tracks/theory.md
  LearnToDrive->>role_learner: TrackProblem: asks trackProblem
  role_learner-->>LearnToDrive: answers trackProblem
  LearnToDrive->>role_learner: LicenceArrival: asks licenceArrival
  role_learner-->>LearnToDrive: answers licenceArrival
  LearnToDrive->>role_learner: LicenceFirstWeek: asks licenceFirstWeek
  role_learner-->>LearnToDrive: answers licenceFirstWeek
  Note over LearnToDrive: DrivingTest
  LearnToDrive->>role_learner: ChooseCar: asks chooseCar
  role_learner-->>LearnToDrive: answers chooseCar
  LearnToDrive->>role_learner: BookDriving: asks bookDriving
  role_learner-->>LearnToDrive: answers bookDriving
  LearnToDrive->>LearnToDrive_agent: CheckCar (car-check.md, carDetails, nation, testCar)
  LearnToDrive_agent-->>LearnToDrive: car-check.md, CheckCar_rounds, carProblems
  LearnToDrive->>role_learner: CheckCarYourself: asks checkCarYourself
  role_learner-->>LearnToDrive: answers checkCarYourself
  LearnToDrive->>role_learner: DrivingReady: asks drivingReady
  role_learner-->>LearnToDrive: answers drivingReady
  LearnToDrive->>role_learner: DrivingDay: asks withdrawDrivingDay
  role_learner-->>LearnToDrive: answers withdrawDrivingDay
  LearnToDrive->>role_learner: DrivingResult: asks drivingResult
  role_learner-->>LearnToDrive: answers drivingResult
  LearnToDrive->>role_learner: ReapplyLicence: asks reapplyLicence
  role_learner-->>LearnToDrive: answers reapplyLicence
  LearnToDrive->>role_learner: NewTestDate: asks newTestDate
  role_learner-->>LearnToDrive: answers newTestDate
  LearnToDrive->>role_learner: AfterFail: asks afterFail
  role_learner-->>LearnToDrive: answers afterFail
  LearnToDrive->>role_learner: RebookDriving: asks rebookDriving
  role_learner-->>LearnToDrive: answers rebookDriving
  LearnToDrive->>role_learner: Complaint: asks complaint
  role_learner-->>LearnToDrive: answers complaint
  LearnToDrive->>role_learner: CourtAppeal: asks courtAppeal
  role_learner-->>LearnToDrive: answers courtAppeal
  Note over LearnToDrive: again: CheckCar —carUsable→ BookDriving
  Note over LearnToDrive: again: CheckCar —carNotUsable→ ChooseCar
  Note over LearnToDrive: again: CheckCar —failed→ CheckCarYourself
  Note over LearnToDrive: again: DrivingDate —notResident→ BookDriving
  Note over LearnToDrive: again: CheckCarYourself —carFoundFit→ BookDriving
  Note over LearnToDrive: again: CheckCarYourself —instructorsCarInstead→ BookDriving
  Note over LearnToDrive: again: DrivingReady —drivingRearranged→ BookDriving
  Note over LearnToDrive: again: DrivingResult —testNotCompleted→ BookDriving
  Note over LearnToDrive: again: ReapplyLicence —licenceRegained→ BookDriving
  Note over LearnToDrive: again: NewTestDate —newDateSet→ DrivingDate
  Note over LearnToDrive: again: Complaint —complaintAgreed→ RebookDriving
  Note over LearnToDrive: again: DrivingRetestDate —drivingTooSoon→ RebookDriving
  Note over LearnToDrive: again: DrivingRetestDate —drivingFarEnough→ DrivingDate
  Note over LearnToDrive: again: CourtAppeal —appealSettled→ RebookDriving
  Note over LearnToDrive: again: CourtAppeal —appealTimeSpent→ RebookDriving
  LearnToDrive->>role_learner: ChaseLicence: asks chaseLicence
  role_learner-->>LearnToDrive: answers chaseLicence
  LearnToDrive->>role_learner: LicenceReminder: asks licenceReminder
  role_learner-->>LearnToDrive: answers licenceReminder
  LearnToDrive->>role_learner: FullLicence: asks fullLicence
  role_learner-->>LearnToDrive: answers fullLicence
  LearnToDrive->>role_learner: ProvisionalAwaited: asks provisionalAwaited
  role_learner-->>LearnToDrive: answers provisionalAwaited
  LearnToDrive->>role_learner: DriveAlone: asks driveAlone
  role_learner-->>LearnToDrive: answers driveAlone
  LearnToDrive->>role_learner: FullLicenceArrival: asks fullLicenceArrival
  role_learner-->>LearnToDrive: answers fullLicenceArrival
  LearnToDrive->>role_learner: ApplyFullLicence: asks applyFullLicence
  role_learner-->>LearnToDrive: answers applyFullLicence
  LearnToDrive->>role_learner: PassPlus: asks passPlus
  role_learner-->>LearnToDrive: answers passPlus
  LearnToDrive->>role_learner: ContactDvla: asks contactDvla
  role_learner-->>LearnToDrive: answers contactDvla
  LearnToDrive->>role_learner: PassPlusCourse: asks passPlusCourse
  role_learner-->>LearnToDrive: answers passPlusCourse
  LearnToDrive->>role_learner: FullLicenceAwaited: asks fullLicenceAwaited
  role_learner-->>LearnToDrive: answers fullLicenceAwaited
  LearnToDrive->>role_learner: ApplyPassPlus: asks applyPassPlus
  role_learner-->>LearnToDrive: answers applyPassPlus
  LearnToDrive->>role_learner: PassPlusArrival: asks passPlusArrival
  role_learner-->>LearnToDrive: answers passPlusArrival
  LearnToDrive->>role_learner: InsuranceDiscount: asks insuranceDiscount
  role_learner-->>LearnToDrive: answers insuranceDiscount
  LearnToDrive->>role_learner: ContactPassPlus: asks contactPassPlus
  role_learner-->>LearnToDrive: answers contactPassPlus
  LearnToDrive->>role_learner: PassPlusAwaited: asks passPlusAwaited
  role_learner-->>LearnToDrive: answers passPlusAwaited
  Note over LearnToDrive: again: Eligibility —cleared→ Licence
  Note over LearnToDrive: again: Prepare —childFailed→ TrackProblem
  Note over LearnToDrive: again: ApplyLicence —appliedByPost→ LicenceArrival
  Note over LearnToDrive: again: TrackProblem —trackRetried→ Prepare
  Note over LearnToDrive: again: LicenceArrival —licenceArrived→ Prepare
  Note over LearnToDrive: again: LicenceFirstWeek —licenceArrived→ Prepare
  Note over LearnToDrive: again: DrivingTest —certificateEnded→ Prepare
  Note over LearnToDrive: again: LicenceReminder —licenceArrived→ Prepare
  Note over LearnToDrive: again: LicenceReminder —licenceStillMissing→ ChaseLicence
  Note over LearnToDrive: again: FullLicence —appliesLater→ DriveAlone
  Note over LearnToDrive: again: ProvisionalAwaited —licenceArrived→ Prepare
  Note over LearnToDrive: again: ApplyFullLicence —fullLicenceAsked→ FullLicenceArrival
  Note over LearnToDrive: again: LapsedTests —onlyDrivingAgain→ DrivingTest
  Note over LearnToDrive: again: LapsedTests —bothTestsAgain→ Prepare
  Note over LearnToDrive: again: FullLicenceAwaited —fullLicenceCame→ PassPlus
  Note over LearnToDrive: again: PassPlusAwaited —certificateCame→ InsuranceDiscount
```

