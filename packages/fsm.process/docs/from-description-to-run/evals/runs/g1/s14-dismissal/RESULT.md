# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3844 lines) into 80 files (23493 lines). 74 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: DismissalCase
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/DismissalCase/process.fsm.json: PlanReturn.helpPlanned "The employer arranged the help and the time allowed." joins two facts ("and the time allowed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/DismissalCase/process.fsm.json: HoldMeeting.meetingHeld "The employer held the meeting and took notes." joins two facts ("and took"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (DismissalCase 147 pairs, 68 covering routes; 21 ms)
cases: ok (50 table leaves, 5586 cases, 73 from cases.json; 353 ms)
  paths-needed: 39 crossings, 38 covered, 1 no path checks; keep 3 of 67 paths: decide-appeal-cancelled, release-report-report-released, route-ground-illness-ground-dismissed
  NEEDED      DismissalCase: var lateReason (OfferLateAppeal → JudgeLateness): no path checks it where it is used
  branches: 16 decision branches, 16 taken by a path
PASS       adjust-adjusted (retained)
PASS       adjust-cancelled (cancelled)
PASS       ask-consent-consent-refused (retained)
PASS       cancelled (cancelled)
PASS       check-reason-cancelled (cancelled)
PASS       choose-reasons-reasons-offered (dismissed)
PASS       choose-reasons-reasons-refused-2 (dismissed)
PASS       choose-reasons-reasons-refused (dismissed)
PASS       confirm-rules-cancelled (cancelled)
PASS       decide-appeal-cancelled (cancelled)
PASS       decide-appeal-decision-upheld (retained)
PASS       decide-dismissal-cancelled (cancelled)
PASS       decide-dismissal-notice-chosen (retained)
PASS       decide-gross-cancelled (cancelled)
PASS       decide-gross-notice-chosen (retained)
PASS       decide-gross-retained (retained)
PASS       decide-gross-warning-chosen (retained)
PASS       decide-warning-cancelled (cancelled)
PASS       dismissed (dismissed)
PASS       give-reasons-unasked-unasked-reasons-given-asked-again (retained)
PASS       give-reasons-unasked-unasked-reasons-given (retained)
PASS       hear-appeal-cancelled (cancelled)
PASS       hold-meeting-cancelled (cancelled)
PASS       hold-meeting-held-in-absence (retained)
PASS       investigate-cancelled (cancelled)
PASS       invite-cancelled (cancelled)
PASS       offer-appeal-not-appealed (retained)
PASS       offer-reasons-reasons-not-wanted (dismissed)
PASS       plan-return-cancelled (cancelled)
PASS       rearrange-cancelled (cancelled)
PASS       rearrange-rearranged (retained)
PASS       release-report-report-released (retained)
PASS       release-report-report-withheld (retained)
PASS       request-report-cancelled (cancelled)
PASS       respond-no-response (retained)
PASS       respond-responded-sets (retained)
PASS       retained (retained)
PASS       review-improvement-cancelled (cancelled)
PASS       review-improvement-not-improved-once (retained)
PASS       review-return-cancelled (cancelled)
PASS       review-return-more-help (retained)
PASS       review-return-still-unable (retained)
PASS       route-ground-illness-ground-dismissed (dismissed)
PASS       route-request-already-given (dismissed)
PASS       route-service-reasons-owed (dismissed)
PASS       set-notice-contract-notice-route-sanction-dismissal-stands (dismissed)
PASS       set-notice-contract-notice (retained)
PASS       set-notice-statutory-notice-route-sanction-dismissal-stands (dismissed)
PASS       set-notice-statutory-notice (retained)
PASS       set-rules-cancelled (cancelled)
PASS       set-rules-rules-set-asked-again (retained)
PASS       set-rules-rules-set (retained)
PASS       set-terms-cancelled (cancelled)
PASS       set-terms-terms-given-sets-2 (retained)
PASS       set-terms-terms-given-sets (retained)
PASS       settle-pay-cancelled (cancelled)
PASS       suspend-cancelled (cancelled)
PASS       suspend-suspended-full-pay-2 (retained)
PASS       suspend-suspended-full-pay (retained)
PASS       suspend-suspended-unpaid (retained)
PASS       take-advice-advised (retained)
PASS       take-advice-cancelled (cancelled)
PASS       talk-informally-cancelled (cancelled)
PASS       talk-informally-retained (retained)
PASS       talk-informally-unresolved-asked-again (retained)
PASS       talk-informally-unresolved (retained)
PASS       warn-cancelled (cancelled)
  unproved  DismissalCase: 29 of 147 pair(s) no path's trace takes, each on a covering route: ConfirmRules:reask, Suspend:reask, IllnessSupport/AskConsent:reask, IllnessSupport/RequestReport:reask, Adjust:reask, IllnessSupport/ReleaseReport:reask, IllnessSupport/PlanReturn:reask, Meeting/Respond:meetingDue, IllnessSupport/ReviewReturn:reask, Meeting/Rearrange:reask, DecideWarning:reask, DecideGross:reask …
(the paths a deadline ends, the timers shortened:)
PASS       judge-lateness-late-accepted (retained)
PASS       judge-lateness-late-refused-2 (retained)
PASS       judge-lateness-late-refused (retained)
PASS       offer-late-appeal-late-time-over (retained)
PASS       offer-late-appeal-no-late-appeal (retained)
PASS       offer-reasons-no-request (dismissed)
PASS       respond-meeting-due (retained)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   DismissalCase/Investigate: nothingFound → the end retained: sent as retained
EVENT   DismissalCase/TalkInformally: resolved → the end retained: sent as retained
EVENT   DismissalCase/ReviewReturn: backAtWork → the end retained: sent as retained
EVENT   DismissalCase/DecideWarning: noAction → the end retained: sent as retained
EVENT   DismissalCase/DecideGross: noAction → the end retained: sent as retained
EVENT   DismissalCase/DecideDismissal: noAction → the end retained: sent as retained
EVENT   DismissalCase/CheckReason: reasonUnfair → the end retained: sent as retained
EVENT   DismissalCase/DecideAppeal: decisionOverturned → the end retained: sent as retained
EVENT   DismissalCase/ReviewImprovement: improved → the end retained: sent as retained
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `dismissed` | `dismissed` | the shortest route to the end `dismissed` |
| `retained` | `retained` | the shortest route to the end `retained` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `set-rules-rules-set` | `retained` | `SetRules` sends `rulesSet` back to `RouteGround` once |
| `talk-informally-unresolved` | `retained` | `TalkInformally` sends `unresolved` back to `Adjust` once |
| `release-report-report-withheld` | `retained` | `ReleaseReport` sends `reportWithheld` back to `TellNoReport` once |
| `review-return-still-unable` | `retained` | `ReviewReturn` sends `stillUnable` back to `Adjust` once |
| `review-return-more-help` | `retained` | `ReviewReturn` sends `moreHelp` back to `PlanReturn` twice, the second round with the same answers |
| `rearrange-rearranged` | `retained` | `Rearrange` sends `rearranged` back to `HoldMeeting` twice, the second round with the same answers |
| `take-advice-advised` | `retained` | `TakeAdvice` sends `advised` back to `CheckReason` twice, the second round with the same answers |
| `give-reasons-unasked-unasked-reasons-given` | `retained` | `GiveReasonsUnasked` sends `unaskedReasonsGiven` back to `OfferAppeal` once |
| `choose-reasons-reasons-refused` | `dismissed` | `ChooseReasons` sends `reasonsRefused` back to `AwaitNoticeEnd` once |
| `choose-reasons-reasons-offered` | `dismissed` | `ChooseReasons` sends `reasonsOffered` back to `GiveReasons` once |
| `offer-late-appeal-no-late-appeal` | `retained` | `OfferLateAppeal` sends `noLateAppeal` back to `RouteSanction` once |
| `offer-late-appeal-late-time-over` | `retained` | `OfferLateAppeal` sends `lateTimeOver` back to `RouteSanction` once |
| `judge-lateness-late-accepted` | `retained` | `JudgeLateness` sends `lateAccepted` back to `HearAppeal` once |
| `judge-lateness-late-refused` | `retained` | `JudgeLateness` sends `lateRefused` back to `RouteSanction` once |
| `decide-appeal-decision-upheld` | `retained` | `DecideAppeal` sends `decisionUpheld` back to `RouteSanction` once |
| `review-improvement-not-improved-once` | `retained` | `ReviewImprovement` sends `notImproved` back to `Invite` once |
| `respond-meeting-due` | `retained` | `Respond`'s deadline passes: `meetingDue` |
| `offer-reasons-no-request` | `dismissed` | `OfferReasons`'s deadline passes: `noRequest` |
| `confirm-rules-cancelled` | `cancelled` | `ConfirmRules` sends `cancelled`, declined |
| `set-rules-cancelled` | `cancelled` | `SetRules` sends `cancelled`, declined |
| `suspend-suspended-unpaid` | `retained` | `Suspend` sends `suspendedUnpaid` |
| `suspend-suspended-full-pay` | `retained` | `Suspend` sends `suspendedFullPay` |
| `suspend-suspended-full-pay-2` | `retained` | `Suspend` sends `suspendedFullPay` |
| `suspend-cancelled` | `cancelled` | `Suspend` sends `cancelled`, declined |
| `investigate-cancelled` | `cancelled` | `Investigate` sends `cancelled`, declined |
| `talk-informally-retained` | `retained` | `TalkInformally` sends `retained` |
| `talk-informally-cancelled` | `cancelled` | `TalkInformally` sends `cancelled`, declined |
| `ask-consent-consent-refused` | `retained` | `AskConsent` sends `consentRefused`, declined |
| `request-report-cancelled` | `cancelled` | `RequestReport` sends `cancelled`, declined |
| `release-report-report-released` | `retained` | `ReleaseReport` sends `reportReleased` |
| `plan-return-cancelled` | `cancelled` | `PlanReturn` sends `cancelled`, declined |
| `review-return-cancelled` | `cancelled` | `ReviewReturn` sends `cancelled`, declined |
| `adjust-adjusted` | `retained` | `Adjust` sends `adjusted` |
| `adjust-cancelled` | `cancelled` | `Adjust` sends `cancelled`, declined |
| `invite-cancelled` | `cancelled` | `Invite` sends `cancelled`, declined |
| `respond-no-response` | `retained` | `Respond` sends `noResponse`, declined |
| `hold-meeting-held-in-absence` | `retained` | `HoldMeeting` sends `heldInAbsence` |
| `hold-meeting-cancelled` | `cancelled` | `HoldMeeting` sends `cancelled`, declined |
| `rearrange-cancelled` | `cancelled` | `Rearrange` sends `cancelled`, declined |
| `decide-warning-cancelled` | `cancelled` | `DecideWarning` sends `cancelled`, declined |
| `decide-gross-notice-chosen` | `retained` | `DecideGross` sends `noticeChosen` |
| `decide-gross-warning-chosen` | `retained` | `DecideGross` sends `warningChosen` |
| `decide-gross-retained` | `retained` | `DecideGross` sends `retained` |
| `decide-gross-cancelled` | `cancelled` | `DecideGross` sends `cancelled`, declined |
| `decide-dismissal-notice-chosen` | `retained` | `DecideDismissal` sends `noticeChosen` |
| `decide-dismissal-cancelled` | `cancelled` | `DecideDismissal` sends `cancelled`, declined |
| `warn-cancelled` | `cancelled` | `Warn` sends `cancelled`, declined |
| `check-reason-cancelled` | `cancelled` | `CheckReason` sends `cancelled`, declined |
| `take-advice-cancelled` | `cancelled` | `TakeAdvice` sends `cancelled`, declined |
| `set-terms-cancelled` | `cancelled` | `SetTerms` sends `cancelled`, declined |
| `set-notice-contract-notice` | `retained` | `SetNotice` sends `contractNotice` |
| `set-notice-statutory-notice` | `retained` | `SetNotice` sends `statutoryNotice` |
| `offer-reasons-reasons-not-wanted` | `dismissed` | `OfferReasons` sends `reasonsNotWanted`, declined |
| `route-service-reasons-owed` | `dismissed` | `RouteService` sends `reasonsOwed` |
| `choose-reasons-reasons-refused-2` | `dismissed` | `ChooseReasons` sends `reasonsRefused`, declined |
| `offer-appeal-not-appealed` | `retained` | `OfferAppeal` sends `notAppealed`, declined |
| `judge-lateness-late-refused-2` | `retained` | `JudgeLateness` sends `lateRefused`, declined |
| `hear-appeal-cancelled` | `cancelled` | `HearAppeal` sends `cancelled`, declined |
| `decide-appeal-cancelled` | `cancelled` | `DecideAppeal` sends `cancelled`, declined |
| `route-request-already-given` | `dismissed` | `RouteRequest` sends `alreadyGiven` |
| `review-improvement-cancelled` | `cancelled` | `ReviewImprovement` sends `cancelled`, declined |
| `settle-pay-cancelled` | `cancelled` | `SettlePay` sends `cancelled`, declined |
| `respond-responded-sets` | `retained` | `Respond` sets `companion` by the then side of `has(answer.companion)` |
| `set-terms-terms-given-sets` | `retained` | `SetTerms` sets `statutoryNoticeWeeks` by the then side of `answer.monthsEmployed < 1` |
| `set-terms-terms-given-sets-2` | `retained` | `SetTerms` sets `statutoryNoticeWeeks` by the else side of `answer.monthsEmployed < 1` |
| `set-notice-contract-notice-route-sanction-dismissal-stands` | `dismissed` | `SetNotice` sends `contractNotice`, then `RouteSanction` sends `dismissalStands` |
| `set-notice-statutory-notice-route-sanction-dismissal-stands` | `dismissed` | `SetNotice` sends `statutoryNotice`, then `RouteSanction` sends `dismissalStands` |
| `route-ground-illness-ground-dismissed` | `dismissed` | `RouteGround` sends `illnessGround`, then the end `dismissed` |
| `give-reasons-unasked-unasked-reasons-given-asked-again` | `retained` | `GiveReasonsUnasked` sends `unaskedReasonsGiven` back to `OfferAppeal` once; asked again first (a needed answer left blank, a cancel declined): `OpenCase`, `Investigate`, `Invite`, `Respond`, `HoldMeeting`, `CheckReason`, `SetTerms`, `OfferAppeal`, `HearAppeal` (speculative) |
| `set-rules-rules-set-asked-again` | `retained` | `SetRules` sends `rulesSet` back to `RouteGround` once; asked again first (a needed answer left blank, a cancel declined): `SetRules` (speculative) |
| `talk-informally-unresolved-asked-again` | `retained` | `TalkInformally` sends `unresolved` back to `Adjust` once; asked again first (a needed answer left blank, a cancel declined): `TalkInformally` (speculative) |

Notes:
- no writer of statutoryNoticeWeeks before it is read
- no writer of lastWarning before it is read
- path route-ground-other-ground-route-stage-dismissal-stage dropped: not realizable by the generated data (RouteStage sends warningStage, not dismissalStage)
- path route-sanction-warning-stands-set-notice-no-notice dropped: not realizable by the generated data (RouteStage sends grossStage, not warningStage)
- path route-sanction-warning-stands-set-notice-contract-notice dropped: not realizable by the generated data (RouteStage sends grossStage, not warningStage)
- path route-sanction-warning-stands-set-notice-statutory-notice dropped: not realizable by the generated data (RouteStage sends grossStage, not warningStage)
- path route-stage-warning-stage-dismissed dropped: not realizable by the generated data (RouteStage sends grossStage, not warningStage)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `warnings` | How many written warnings come before a dismissal when the matter is neither serious nor gross? | Two: a first written warning, then a final written warning, each with a chance to improve; dismissal only if the problem continues after the final one. A single 'first and final' warning is the exception for serious cases. This is practice (the Acas Code the text says to follow), not stated in the text. | fact | RouteStage, Warn (lastWarning: first, then final; final at once when serious or gross), AwaitImprovement and ReviewImprovement |
| `appealTime` | How long does the employee have to appeal? | 7 days from when the employee is told the decision in writing, allowing a late appeal if there is a good reason. The text sets no limit; a short stated limit is normal and the employer's own written rules can set it. | assume | OfferAppeal (deadline 7d, opened when the employee is told), OfferLateAppeal, JudgeLateness |
| `appealWarnings` | Can the employee appeal against a warning as well as against a dismissal? | Both. The Acas Code gives a right of appeal against any formal disciplinary action, warnings included; this is practice, as the text only says employees have the right 'to appeal to a manager'. | fact | SendWarning and the dismissal both lead to the phase Appeal |
| `appealManager` | Who hears the appeal in a small employer where one person decides everything? | Another manager, or someone from outside acting as one, because an appeal is only a real one if heard impartially by someone not involved in the decision. If a very small employer truly has nobody else, the employer hears it and considers it as impartially as they can. | assume | The role appeal manager; HearAppeal, DecideAppeal and JudgeLateness may also be answered by the employer |
| `noResponse` | What happens when the employee does not respond before the meeting? | The meeting goes ahead as arranged; no prior response is needed, since the employee can respond at the meeting. Practice, not text: if they cannot attend for a good reason, or their companion is unavailable, rearrange it (for a companion, to a time within 5 working days); if they still do not attend without good reason, decide on the evidence available. | fact | Respond (noResponse, meetingDue → HoldMeeting), HoldMeeting (moveNeeded, heldInAbsence), Rearrange |
| `noReport` | What happens when the employee refuses or withholds the medical report? | Go on with the other help (adjustments, occupational health if the employee agrees, reasonable time) and decide on what is known, telling the employee that the decision will be made without the report. The text makes the GP report conditional on 'the employee's permission', so refusal should not stop the case. | fact | AskConsent and ReleaseReport → TellNoReport → PlanReturn |
| `shortService` | Does an employee with under 2 years of service who asks for written reasons get them? | No, the law does not require it under 2 years' service: the text says you must provide one if they 'have worked for you for at least 2 years'. The exception is dismissal while pregnant or on statutory maternity or adoption leave, when a written statement must be given regardless of service and without a request. The employer may still choose to give reasons. | fact | RouteService, ChooseReasons; RouteProtected → GiveReasonsUnasked |
| `noticeDuringAppeal` | Does the notice period keep running while an appeal is heard? | Yes, it runs from the day the employee was told, and an appeal does not pause it; if the appeal succeeds, the dismissal is withdrawn and employment continues. The text defines notice as the time 'between being told and their employment ending'; the effect of an appeal is practice. | fact | TellEmployee sets noticeEndsAt from the day of telling; DecideAppeal overturned → retained |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Qualified advice (usually, should, may, likely) is modelled as a fixed order of steps: A route needs a definite rule; the usual course is kept, and the employer's judgement stays in the forms. (source: "Before taking any action, you should usually")
- The Acas Code of Practice is named to the employer but its own steps are not modelled: The source links to the Code without giving its text. (source: "You should follow the Acas Code of Practice on disciplinary and grievance procedures")
- The 5 working days for a meeting moved for a companion are told to the employer, not enforced: The model has no calendar of working days. (source: "allowed the employee to be accompanied")

## Assumptions and ambiguities

- The notice of dismissal and the warnings are always written: The source says writing depends on the contract; a written notice satisfies both cases. (source: "Whether you must tell your employee in writing that you are dismissing them will depend on the employee’s contract")
- The written reasons are composed the moment they are due, so the 14 days need no timer: The main reason and the findings are already recorded. (source: "You must provide the statement within 14 days of the employee’s request")
- Missing qualifications follow the same warnings as capability: The source's steps before dismissal are stated for both. (source: "lack the necessary academic, professional or technical qualifications for the role")
- An illness case takes no suspension and no warnings, and goes from the review of the help given to the meeting: The source asks for help, a medical view and time there, not discipline. (source: "Dismissal is a last resort")
- Under one month of service the statutory notice is zero weeks: The source's scale starts at one month; the contract's notice still applies. (source: "one week for someone employed for between one month and 2 years")
- The one who is asked may stop the case by turning a form down; an employee who turns one down does not stop it: The source names no stopped case; the employee's silence must not block a fair procedure.
- The employee is asked about written reasons once the dismissal stands, for seven days; the reasons due unasked go out with the notice of dismissal: The appeal can then run from the day the employee is told. The source sets no time for asking; a later request is met outside the run. (source: "If an employee asks for a written statement")
- A late appeal can be made for seven more days: The owner allows a late appeal for a good reason without an outer limit; the case must be able to go on. (source: "gave the employee the chance to appeal")

## Out of scope

- Redundancy, fixed-term contracts and Northern Ireland: The source's first paragraph excludes them. (source: "Redundancy, fixed-term contracts and Northern Ireland are out of scope")
- Dismissal for a statutory restriction or some other substantial reason: The process is for conduct or capability only. (source: "There could be other fair reasons too – usually called ‘some other substantial reason’")
- Who can claim unfair dismissal, from when (2 years; 6 months from 1 January 2027) and who cannot: It decides a claim after the case closes; the fair procedure is the same for every employee. (source: "From 1 January 2027, most employees will be able to claim unfair dismissal after 6 months")
- Probation periods: An option at the start of employment, not a step of the case. (source: "There is no legal requirement to have a probation period")
- Constructive dismissal and resignation: The employee ends the employment there; this case is the employer's consideration of a dismissal. (source: "Constructive dismissal is when your employee leaves their job because you have done something serious to break their employment contract")
- Claims for wrongful or unfair dismissal, in a tribunal or a civil court: They follow the end of the case; the notice and the procedure that avoid them are modelled. (source: "When you break the terms of an employee’s contract in the dismissal process, it’s known as wrongful dismissal")
- What a tribunal may order: reinstatement, re-engagement, basic and compensatory awards: It follows the end of the case and is the tribunal's work. (source: "If a tribunal finds that you have unfairly dismissed your employee, you might be ordered to")
- The references and the licence: They say where the text comes from and ask for no work. (source: "Contains public sector information licensed under the")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 3844 lines of JSON; 1 process(es), 50 leaves (0 agent), 54 states with composites;
- library: 80 generated files, 23493 lines; 74 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% DismissalCase
sequenceDiagram
  participant DismissalCase as DismissalCase
  actor role_employer as employer
  actor role_employee as employee
  actor role_appeal_manager as appeal manager
  DismissalCase->>role_employer: OpenCase: asks openCase
  role_employer-->>DismissalCase: answers openCase
  DismissalCase->>role_employer: ConfirmRules: asks confirmRules
  role_employer-->>DismissalCase: answers confirmRules
  DismissalCase->>role_employer: SetRules: asks setRules
  role_employer-->>DismissalCase: answers setRules
  DismissalCase->>role_employer: Suspend: asks suspend
  role_employer-->>DismissalCase: answers suspend
  Note over DismissalCase: IllnessSupport
  DismissalCase->>role_employee: AskConsent: asks askConsent
  role_employee-->>DismissalCase: answers askConsent
  DismissalCase->>role_employer: RequestReport: asks requestReport
  role_employer-->>DismissalCase: answers requestReport
  DismissalCase->>role_employee: ReleaseReport: asks releaseReport
  role_employee-->>DismissalCase: answers releaseReport
  DismissalCase->>role_employer: PlanReturn: asks planReturn
  role_employer-->>DismissalCase: answers planReturn
  DismissalCase->>role_employer: ReviewReturn: asks reviewReturn
  role_employer-->>DismissalCase: answers reviewReturn
  Note over DismissalCase: again: ReleaseReport —reportReleased→ PlanReturn
  Note over DismissalCase: again: ReleaseReport —reportWithheld→ TellNoReport
  Note over DismissalCase: again: ReviewReturn —moreHelp→ PlanReturn
  DismissalCase->>role_employer: Investigate: asks investigate
  role_employer-->>DismissalCase: answers investigate
  DismissalCase->>role_employer: Adjust: asks adjust
  role_employer-->>DismissalCase: answers adjust
  DismissalCase->>role_employer: TalkInformally: asks talkInformally
  role_employer-->>DismissalCase: answers talkInformally
  Note over DismissalCase: Meeting
  DismissalCase->>role_employer: Invite: asks invite
  role_employer-->>DismissalCase: answers invite
  DismissalCase->>role_employee: Respond: asks respond
  role_employee-->>DismissalCase: answers respond
  DismissalCase->>role_employer: HoldMeeting: asks holdMeeting
  role_employer-->>DismissalCase: answers holdMeeting
  DismissalCase->>role_employer: Rearrange: asks rearrange
  role_employer-->>DismissalCase: answers rearrange
  Note over DismissalCase: again: Respond —noResponse→ HoldMeeting
  Note over DismissalCase: again: Respond —meetingDue→ HoldMeeting
  Note over DismissalCase: again: HoldMeeting —heldInAbsence→ ShareNotes
  Note over DismissalCase: again: Rearrange —rearranged→ HoldMeeting
  DismissalCase->>role_employer: DecideWarning: asks decideWarning
  role_employer-->>DismissalCase: answers decideWarning
  DismissalCase->>role_employer: DecideGross: asks decideGross
  role_employer-->>DismissalCase: answers decideGross
  DismissalCase->>role_employer: DecideDismissal: asks decideDismissal
  role_employer-->>DismissalCase: answers decideDismissal
  DismissalCase->>role_employer: Warn: asks warn
  role_employer-->>DismissalCase: answers warn
  DismissalCase->>role_employer: CheckReason: asks checkReason
  role_employer-->>DismissalCase: answers checkReason
  DismissalCase->>role_employer: SetTerms: asks setTerms
  role_employer-->>DismissalCase: answers setTerms
  DismissalCase->>role_employer: TakeAdvice: asks takeAdvice
  role_employer-->>DismissalCase: answers takeAdvice
  Note over DismissalCase: Appeal
  DismissalCase->>role_employee: OfferAppeal: asks offerAppeal
  role_employee-->>DismissalCase: answers offerAppeal
  DismissalCase->>role_appeal_manager: HearAppeal: asks hearAppeal (or employer)
  role_appeal_manager-->>DismissalCase: answers hearAppeal
  DismissalCase->>role_employee: OfferLateAppeal: asks offerLateAppeal
  role_employee-->>DismissalCase: answers offerLateAppeal
  DismissalCase->>role_appeal_manager: JudgeLateness: asks judgeLateness (or employer)
  role_appeal_manager-->>DismissalCase: answers judgeLateness
  DismissalCase->>role_appeal_manager: DecideAppeal: asks decideAppeal (or employer)
  role_appeal_manager-->>DismissalCase: answers decideAppeal
  Note over DismissalCase: again: JudgeLateness —lateAccepted→ HearAppeal
  DismissalCase->>role_employer: ReviewImprovement: asks reviewImprovement
  role_employer-->>DismissalCase: answers reviewImprovement
  DismissalCase->>role_employee: OfferReasons: asks offerReasons
  role_employee-->>DismissalCase: answers offerReasons
  DismissalCase->>role_employer: SettlePay: asks settlePay
  role_employer-->>DismissalCase: answers settlePay
  DismissalCase->>role_employer: ChooseReasons: asks chooseReasons
  role_employer-->>DismissalCase: answers chooseReasons
  Note over DismissalCase: again: SetRules —rulesSet→ RouteGround
  Note over DismissalCase: again: Suspend —suspendedUnpaid→ Investigate
  Note over DismissalCase: again: Suspend —suspendedFullPay→ Investigate
  Note over DismissalCase: again: Investigate —formalNeeded→ Adjust
  Note over DismissalCase: again: Adjust —adjusted→ Meeting
  Note over DismissalCase: again: TalkInformally —unresolved→ Adjust
  Note over DismissalCase: again: DecideGross —noticeChosen→ CheckReason
  Note over DismissalCase: again: DecideGross —warningChosen→ Warn
  Note over DismissalCase: again: DecideDismissal —noticeChosen→ CheckReason
  Note over DismissalCase: again: TakeAdvice —advised→ CheckReason
  Note over DismissalCase: again: Appeal —noLateAppeal→ RouteSanction
  Note over DismissalCase: again: Appeal —lateTimeOver→ RouteSanction
  Note over DismissalCase: again: Appeal —lateRefused→ RouteSanction
  Note over DismissalCase: again: Appeal —decisionUpheld→ RouteSanction
  Note over DismissalCase: again: SetNotice —contractNotice→ TellEmployee
  Note over DismissalCase: again: SetNotice —statutoryNotice→ TellEmployee
  Note over DismissalCase: again: RouteProtected —onRequest→ Appeal
  Note over DismissalCase: again: ReviewImprovement —notImproved→ Meeting
  Note over DismissalCase: again: OfferReasons —reasonsNotWanted→ AwaitNoticeEnd
  Note over DismissalCase: again: OfferReasons —noRequest→ AwaitNoticeEnd
  Note over DismissalCase: again: GiveReasonsUnasked —unaskedReasonsGiven→ Appeal
  Note over DismissalCase: again: GiveReasons —reasonsGiven→ AwaitNoticeEnd
  Note over DismissalCase: again: ChooseReasons —reasonsRefused→ AwaitNoticeEnd
  Note over DismissalCase: again: ChooseReasons —reasonsOffered→ GiveReasons
```

