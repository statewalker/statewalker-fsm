# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Incident (root)

- `falseAlarm`: PageOnCall:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:falseAlarm ✓
- `escalated`: PageOnCall:unacknowledged engine → PageBackup:unacknowledged engine → Escalate:escalated ✓
- `resolved`: PageOnCall:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:mitigate ✓ → Mitigate:recorded ✓ → RouteBySeverity:sev3 ✓ → Close:resolved ✓

