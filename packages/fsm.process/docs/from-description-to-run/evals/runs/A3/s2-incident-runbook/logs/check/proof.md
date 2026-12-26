# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## IncidentRunbook (root)

- `falseAlarm`: PageOnCall:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:falseAlarm ✓
- `escalated`: PageOnCall:declined ✓ → PageBackup:declined ✓ → Escalate:escalated ✓
- `resolved`: PageOnCall:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:mitigate ✓ → Mitigate:confirmed ✓ → CheckPostmortem:notNeeded ✓ → Close:resolved ✓

