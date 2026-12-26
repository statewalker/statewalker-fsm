# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## TicketFile (spawned)

- `written`: WriteFile:written ✓

## ToTickets (root)

- `unreadable`: Setup:configured ✓ → CheckReference:given ✓ → Fetch:unreadable ✓
- `unconfigured`: Setup:unconfigured ✓
- `failed`: Setup:configured ✓ → CheckReference:given ✓ → Fetch:failed engine
- `cancelled`: Setup:configured ✓ → CheckReference:none ✓ → CheckExplored:known ✓ → Draft:drafted ✓ → Quiz:cancelled ✓
- `checkFailed`: Setup:configured ✓ → CheckReference:given ✓ → Fetch:revise engine → Fetch:revise engine → Fetch:checkFailed engine
- `published`: Setup:configured ✓ → CheckReference:none ✓ → CheckExplored:known ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:local ✓ → WriteTicketFiles:published ✓
- `childFailed`: Setup:configured ✓ → CheckReference:none ✓ → CheckExplored:known ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:local ✓ → WriteTicketFiles:childFailed engine
- `incomplete` (no route to it walks with the data: the shortest breaks at ChooseTracker:remote; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Setup:configured ✓ → CheckReference:none ✓ → CheckExplored:known ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:remote ✓ → PublishIssues:incomplete ✓

