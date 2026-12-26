# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## TicketFile (spawned)

- `written`: WriteTicket:written ✓

## ToTickets (root)

- `sourceNotFound`: CheckSetup:configured ✓ → CheckReference:referenced ✓ → Fetch:sourceNotFound ✓
- `unconfigured`: CheckSetup:unconfigured ✓
- `failed`: CheckSetup:configured ✓ → CheckReference:referenced ✓ → Fetch:failed engine
- `checkFailed`: CheckSetup:configured ✓ → CheckReference:referenced ✓ → Fetch:revise engine → Fetch:checkFailed engine
- `cancelled`: CheckSetup:configured ✓ → CheckReference:inConversation ✓ → CheckExplored:skipped ✓ → Draft:drafted ✓ → Quiz:cancelled ✓
- `published`: CheckSetup:configured ✓ → CheckReference:referenced ✓ → Fetch:fetched ✓ → CheckExplored:skipped ✓ → Draft:drafted ✓ → Quiz:approved ✓ → RouteTracker:local ✓ → WriteFiles:published ✓
- `childFailed`: CheckSetup:configured ✓ → CheckReference:referenced ✓ → Fetch:fetched ✓ → CheckExplored:skipped ✓ → Draft:drafted ✓ → Quiz:approved ✓ → RouteTracker:local ✓ → WriteFiles:childFailed engine
- `partlyPublished`: CheckSetup:configured ✓ → CheckReference:inConversation ✓ → CheckExplored:skipped ✓ → Draft:drafted ✓ → Quiz:approved ✓ → RouteTracker:issueTracker ✓ → PublishIssues:partlyPublished ✓

