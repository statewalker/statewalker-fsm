```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_People_Ops as People Ops
  participant Shared as Run's shared data
  actor role_IT as IT
  actor role_Facilities as Facilities
  actor role_Payroll as Payroll
  participant TeamTask as TeamTask
  actor role_Head_of_People as Head of People
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: BeforeStart
  Onboarding->>role_hiring_manager: Request: asks request (or People Ops)
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_hiring_manager: Request: asks withdrawRequest (or People Ops)
  role_hiring_manager-->>Onboarding: answers withdrawRequest
  Shared-->>Onboarding: PlanDates reads confirmations/*.txt
  Onboarding->>role_IT: Prepare: asks withdrawPrepare (or Facilities, Payroll, People Ops)
  role_IT-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmations/*.txt
  Shared-->>Onboarding: Prepare reads progress/it.txt
  Shared-->>Onboarding: Prepare reads progress/payroll.txt
  loop each item of constants.teams
    Onboarding->>+TeamTask: Prepare spawns TeamTask (owner, hire, role, team, startDate, laptop, contract)
      Note over TeamTask: Equipment
      TeamTask->>role_IT: OrderLaptop: asks order
      role_IT-->>TeamTask: answers order
      TeamTask->>Shared: OrderLaptop writes progress/*.txt
      TeamTask->>role_hiring_manager: ChooseLaptop: asks stock
      role_hiring_manager-->>TeamTask: answers stock
      Note over TeamTask: again: ChooseLaptop —otherModel→ OrderLaptop
      Note over TeamTask: again: AwaitStock —retry→ OrderLaptop
      TeamTask->>role_Facilities: PrepareDesk: asks desk
      role_Facilities-->>TeamTask: answers desk
      Note over TeamTask: ContractRegistration
      TeamTask->>role_Payroll: RegisterContract: asks register
      role_Payroll-->>TeamTask: answers register
      TeamTask->>Shared: RegisterContract writes progress/*.txt
      TeamTask->>role_People_Ops: AskContract: asks contract
      role_People_Ops-->>TeamTask: answers contract
      Note over TeamTask: again: AskContract —attached→ RegisterContract
      TeamTask->>Shared: Publish writes confirmations/*.txt
      Note over TeamTask: again: PrepareDesk —deskReady→ Publish
      Note over TeamTask: again: ContractRegistration —registered→ Publish
    TeamTask-->>-Onboarding: unconfirmed | confirmed (Prepare joins)
  end
  Note over Onboarding: Welcome
  Onboarding->>role_People_Ops: WriteWelcome: asks welcome
  role_People_Ops-->>Onboarding: answers welcome
  Onboarding->>role_People_Ops: WriteWelcome: asks withdrawWriteWelcome
  role_People_Ops-->>Onboarding: answers withdrawWriteWelcome
  Shared-->>Onboarding: WriteWelcome reads confirmations/facilities.txt
  Shared-->>Onboarding: ComposeWelcome reads confirmations/facilities.txt
  Onboarding->>role_hiring_manager: ReviewWelcome: asks review (or People Ops)
  role_hiring_manager-->>Onboarding: answers review
  Onboarding->>role_hiring_manager: ReviewWelcome: asks withdrawReviewWelcome (or People Ops)
  role_hiring_manager-->>Onboarding: answers withdrawReviewWelcome
  Onboarding->>role_People_Ops: AwaitSendDay: asks withdrawAwaitSendDay
  role_People_Ops-->>Onboarding: answers withdrawAwaitSendDay
  Onboarding->>role_People_Ops: SendWelcome: asks send (or hiring manager)
  role_People_Ops-->>Onboarding: answers send
  Onboarding->>role_People_Ops: SendWelcome: asks withdrawSendWelcome (or hiring manager)
  role_People_Ops-->>Onboarding: answers withdrawSendWelcome
  Note over Onboarding: again: ReviewWelcome —acceptedAsIs→ AwaitSendDay
  Note over Onboarding: again: ReviewWelcome —changesAsked→ WriteWelcome
  Note over Onboarding: again: ReviewWelcome —notReviewed→ AwaitSendDay
  Onboarding->>role_Head_of_People: DecideStart: asks decide (or People Ops)
  role_Head_of_People-->>Onboarding: answers decide
  Onboarding->>role_Head_of_People: DecideStart: asks withdrawDecideStart (or People Ops)
  role_Head_of_People-->>Onboarding: answers withdrawDecideStart
  Shared-->>Onboarding: DecideStart reads confirmations/*.txt
  Onboarding->>role_People_Ops: AwaitDayOne: asks withdrawAwaitDayOne
  role_People_Ops-->>Onboarding: answers withdrawAwaitDayOne
  Note over Onboarding: again: CheckRequest —requestIncomplete→ Request
  Note over Onboarding: again: Prepare —late→ DecideStart
  Note over Onboarding: again: DecideStart —dateMoved→ PlanDates
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetHire: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_People_Ops: AssignBuddy: asks buddy
  role_People_Ops-->>Onboarding: answers buddy
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_People_Ops: FollowUp: asks followUp (or new hire)
  role_People_Ops-->>Onboarding: answers followUp
  Note over Onboarding: again: MeetHire —notMet→ AwaitWeekEnd
  Note over Onboarding: again: AssignBuddy —buddyAssigned→ MeetHire
  Note over Onboarding: again: AssignBuddy —unassigned→ AwaitWeekEnd
  Note over Onboarding: again: BeforeStart —calledOff→ Cancel
  Note over Onboarding: again: BeforeStart —dropped→ Cancel
```
