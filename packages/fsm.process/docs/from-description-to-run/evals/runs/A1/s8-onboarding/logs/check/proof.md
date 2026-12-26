# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Onboarding (root)

- `cancelled`: FillRequest:notRequested ✓ → Cancel:cancelled ✓
- `childFailed`: FillRequest:submitted ✓ → CheckRequest:complete ✓ → CountDays:counted ✓ → Schedule:scheduled ✓ → Prepare:childFailed engine
- `failed`: FillRequest:submitted ✓ → CheckRequest:complete ✓ → CountDays:counted ✓ → Schedule:scheduled ✓ → Prepare:prepared ✓ → WriteEmail:failed engine
- `checkFailed`: FillRequest:submitted ✓ → CheckRequest:complete ✓ → CountDays:counted ✓ → Schedule:scheduled ✓ → Prepare:prepared ✓ → WriteEmail:revise engine → WriteEmail:revise engine → WriteEmail:checkFailed engine
- `completed` (a step without a case): FillRequest:submitted ✓ → CheckRequest:complete ✓ → CountDays:counted ✓ → Schedule:scheduled ✓ → Prepare:prepared ✓ → WriteEmail:drafted ✓ → CheckRounds:asItStands ✓ → HoldEmail:emailDue ✗ → SendEmail:sent ✓ → AwaitDayOne:dayOne ✗ → CheckBuddy:named ✓ → MeetNewHire:met ✓ → AwaitWeekEnd:weekEnded ✗ → Survey:surveyDeclined ✓ → Close:completed ✓
- `incomplete` (a step without a case): FillRequest:submitted ✓ → CheckRequest:complete ✓ → CountDays:counted ✓ → Schedule:scheduled ✓ → Prepare:prepared ✓ → WriteEmail:drafted ✓ → CheckRounds:asItStands ✓ → HoldEmail:emailDue ✗ → SendEmail:sent ✓ → AwaitDayOne:dayOne ✗ → CheckBuddy:named ✓ → MeetNewHire:met ✓ → AwaitWeekEnd:weekEnded ✗ → Survey:surveyDeclined ✓ → Close:incomplete ✓

## TeamPreparation (spawned)

- `unconfirmed`: PickTeam:it ✓ → OrderLaptop:unconfirmed ✓
- `confirmed`: PickTeam:it ✓ → OrderLaptop:ordered ✓ → Confirm:confirmed ✓

