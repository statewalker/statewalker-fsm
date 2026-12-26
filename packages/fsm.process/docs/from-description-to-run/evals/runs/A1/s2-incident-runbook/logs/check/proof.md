# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## IncidentRunbook (root)

- `falseAlarm`: PagePrimary:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:falseAlarm ✓
- `escalated`: PagePrimary:passed ✓ → PageBackup:passed ✓ → Escalate:escalated ✓
- `resolved`: PagePrimary:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:mitigate ✓ → Mitigate:recorded ✓ → ChooseConfirmer:commanderNeeded ✓ → ConfirmByCommander:confirmed ✓ → PostmortemDue:notNeeded ✓ → Close:resolved ✓

