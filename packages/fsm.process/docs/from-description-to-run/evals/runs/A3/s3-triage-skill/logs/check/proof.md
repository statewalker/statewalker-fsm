# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Triage (root)

- `unmatched`: Setup:configured ✓ → Interpret:unmatched ✓
- `unconfigured`: Setup:unconfigured ✓
- `failed`: Setup:configured ✓ → Interpret:failed engine
- `answered`: Setup:configured ✓ → Interpret:asked ✓ → AnswerQuestion:answered ✓
- `nothingWaiting`: Setup:configured ✓ → Interpret:attention ✓ → Collect:collected ✓ → Overview:nothingWaiting ✓
- `cancelled`: Setup:configured ✓ → Interpret:named ✓ → ReadItem:conflicting ✓ → ResolveConflict:cancelled ✓
- `checkFailed`: Setup:configured ✓ → Interpret:revise engine → Interpret:checkFailed engine
- `listed`: Setup:configured ✓ → Interpret:attention ✓ → Collect:collected ✓ → Overview:shown ✓ → Pick:listed ✓
- `readyForAgent` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:applied ✓ → Settle:readyForAgent ✓
- `incomplete` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:revise engine → Apply:incomplete engine
- `readyForHuman` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:applied ✓ → Settle:readyForHuman ✓
- `needsInfo` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:applied ✓ → Settle:needsInfo ✓
- `needsTriage` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:applied ✓ → Settle:needsTriage ✓
- `closedImplemented` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:applied ✓ → Settle:closedImplemented ✓
- `closedRejected` (no route to it walks with the data: the shortest breaks at Route:stateGiven; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:named ✓ → ReadItem:read ✓ → Route:stateGiven ✓ → CheckMove:usual ✓ → Prepare:silent ✓ → Plan:cleared ✓ → Apply:applied ✓ → Settle:closedRejected ✓

