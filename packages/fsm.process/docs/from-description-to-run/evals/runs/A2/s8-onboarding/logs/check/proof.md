# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Onboarding (root)

- `cancelled`: Request:withdrawn ✓ → Cancel:cancelled ✓
- `incomplete` (no route to it walks with the data: the shortest breaks at CheckRequest:requestComplete; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Request:submitted ✓ → CheckRequest:requestComplete ✓ → PlanDates:planned ✓ → Prepare:allConfirmed ✓ → WriteWelcome:written ✓ → ComposeWelcome:composed ✓ → ReviewWelcome:approved ✓ → AwaitSendDay:sendDay ✗ → SendWelcome:sent ✓ → AwaitDayOne:dayOne ✗ → CheckBuddy:buddyNamed ✓ → MeetHire:met ✓ → AwaitWeekEnd:weekEnded ✗ → Survey:incomplete ✓
- `complete` (no route to it walks with the data: the shortest breaks at CheckRequest:requestComplete; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Request:submitted ✓ → CheckRequest:requestComplete ✓ → PlanDates:planned ✓ → Prepare:allConfirmed ✓ → WriteWelcome:written ✓ → ComposeWelcome:composed ✓ → ReviewWelcome:approved ✓ → AwaitSendDay:sendDay ✗ → SendWelcome:sent ✓ → AwaitDayOne:dayOne ✗ → CheckBuddy:buddyNamed ✓ → MeetHire:met ✓ → AwaitWeekEnd:weekEnded ✗ → Survey:surveyed ✓ → CheckRating:complete ✓

## TeamTask (spawned)

- `unconfirmed`: Dispatch:it ✓ → OrderLaptop:unconfirmed ✓
- `confirmed`: Dispatch:it ✓ → OrderLaptop:equipped ✓ → Publish:confirmed ✓

