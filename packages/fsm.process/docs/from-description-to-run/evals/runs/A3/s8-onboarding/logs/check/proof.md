# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Onboarding (root)

- `cancelled`: FillRequest:declined ✓ → Cancel:cancelled ✓
- `failed` (no route to it walks with the data: the shortest breaks at CheckRequest:complete; a rule case in processes/cases.json may give it, else the end is unreachable with real data): FillRequest:submitted ✓ → CheckRequest:complete ✓ → Prepare:confirmed ✓ → GiveFacts:factsGiven ✓ → WriteEmail:failed engine
- `checkFailed` (no route to it walks with the data: the shortest breaks at CheckRequest:complete; a rule case in processes/cases.json may give it, else the end is unreachable with real data): FillRequest:submitted ✓ → CheckRequest:complete ✓ → Prepare:confirmed ✓ → GiveFacts:factsGiven ✓ → WriteEmail:revise engine → WriteEmail:revise engine → WriteEmail:checkFailed engine
- `onboarded` (no route to it walks with the data: the shortest breaks at CheckRequest:complete; a rule case in processes/cases.json may give it, else the end is unreachable with real data): FillRequest:submitted ✓ → CheckRequest:complete ✓ → Prepare:confirmed ✓ → GiveFacts:factsGiven ✓ → WriteEmail:written ✓ → CheckRounds:roundsUsed ✓ → AwaitSendDate:sendDay ✗ → SendEmail:sent ✓ → CheckBuddy:buddyNamed ✓ → AwaitDayOne:dayOne ✗ → MeetNewHire:met ✓ → AwaitWeekEnd:weekEnd ✗ → Survey:onboarded ✓
- `incomplete` (no route to it walks with the data: the shortest breaks at CheckRequest:complete; a rule case in processes/cases.json may give it, else the end is unreachable with real data): FillRequest:submitted ✓ → CheckRequest:complete ✓ → Prepare:confirmed ✓ → GiveFacts:factsGiven ✓ → WriteEmail:written ✓ → CheckRounds:roundsUsed ✓ → AwaitSendDate:sendDay ✗ → SendEmail:sent ✓ → CheckBuddy:buddyNamed ✓ → AwaitDayOne:dayOne ✗ → MeetNewHire:met ✓ → AwaitWeekEnd:weekEnd ✗ → Survey:incomplete ✓

## TeamPreparation (spawned)

- `notConfirmed`: PickTeam:itTeam ✓ → OrderLaptop:notConfirmed ✓
- `confirmed`: PickTeam:itTeam ✓ → OrderLaptop:equipped ✓ → Publish:confirmed ✓

