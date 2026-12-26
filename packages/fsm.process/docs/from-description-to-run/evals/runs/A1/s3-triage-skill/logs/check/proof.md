# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Triage (root)

- `unmatched`: Setup:configured ✓ → Interpret:unmatched ✓
- `unconfigured`: Setup:unconfigured ✓
- `failed`: Setup:configured ✓ → Interpret:failed engine
- `shown`: Setup:configured ✓ → Interpret:show ✓ → Discover:discovered ✓ → Present:shown ✓
- `cancelled`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:conflict ✓ → ResolveConflict:cancelled ✓
- `checkFailed`: Setup:configured ✓ → Interpret:revise engine → Interpret:revise engine → Interpret:checkFailed engine
- `readyForAgent`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:readyForAgent ✓
- `partlyApplied`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:revise engine → Apply:partlyApplied engine
- `readyForHuman`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:readyForHuman ✓
- `needsInfo`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:needsInfo ✓
- `needsTriage`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:needsTriage ✓
- `alreadyImplemented`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:alreadyImplemented ✓
- `rejected`: Setup:configured ✓ → Interpret:specific ✓ → Inspect:inspected ✓ → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:rejected ✓

