# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Triage (root)

- `unmatched`: Setup:configured ✓ → Interpret:unmatched ✓
- `unconfigured`: Setup:unconfigured ✓
- `failed`: Setup:configured ✓ → Interpret:failed engine
- `listed`: Setup:configured ✓ → Interpret:attention ✓ → Search:found ✓ → Overview:pickable ✓ → Pick:listed ✓
- `checkFailed`: Setup:configured ✓ → Interpret:revise engine → Interpret:checkFailed engine
- `withdrawn`: Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:conflict ✓ → ResolveConflict:withdrawn ✓
- `needsTriage` (no route to it walks with the data: the shortest breaks at Apply:applied; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:move ✓ → ConfirmMove:agreed ✓ → Gate:plain ✓ → Apply:applied ✓ → Route:needsTriage ✓
- `needsInfo` (no route to it walks with the data: the shortest breaks at Apply:applied; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:move ✓ → ConfirmMove:agreed ✓ → Gate:plain ✓ → Apply:applied ✓ → Route:needsInfo ✓
- `readyForAgent` (no route to it walks with the data: the shortest breaks at Apply:applied; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:move ✓ → ConfirmMove:agreed ✓ → Gate:plain ✓ → Apply:applied ✓ → Route:readyForAgent ✓
- `readyForHuman` (no route to it walks with the data: the shortest breaks at Apply:applied; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:move ✓ → ConfirmMove:agreed ✓ → Gate:plain ✓ → Apply:applied ✓ → Route:readyForHuman ✓
- `alreadyImplemented` (no route to it walks with the data: the shortest breaks at Apply:applied; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:move ✓ → ConfirmMove:agreed ✓ → Gate:plain ✓ → Apply:applied ✓ → Route:alreadyImplemented ✓
- `rejected` (no route to it walks with the data: the shortest breaks at Apply:applied; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → Interpret:override ✓ → ReadItem:read ✓ → CheckRoles:move ✓ → ConfirmMove:agreed ✓ → Gate:plain ✓ → Apply:applied ✓ → Route:rejected ✓

