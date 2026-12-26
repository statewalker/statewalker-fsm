```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_People_Ops as People Ops
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor role_IT as IT
  actor role_Facilities as Facilities
  actor role_Head_of_People as Head of People
  actor role_Payroll as Payroll
  participant Onboarding_agent as Onboarding agent
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: BeforeStart
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_People_Ops: Prepare: asks withdrawPrepare
  role_People_Ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads preparation/deadline.txt
  Shared-->>Onboarding: Prepare reads preparation/facilities.txt
  Shared-->>Onboarding: Prepare reads preparation/it.txt
  loop each item of ["it", "facilities", "payroll", "deadline"]
    Onboarding->>+Preparation: Prepare spawns Preparation (kind, name, role, team, startDate, laptop, contract)
      Note over Preparation: Laptop
      Preparation->>role_IT: OrderLaptop: asks laptop
      role_IT-->>Preparation: answers laptop
      Preparation->>role_hiring_manager: ChooseLaptop: asks model
      role_hiring_manager-->>Preparation: answers model
      Note over Preparation: again: ChooseLaptop —otherModel→ OrderLaptop
      Note over Preparation: again: WaitForStock —nextWorkingDay→ OrderLaptop
      Preparation->>role_Facilities: PrepareDesk: asks desk
      role_Facilities-->>Preparation: answers desk
      Note over Preparation: Deadline
      Preparation->>Shared: PlanDeadline writes preparation/*.txt
      Preparation->>role_Head_of_People: Escalate: asks escalation
      role_Head_of_People-->>Preparation: answers escalation
      Shared-->>Preparation: Escalate reads preparation/*.txt
      Note over Preparation: again: Escalate —moved→ PlanDeadline
      Preparation->>Shared: Publish writes preparation/*.txt
      Preparation->>role_Payroll: RegisterContract: asks registration
      role_Payroll-->>Preparation: answers registration
      Preparation->>role_People_Ops: AskContract: asks contractFile
      role_People_Ops-->>Preparation: answers contractFile
      Note over Preparation: again: PrepareDesk —deskConfirmed→ Publish
      Note over Preparation: again: RegisterContract —contractRegistered→ Publish
      Note over Preparation: again: AskContract —provided→ RegisterContract
    Preparation-->>-Onboarding: confirmed | cancelled (Prepare joins)
  end
  Note over Onboarding: Welcome
  Onboarding->>role_People_Ops: ArrivalDetails: asks arrival
  role_People_Ops-->>Onboarding: answers arrival
  Onboarding->>Onboarding_agent: WriteEmail (welcome-email.md, arrival, deskNumber, notes, request, startDate)
  Onboarding_agent-->>Onboarding: welcome-email.md, WriteEmail_rounds
  Onboarding->>role_hiring_manager: ReviewEmail: asks review
  role_hiring_manager-->>Onboarding: answers review
  Onboarding->>role_People_Ops: ReviewEmail: asks withdrawReview
  role_People_Ops-->>Onboarding: answers withdrawReview
  Note over Onboarding: again: ReviewEmail —changesRequested→ WriteEmail
  Onboarding->>role_People_Ops: HoldEmail: asks withdrawHold
  role_People_Ops-->>Onboarding: answers withdrawHold
  Onboarding->>role_People_Ops: SendEmail: asks send
  role_People_Ops-->>Onboarding: answers send
  Onboarding->>role_People_Ops: WaitDayOne: asks withdrawDayOne
  role_People_Ops-->>Onboarding: answers withdrawDayOne
  Note over Onboarding: again: CheckRequest —returned→ Request
  Note over Onboarding: again: Welcome —acceptedAsIs→ HoldEmail
  Note over Onboarding: again: Welcome —notReviewed→ HoldEmail
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetNewHire: asks meeting
  role_buddy-->>Onboarding: answers meeting
  Onboarding->>role_People_Ops: AssignBuddy: asks assign
  role_People_Ops-->>Onboarding: answers assign
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_People_Ops: FollowUp: asks followUp
  role_People_Ops-->>Onboarding: answers followUp
  Note over Onboarding: again: MeetNewHire —notMet→ WaitWeekEnd
  Note over Onboarding: again: AssignBuddy —buddyAssigned→ MeetNewHire
  Note over Onboarding: again: AssignBuddy —noBuddy→ WaitWeekEnd
```
