# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Triage (root)

- `unmatched`: CheckSetup:configured ✓ → Interpret:unmatched ✓
- `unconfigured`: CheckSetup:unconfigured ✓
- `unreachable`: CheckSetup:configured ✓ → Interpret:attentionAsked ✓ → Survey:unreachable ✓
- `notFound`: CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:notFound ✓
- `failed`: CheckSetup:configured ✓ → Interpret:failed engine
- `listed`: CheckSetup:configured ✓ → Interpret:attentionAsked ✓ → Survey:surveyed ✓ → Pick:listed ✓
- `cancelled`: CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:conflicting ✓ → ResolveConflict:cancelled ✓
- `checkFailed`: CheckSetup:configured ✓ → Interpret:revise engine → Interpret:checkFailed engine
- `notApplied` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:notApplied engine
- `needsTriage` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:applied ✓ → Settle:needsTriage ✓
- `needsInfo` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:applied ✓ → Settle:needsInfo ✓
- `readyForAgent` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:applied ✓ → Settle:readyForAgent ✓
- `readyForHuman` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:applied ✓ → Settle:readyForHuman ✓
- `closedImplemented` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:applied ✓ → Settle:closedImplemented ✓
- `closedRejected` (no route to it walks with the data: the shortest breaks at RouteItem:overriding; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → Interpret:itemNamed ✓ → ReadItem:read ✓ → RouteItem:overriding ✓ → CheckMove:usual ✓ → NeedComment:roleOnly ✓ → Apply:applied ✓ → Settle:closedRejected ✓

