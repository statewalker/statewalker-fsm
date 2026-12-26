%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant ArrivalWork as ArrivalWork
  participant ITWork as ITWork
  participant FacilitiesWork as FacilitiesWork
  participant PayrollWork as PayrollWork
  Note over Onboarding: Requesting
  Onboarding->>Person: RequestOnboarding: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: RequestOnboarding: asks withdrawRequest
  Person-->>Onboarding: answers withdrawRequest
  Note over Onboarding: again: CheckRequest —returned→ RequestOnboarding
  Shared-->>Onboarding: PrepareArrival reads watch/deadline.json
  Shared-->>Onboarding: PrepareArrival reads work/desk-facilities.json
  loop each item of ["it", "facilities", "payroll", "deadline", "offer"]
    Onboarding->>+ArrivalWork: PrepareArrival spawns ArrivalWork (line, newHire, role, team, startDate, laptop, contract, confirmationLeadDays, laptopRetryDays, rehearsalDayMs)
      loop each item of [params.line]
        ArrivalWork->>+ITWork: RunIT spawns ITWork (line, newHire, role, team, startDate, laptop, laptopRetryDays, rehearsalDayMs)
          ITWork->>Person: OrderLaptopAndAccounts: asks itResult
          Person-->>ITWork: answers itResult
          ITWork->>Shared: PublishLaptop writes work/laptop-*.json
          ITWork->>Person: ChooseLaptop: asks laptopChoice
          Person-->>ITWork: answers laptopChoice
          Note over ITWork: again: ChooseLaptop —otherModelPicked→ OrderLaptopAndAccounts
          Note over ITWork: again: WaitForStock —nextWorkingDay→ OrderLaptopAndAccounts
        ITWork-->>-ArrivalWork: confirmed (RunIT joins)
      end
      loop each item of [params.line]
        ArrivalWork->>+FacilitiesWork: RunFacilities spawns FacilitiesWork (line, newHire, role, team, startDate)
          FacilitiesWork->>Person: PrepareBadgeAndDesk: asks desk
          Person-->>FacilitiesWork: answers desk
          FacilitiesWork->>Shared: PublishDesk writes work/desk-*.json
        FacilitiesWork-->>-ArrivalWork: confirmed (RunFacilities joins)
      end
      loop each item of [params.line]
        ArrivalWork->>+PayrollWork: RunPayroll spawns PayrollWork (line, newHire, role, team, startDate, contract)
          PayrollWork->>Person: RegisterContract: asks registration
          Person-->>PayrollWork: answers registration
          PayrollWork->>Person: ProvideContract: asks contract
          Person-->>PayrollWork: answers contract
          PayrollWork->>Shared: PublishContract writes work/contract-*.json
          Note over PayrollWork: again: ProvideContract —provided→ RegisterContract
        PayrollWork-->>-ArrivalWork: confirmed (RunPayroll joins)
      end
      Note over ArrivalWork: DeadlineWatch
      ArrivalWork->>Shared: SetDeadline writes watch/*.json
      ArrivalWork->>Person: DecideEscalation: asks escalation
      Person-->>ArrivalWork: answers escalation
      Shared-->>ArrivalWork: DecideEscalation reads work/contract-payroll.json
      Shared-->>ArrivalWork: DecideEscalation reads work/desk-facilities.json
      Shared-->>ArrivalWork: DecideEscalation reads work/laptop-it.json
      ArrivalWork->>Shared: DecideEscalation writes watch/*.json
      Note over ArrivalWork: again: DecideEscalation —dateMoved→ SetDeadline
      ArrivalWork->>Person: WatchOffer: asks withdrawPreparation
      Person-->>ArrivalWork: answers withdrawPreparation
    ArrivalWork-->>-Onboarding: confirmed | cancelled | withdrawn (PrepareArrival joins)
  end
  Shared-->>Onboarding: CancelOnboarding reads work/desk-facilities.json
  Shared-->>Onboarding: CancelOnboarding reads work/laptop-it.json
  Note over Onboarding: Welcoming
  Onboarding->>Person: WriteWelcomeEmail: asks email
  Person-->>Onboarding: answers email
  Onboarding->>Person: WriteWelcomeEmail: asks withdrawWrite
  Person-->>Onboarding: answers withdrawWrite
  Onboarding->>Person: ReviewWelcomeEmail: asks review
  Person-->>Onboarding: answers review
  Onboarding->>Person: ReviewWelcomeEmail: asks withdrawReview
  Person-->>Onboarding: answers withdrawReview
  Onboarding->>Person: WaitForSendDay: asks withdrawSend
  Person-->>Onboarding: answers withdrawSend
  Onboarding->>Person: ReviseWelcomeEmail: asks revision
  Person-->>Onboarding: answers revision
  Onboarding->>Person: ReviseWelcomeEmail: asks withdrawRevise
  Person-->>Onboarding: answers withdrawRevise
  Note over Onboarding: again: ReviewWelcomeEmail —sendDayReached→ WaitForSendDay
  Note over Onboarding: again: ReviseWelcomeEmail —revised→ ReviewWelcomeEmail
  Note over Onboarding: again: ReviseWelcomeEmail —roundsUsed→ WaitForSendDay
  Note over Onboarding: again: ReviseWelcomeEmail —sendDayReached→ WaitForSendDay
  Onboarding->>Person: WaitForDayOne: asks withdrawDayOne
  Person-->>Onboarding: answers withdrawDayOne
  Note over Onboarding: FirstWeek
  Onboarding->>Person: MeetNewHire: asks meeting
  Person-->>Onboarding: answers meeting
  Onboarding->>Person: AssignBuddy: asks assign
  Person-->>Onboarding: answers assign
  Onboarding->>Person: AnswerSurvey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: HoldFollowUp: asks conversation
  Person-->>Onboarding: answers conversation
  Note over Onboarding: again: MeetNewHire —buddyUnavailable→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: again: Requesting —declined→ CancelOnboarding
  Note over Onboarding: again: PrepareArrival —headCancelled→ CancelOnboarding
  Note over Onboarding: again: PrepareArrival —offerWithdrawn→ CancelOnboarding
  Note over Onboarding: again: Welcoming —offerWithdrawn→ CancelOnboarding
  Note over Onboarding: again: WaitForDayOne —offerWithdrawn→ CancelOnboarding
