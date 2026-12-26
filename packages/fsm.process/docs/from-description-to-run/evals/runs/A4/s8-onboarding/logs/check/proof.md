# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Onboarding (root)

- `cancelled`: Request:cancelled ✓
- `failed` (no route to it walks with the data: the shortest breaks at CheckRequest:accepted; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Request:submitted ✓ → CheckRequest:accepted ✓ → Prepare:allConfirmed ✓ → PlanDates:planned ✓ → ArrivalDetails:detailed ✓ → WriteEmail:failed engine
- `checkFailed` (no route to it walks with the data: the shortest breaks at CheckRequest:accepted; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Request:submitted ✓ → CheckRequest:accepted ✓ → Prepare:allConfirmed ✓ → PlanDates:planned ✓ → ArrivalDetails:detailed ✓ → WriteEmail:revise engine → WriteEmail:revise engine → WriteEmail:checkFailed engine
- `incomplete` (no route to it walks with the data: the shortest breaks at CheckRequest:accepted; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Request:submitted ✓ → CheckRequest:accepted ✓ → Prepare:allConfirmed ✓ → PlanDates:planned ✓ → ArrivalDetails:detailed ✓ → WriteEmail:written ✓ → ReviewEmail:approved ✓ → HoldEmail:sendingDay ✗ → SendEmail:sent ✓ → WaitDayOne:dayOne ✗ → CheckBuddy:buddyNamed ✓ → MeetNewHire:met ✓ → WaitWeekEnd:weekEnded ✗ → Survey:incomplete ✓
- `complete` (no route to it walks with the data: the shortest breaks at CheckRequest:accepted; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Request:submitted ✓ → CheckRequest:accepted ✓ → Prepare:allConfirmed ✓ → PlanDates:planned ✓ → ArrivalDetails:detailed ✓ → WriteEmail:written ✓ → ReviewEmail:approved ✓ → HoldEmail:sendingDay ✗ → SendEmail:sent ✓ → WaitDayOne:dayOne ✗ → CheckBuddy:buddyNamed ✓ → MeetNewHire:met ✓ → WaitWeekEnd:weekEnded ✗ → Survey:surveyed ✓ → CheckRating:complete ✓

## Preparation (spawned)

- `confirmed`: ChooseStrand:it ✓ → OrderLaptop:itConfirmed ✓ → Publish:confirmed ✓
- `cancelled` (no route to it walks with the data: the shortest breaks at ?; a rule case in processes/cases.json may give it, else the end is unreachable with real data): ChooseStrand:deadline ✓ → PlanDeadline:planned ✓ → WaitDeadline:deadlinePassed ✗ → Escalate:cancelled ✓

