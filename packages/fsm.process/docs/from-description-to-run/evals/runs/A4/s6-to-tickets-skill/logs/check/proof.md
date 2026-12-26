# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## TicketFile (spawned)

- `written`: WriteFile:written ✓

## ToTickets (root)

- `failed`: CheckSetup:configured ✓ → FindSource:referenced ✓ → Fetch:failed engine
- `unconfigured`: CheckSetup:unconfigured ✓
- `cancelled`: CheckSetup:configured ✓ → FindSource:planMissing ✓ → AskSource:cancelled ✓
- `checkFailed`: CheckSetup:configured ✓ → FindSource:referenced ✓ → Fetch:revise engine → Fetch:checkFailed engine
- `published` (no route to it walks with the data: the shortest breaks at ChooseTracker:toFiles; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → FindSource:inContext ✓ → CheckExplored:contextReady ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:toFiles ✓ → WriteTicketFiles:published ✓
- `childFailed` (no route to it walks with the data: the shortest breaks at ChooseTracker:toFiles; a rule case in processes/cases.json may give it, else the end is unreachable with real data): CheckSetup:configured ✓ → FindSource:inContext ✓ → CheckExplored:contextReady ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:toFiles ✓ → WriteTicketFiles:childFailed engine
- `publishIncomplete`: CheckSetup:configured ✓ → FindSource:inContext ✓ → CheckExplored:contextReady ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:toIssues ✓ → PublishIssues:stopped ✓ → ReportIncomplete:publishIncomplete ✓

