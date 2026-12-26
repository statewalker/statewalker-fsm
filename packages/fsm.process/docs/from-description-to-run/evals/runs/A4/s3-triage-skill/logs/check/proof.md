# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Triage (root)

- `unmatched`: Configure:configured ✓ → Interpret:unmatched ✓
- `unconfigured`: Configure:unconfigured ✓
- `failed`: Configure:configured ✓ → Interpret:failed engine
- `shown` (no route to it walks with the data: the shortest breaks at Discover:discovered; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:listAsked ✓ → Discover:discovered ✓ → Pick:shown ✓
- `unchanged`: Configure:configured ✓ → Interpret:itemAsked ✓ → Read:conflicting ✓ → Conflict:unchanged ✓
- `checkFailed`: Configure:configured ✓ → Interpret:revise engine → Interpret:revise engine → Interpret:checkFailed engine
- `partlyApplied` (no route to it walks with the data: the shortest breaks at Mode:toMove; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:itemAsked ✓ → Read:read ✓ → Mode:toMove ✓ → Resolve:labelled ✓ → Check:cleared ✓ → Dispatch:silent ✓ → Post:partlyApplied ✓
- `needsTriage` (no route to it walks with the data: the shortest breaks at Mode:toMove; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:itemAsked ✓ → Read:read ✓ → Mode:toMove ✓ → Resolve:labelled ✓ → Check:cleared ✓ → Dispatch:silent ✓ → Post:applied ✓ → Finish:needsTriage ✓
- `needsInfo` (no route to it walks with the data: the shortest breaks at Mode:toMove; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:itemAsked ✓ → Read:read ✓ → Mode:toMove ✓ → Resolve:labelled ✓ → Check:cleared ✓ → Dispatch:silent ✓ → Post:applied ✓ → Finish:needsInfo ✓
- `readyForAgent` (no route to it walks with the data: the shortest breaks at Mode:toMove; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:itemAsked ✓ → Read:read ✓ → Mode:toMove ✓ → Resolve:labelled ✓ → Check:cleared ✓ → Dispatch:silent ✓ → Post:applied ✓ → Finish:readyForAgent ✓
- `readyForHuman` (no route to it walks with the data: the shortest breaks at Mode:toMove; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:itemAsked ✓ → Read:read ✓ → Mode:toMove ✓ → Resolve:labelled ✓ → Check:cleared ✓ → Dispatch:silent ✓ → Post:applied ✓ → Finish:readyForHuman ✓
- `wontfix` (no route to it walks with the data: the shortest breaks at Mode:toMove; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Configure:configured ✓ → Interpret:itemAsked ✓ → Read:read ✓ → Mode:toMove ✓ → Resolve:labelled ✓ → Check:cleared ✓ → Dispatch:silent ✓ → Post:applied ✓ → Finish:wontfix ✓

