%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant Preparation as Preparation
  Onboarding->>Person: CompleteRequest: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: CompleteRequest: asks withdrawRequest
  Person-->>Onboarding: answers withdrawRequest
  Shared-->>Onboarding: PrepareStart reads facilities/confirmed.txt
  Shared-->>Onboarding: PrepareStart reads watch/start-date.txt
  loop each item of constants.parts
    Onboarding->>+Preparation: PrepareStart spawns Preparation (part, newHire, role, team, startDate, laptop, contractFile, publicHolidays, utcOffset, headOfPeopleEmail, testStepMs)
      Preparation->>Person: SetUpEquipment: asks confirmation
      Person-->>Preparation: answers confirmation
      Preparation->>Person: PrepareBadgeAndDesk: asks confirmation
      Person-->>Preparation: answers confirmation
      Preparation->>Shared: SetDeadline writes */start-date.txt
      Preparation->>Shared: RecordConfirmation writes */confirmed.txt
      Preparation->>Person: ChooseLaptop: asks laptopChoice
      Person-->>Preparation: answers laptopChoice
      Preparation->>Person: RegisterContract: asks confirmation
      Person-->>Preparation: answers confirmation
      Preparation->>Person: ProvideContract: asks contract
      Person-->>Preparation: answers contract
      Preparation->>Person: WaitConfirmationDeadline: asks withdrawPreparation
      Person-->>Preparation: answers withdrawPreparation
      Shared-->>Preparation: WaitConfirmationDeadline reads facilities/confirmed.txt
      Shared-->>Preparation: WaitConfirmationDeadline reads it/confirmed.txt
      Shared-->>Preparation: WaitConfirmationDeadline reads payroll/confirmed.txt
      Preparation->>Person: DecideEscalation: asks escalation
      Person-->>Preparation: answers escalation
      Preparation->>Person: DecideEscalation: asks withdrawEscalation
      Person-->>Preparation: answers withdrawEscalation
      Shared-->>Preparation: DecideEscalation reads facilities/confirmed.txt
      Shared-->>Preparation: DecideEscalation reads it/confirmed.txt
      Shared-->>Preparation: DecideEscalation reads payroll/confirmed.txt
      Preparation->>Shared: TellEscalationLapsed writes outbox/*-escalation-lapsed.md
      Note over Preparation: again: PrepareBadgeAndDesk —confirmed→ RecordConfirmation
      Note over Preparation: again: ChooseLaptop —otherModelPicked→ SetUpEquipment
      Note over Preparation: again: RegisterContract —confirmed→ RecordConfirmation
      Note over Preparation: again: ProvideContract —provided→ CheckContract
      Note over Preparation: again: DecideEscalation —startDateMoved→ SetDeadline
      Note over Preparation: again: WaitNextWorkingDay —nextWorkingDay→ SetUpEquipment
    Preparation-->>-Onboarding: confirmed | allConfirmed | offerWithdrawn | cancelledByHead (PrepareStart joins)
  end
  Onboarding->>Shared: SendCancellationNotices writes outbox/cancellation.md
  Onboarding->>Shared: SendCancellationNotices writes outbox/cancellation-new-hire.md
  Onboarding->>Person: WriteWelcomeEmail: asks welcome
  Person-->>Onboarding: answers welcome
  Onboarding->>Person: WriteWelcomeEmail: asks withdrawWriting
  Person-->>Onboarding: answers withdrawWriting
  Onboarding->>Person: ReviewWelcomeEmail: asks review
  Person-->>Onboarding: answers review
  Onboarding->>Person: ReviewWelcomeEmail: asks withdrawReview
  Person-->>Onboarding: answers withdrawReview
  Onboarding->>Person: WaitSendDate: asks withdrawSending
  Person-->>Onboarding: answers withdrawSending
  Onboarding->>Shared: SendWelcomeEmail writes outbox/welcome-email.md
  Onboarding->>Shared: SendWelcomeEmail writes outbox/welcome-unapproved.md
  Onboarding->>Person: WaitDayOne: asks withdrawBeforeDayOne
  Person-->>Onboarding: answers withdrawBeforeDayOne
  Onboarding->>Person: AssignBuddy: asks buddyChoice
  Person-->>Onboarding: answers buddyChoice
  Onboarding->>Person: AssignBuddy: asks withdrawBuddy
  Person-->>Onboarding: answers withdrawBuddy
  Onboarding->>Person: MeetNewHire: asks meeting
  Person-->>Onboarding: answers meeting
  Onboarding->>Person: AnswerSurvey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: HoldFollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: PrepareStart —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: PrepareStart —cancelledByHead→ SendCancellationNotices
  Note over Onboarding: again: WriteWelcomeEmail —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: ReviewWelcomeEmail —approved→ WaitSendDate
  Note over Onboarding: again: ReviewWelcomeEmail —changesRequested→ WriteWelcomeEmail
  Note over Onboarding: again: ReviewWelcomeEmail —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: WaitSendDate —sendDateReached→ SendWelcomeEmail
  Note over Onboarding: again: WaitSendDate —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: WaitDayOne —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: AssignBuddy —assigned→ WaitDayOne
  Note over Onboarding: again: AssignBuddy —offerWithdrawn→ SendCancellationNotices
