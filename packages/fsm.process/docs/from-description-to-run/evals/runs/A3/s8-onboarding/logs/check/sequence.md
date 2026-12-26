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
  Onboarding->>role_hiring_manager: FillRequest: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_People_Ops: Prepare: asks withdrawPrepare
  role_People_Ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads choices/it.txt
  Shared-->>Onboarding: Prepare reads choices/payroll.txt
  Shared-->>Onboarding: Prepare reads teams/*.txt
  Shared-->>Onboarding: Prepare reads teams/facilities.txt
  Shared-->>Onboarding: Prepare reads teams/it.txt
  Shared-->>Onboarding: Prepare reads teams/payroll.txt
  loop each item of constants.teams
    Onboarding->>+TeamPreparation: Prepare spawns TeamPreparation (team, newHire, role, hiringTeam, startDate, laptop, contract)
      TeamPreparation->>role_IT: OrderLaptop: asks order
      role_IT-->>TeamPreparation: answers order
      TeamPreparation->>Shared: OrderLaptop writes choices/*.txt
      TeamPreparation->>role_Facilities: PrepareDesk: asks desk
      role_Facilities-->>TeamPreparation: answers desk
      TeamPreparation->>Shared: Publish writes teams/*.txt
      TeamPreparation->>role_hiring_manager: PickLaptop: asks laptop
      role_hiring_manager-->>TeamPreparation: answers laptop
      TeamPreparation->>role_Payroll: RegisterContract: asks register
      role_Payroll-->>TeamPreparation: answers register
      TeamPreparation->>Shared: RegisterContract writes choices/*.txt
      TeamPreparation->>role_People_Ops: RequestContract: asks contract
      role_People_Ops-->>TeamPreparation: answers contract
      Note over TeamPreparation: again: PrepareDesk —deskReady→ Publish
      Note over TeamPreparation: again: PickLaptop —otherModel→ OrderLaptop
      Note over TeamPreparation: again: PickLaptop —noChoice→ AwaitNextDay
      Note over TeamPreparation: again: RegisterContract —registered→ Publish
      Note over TeamPreparation: again: RequestContract —contractGiven→ RegisterContract
      Note over TeamPreparation: again: AwaitNextDay —nextDay→ OrderLaptop
    TeamPreparation-->>-Onboarding: notConfirmed | confirmed (Prepare joins)
  end
  Note over Onboarding: Welcome
  Onboarding->>role_People_Ops: GiveFacts: asks facts
  role_People_Ops-->>Onboarding: answers facts
  Onboarding->>Onboarding_agent: WriteEmail (welcome-email.md, comment, deskNumber, facts, request, startDate)
  Onboarding_agent-->>Onboarding: welcome-email.md, WriteEmail_rounds, emailReception, emailStartTime
  Onboarding->>role_hiring_manager: ReviewEmail: asks review
  role_hiring_manager-->>Onboarding: answers review
  Onboarding->>role_People_Ops: ReviewEmail: asks withdrawReview
  role_People_Ops-->>Onboarding: answers withdrawReview
  Onboarding->>role_People_Ops: AwaitSendDate: asks withdrawSend
  role_People_Ops-->>Onboarding: answers withdrawSend
  Onboarding->>role_People_Ops: SendEmail: asks send
  role_People_Ops-->>Onboarding: answers send
  Note over Onboarding: again: ReviewEmail —approved→ AwaitSendDate
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Note over Onboarding: again: ReviewEmail —reviewDeclined→ AwaitSendDate
  Note over Onboarding: again: ReviewEmail —due→ AwaitSendDate
  Onboarding->>role_Head_of_People: Escalate: asks head
  role_Head_of_People-->>Onboarding: answers head
  Onboarding->>role_People_Ops: Escalate: asks withdrawEscalate
  role_People_Ops-->>Onboarding: answers withdrawEscalate
  Shared-->>Onboarding: Escalate reads teams/*.txt
  Onboarding->>role_People_Ops: AwaitDayOne: asks withdrawDayOne
  role_People_Ops-->>Onboarding: answers withdrawDayOne
  Onboarding->>role_People_Ops: AssignBuddy: asks buddy
  role_People_Ops-->>Onboarding: answers buddy
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetNewHire: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_People_Ops: FollowUp: asks followUp
  role_People_Ops-->>Onboarding: answers followUp
  Note over Onboarding: again: MeetNewHire —notMet→ AwaitWeekEnd
  Note over Onboarding: again: CheckRequest —incomplete→ FillRequest
  Note over Onboarding: again: Prepare —late→ Escalate
  Note over Onboarding: again: Prepare —withdrawn→ Cancel
  Note over Onboarding: again: Welcome —withdrawn→ Cancel
  Note over Onboarding: again: Escalate —moved→ CheckRequest
  Note over Onboarding: again: Escalate —headCancelled→ Cancel
  Note over Onboarding: again: Escalate —withdrawn→ Cancel
  Note over Onboarding: again: AwaitDayOne —withdrawn→ Cancel
  Note over Onboarding: again: AssignBuddy —assigned→ AwaitDayOne
  Note over Onboarding: again: AssignBuddy —withdrawn→ Cancel
```
