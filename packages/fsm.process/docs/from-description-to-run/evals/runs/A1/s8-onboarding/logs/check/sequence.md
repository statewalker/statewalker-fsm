```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_People_Ops as People Ops
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  actor role_IT as IT
  actor role_Facilities as Facilities
  actor role_Payroll as Payroll
  participant Onboarding_agent as Onboarding agent
  actor role_Head_of_People as Head of People
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Onboarding->>role_hiring_manager: FillRequest: asks request (or People Ops)
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_hiring_manager: FillRequest: asks withdrawFillRequest (or People Ops)
  role_hiring_manager-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completion (or People Ops)
  role_hiring_manager-->>Onboarding: answers completion
  Onboarding->>role_hiring_manager: CompleteRequest: asks withdrawCompleteRequest (or People Ops)
  role_hiring_manager-->>Onboarding: answers withdrawCompleteRequest
  Onboarding->>role_People_Ops: Prepare: asks withdrawPrepare
  role_People_Ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmations/*.txt
  Shared-->>Onboarding: Prepare reads confirmations/facilities.txt
  Shared-->>Onboarding: Prepare reads confirmations/it.txt
  Shared-->>Onboarding: Prepare reads confirmations/payroll.txt
  Shared-->>Onboarding: Prepare reads preparation/it.txt
  Shared-->>Onboarding: Prepare reads preparation/payroll.txt
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+TeamPreparation: Prepare spawns TeamPreparation (team, newHire, hireRole, hireTeam, startDate, laptop, contract)
      TeamPreparation->>role_IT: OrderLaptop: asks laptopOrder
      role_IT-->>TeamPreparation: answers laptopOrder
      TeamPreparation->>Shared: OrderLaptop writes preparation/*.txt
      TeamPreparation->>role_Facilities: PrepareDesk: asks deskSetup
      role_Facilities-->>TeamPreparation: answers deskSetup
      TeamPreparation->>Shared: Confirm writes confirmations/*.txt
      TeamPreparation->>role_hiring_manager: ChooseModel: asks modelChoice
      role_hiring_manager-->>TeamPreparation: answers modelChoice
      TeamPreparation->>role_Payroll: RegisterContract: asks registration
      role_Payroll-->>TeamPreparation: answers registration
      TeamPreparation->>Shared: RegisterContract writes preparation/*.txt
      TeamPreparation->>role_People_Ops: AskContract: asks contractFile
      role_People_Ops-->>TeamPreparation: answers contractFile
      Note over TeamPreparation: again: PrepareDesk —deskReady→ Confirm
      Note over TeamPreparation: again: ChooseModel —switched→ OrderLaptop
      Note over TeamPreparation: again: RegisterContract —registered→ Confirm
      Note over TeamPreparation: again: AskContract —contractGiven→ RegisterContract
      Note over TeamPreparation: again: AwaitRetry —retryDue→ OrderLaptop
    TeamPreparation-->>-Onboarding: unconfirmed | confirmed (Prepare joins)
  end
  Onboarding->>role_People_Ops: WriteEmail: asks withdrawWriteEmail
  role_People_Ops-->>Onboarding: answers withdrawWriteEmail
  Onboarding->>Onboarding_agent: WriteEmail (welcome-email.md, deskNumber, firstWeekSchedule, hireRole, hireTeam, managerComment, newHire, receptionContact, startDate, startTime)
  Onboarding_agent-->>Onboarding: welcome-email.md, WriteEmail_rounds, cancelCause, cancelReason
  Onboarding->>role_Head_of_People: Escalate: asks escalation (or People Ops)
  role_Head_of_People-->>Onboarding: answers escalation
  Onboarding->>role_Head_of_People: Escalate: asks withdrawEscalate (or People Ops)
  role_Head_of_People-->>Onboarding: answers withdrawEscalate
  Shared-->>Onboarding: Escalate reads confirmations/*.txt
  Onboarding->>role_hiring_manager: ReviewEmail: asks emailReview (or People Ops)
  role_hiring_manager-->>Onboarding: answers emailReview
  Onboarding->>role_hiring_manager: ReviewEmail: asks withdrawReviewEmail (or People Ops)
  role_hiring_manager-->>Onboarding: answers withdrawReviewEmail
  Onboarding->>role_People_Ops: HoldEmail: asks withdrawHoldEmail
  role_People_Ops-->>Onboarding: answers withdrawHoldEmail
  Onboarding->>role_People_Ops: AwaitDayOne: asks withdrawAwaitDayOne
  role_People_Ops-->>Onboarding: answers withdrawAwaitDayOne
  Onboarding->>role_buddy: MeetNewHire: asks buddyMeeting
  role_buddy-->>Onboarding: answers buddyMeeting
  Onboarding->>role_People_Ops: AssignBuddy: asks buddyChoice
  role_People_Ops-->>Onboarding: answers buddyChoice
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_People_Ops: FollowUp: asks followUpTalk (or new hire)
  role_People_Ops-->>Onboarding: answers followUpTalk
  Note over Onboarding: again: FillRequest —withdrawn→ Cancel
  Note over Onboarding: again: CompleteRequest —submitted→ CheckRequest
  Note over Onboarding: again: CompleteRequest —notRequested→ Cancel
  Note over Onboarding: again: CompleteRequest —withdrawn→ Cancel
  Note over Onboarding: again: Prepare —escalated→ Escalate
  Note over Onboarding: again: Prepare —withdrawn→ Cancel
  Note over Onboarding: again: WriteEmail —withdrawn→ Cancel
  Note over Onboarding: again: Escalate —moved→ CountDays
  Note over Onboarding: again: Escalate —notMoved→ Cancel
  Note over Onboarding: again: Escalate —withdrawn→ Cancel
  Note over Onboarding: again: ReviewEmail —approved→ HoldEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Note over Onboarding: again: ReviewEmail —reviewDeclined→ HoldEmail
  Note over Onboarding: again: ReviewEmail —withdrawn→ Cancel
  Note over Onboarding: again: HoldEmail —withdrawn→ Cancel
  Note over Onboarding: again: AwaitDayOne —withdrawn→ Cancel
  Note over Onboarding: again: MeetNewHire —notMet→ AwaitWeekEnd
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: again: AssignBuddy —noBuddy→ AwaitWeekEnd
  Note over Onboarding: again: CheckRating —satisfied→ Close
  Note over Onboarding: again: FollowUp —held→ Close
  Note over Onboarding: again: FollowUp —notHeld→ Close
```
