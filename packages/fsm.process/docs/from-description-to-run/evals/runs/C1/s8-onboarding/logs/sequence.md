%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor Person
  participant PreparationLine as PreparationLine
  Shared-->>Onboarding: BeforeDayOne reads tracks/preparation/day-one.json
  Shared-->>Onboarding: BeforeDayOne reads tracks/preparation/request.json
  loop each item of ["preparation", "offer"]
    Onboarding->>+Preparation: BeforeDayOne spawns Preparation (track)
      Preparation->>Person: WatchOffer: asks withdraw
      Person-->>Preparation: answers withdraw
      Preparation->>Person: FillRequest: asks request
      Person-->>Preparation: answers request
      Shared-->>Preparation: PrepareStart reads lines/facilities.json
      Shared-->>Preparation: PrepareStart reads lines/startDate.json
      Preparation->>Shared: PrepareStart writes tracks/*/request.json
      loop each item of ["it", "facilities", "payroll", "startDate"]
        Preparation->>+PreparationLine: PrepareStart spawns PreparationLine (line, newHireName, role, team, startDate, laptop, contractFile)
          PreparationLine->>Person: EquipNewHire: asks equip
          Person-->>PreparationLine: answers equip
          Shared-->>PreparationLine: EquipNewHire reads lines/startDate.json
          PreparationLine->>Person: PrepareBadgeAndDesk: asks desk
          Person-->>PreparationLine: answers desk
          Shared-->>PreparationLine: PrepareBadgeAndDesk reads lines/startDate.json
          PreparationLine->>Shared: WaitForConfirmationDeadline writes lines/*.json
          PreparationLine->>Shared: RecordConfirmation writes lines/*.json
          PreparationLine->>Person: ChooseLaptop: asks stock
          Person-->>PreparationLine: answers stock
          PreparationLine->>Person: RegisterContract: asks register
          Person-->>PreparationLine: answers register
          Shared-->>PreparationLine: RegisterContract reads lines/startDate.json
          PreparationLine->>Person: ProvideContract: asks contract
          Person-->>PreparationLine: answers contract
          PreparationLine->>Person: DecideEscalation: asks escalation
          Person-->>PreparationLine: answers escalation
          Shared-->>PreparationLine: DecideEscalation reads lines/*.json
          PreparationLine->>Shared: DecideEscalation writes lines/*.json
          Note over PreparationLine: again: PrepareBadgeAndDesk —deskReady→ RecordConfirmation
          Note over PreparationLine: again: ChooseLaptop —otherPicked→ EquipNewHire
          Note over PreparationLine: again: ChooseLaptop —declined→ PlanRetry
          Note over PreparationLine: again: RegisterContract —registered→ RecordConfirmation
          Note over PreparationLine: again: ProvideContract —provided→ RegisterContract
          Note over PreparationLine: again: DecideEscalation —dateMoved→ WaitForConfirmationDeadline
          Note over PreparationLine: again: WaitForStock —nextWorkingDay→ EquipNewHire
        PreparationLine-->>-Preparation: confirmed | headCancelled (PrepareStart joins)
      end
      Preparation->>Shared: CloseEscalation writes outbox/*/escalation-closed.md
      Preparation->>Person: WriteWelcomeEmail: asks welcome
      Person-->>Preparation: answers welcome
      Preparation->>Person: ReviewWelcomeEmail: asks review
      Person-->>Preparation: answers review
      Preparation->>Shared: SendWelcomeEmail writes outbox/*/welcome-email.md
      Preparation->>Shared: SendWelcomeEmail writes outbox/*/sent-without-approval.md
      Preparation->>Shared: WaitForDayOne writes tracks/*/day-one.json
      Preparation->>Person: AssignBuddy: asks assignBuddy
      Person-->>Preparation: answers assignBuddy
      Note over Preparation: again: CheckRequest —returned→ FillRequest
      Note over Preparation: again: CloseEscalation —closed→ WriteWelcomeEmail
      Note over Preparation: again: ReviewWelcomeEmail —approved→ WaitForSendDate
      Note over Preparation: again: ReviewWelcomeEmail —changesRequested→ WriteWelcomeEmail
      Note over Preparation: again: ReviewWelcomeEmail —sendDateReached→ SendWelcomeEmail
      Note over Preparation: again: AssignBuddy —assigned→ WaitForDayOne
    Preparation-->>-Onboarding: offerWithdrawn | abandoned | headCancelled | dayOne (BeforeDayOne joins)
  end
  Onboarding->>Person: MeetNewHire: asks meet
  Person-->>Onboarding: answers meet
  Onboarding->>Shared: TellTeamsCancelled writes outbox/cancellation.md
  Onboarding->>Person: ReplaceBuddy: asks replaceBuddy
  Person-->>Onboarding: answers replaceBuddy
  Onboarding->>Person: AnswerSurvey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: HoldFollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: BeforeDayOne —offerWithdrawn→ TellTeamsCancelled
  Note over Onboarding: again: ReplaceBuddy —replaced→ MeetNewHire
