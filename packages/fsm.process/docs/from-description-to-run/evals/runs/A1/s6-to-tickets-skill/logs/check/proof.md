# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## ToTickets (root)

- `noSource`: CheckSetup:configured ✓ → ChooseSource:noSource ✓
- `unconfigured`: CheckSetup:unconfigured ✓
- `failed`: CheckSetup:configured ✓ → ChooseSource:referenced ✓ → Fetch:failed engine
- `checkFailed`: CheckSetup:configured ✓ → ChooseSource:referenced ✓ → Fetch:revise engine → Fetch:checkFailed engine
- `cancelled`: CheckSetup:configured ✓ → ChooseSource:conversationOnly ✓ → CheckExplored:nothingToExplore ✓ → Draft:drafted ✓ → Quiz:cancelled ✓
- `published`: CheckSetup:configured ✓ → ChooseSource:conversationOnly ✓ → CheckExplored:nothingToExplore ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:localFiles ✓ → WriteTicket:published ✓
- `partlyPublished`: CheckSetup:configured ✓ → ChooseSource:conversationOnly ✓ → CheckExplored:nothingToExplore ✓ → Draft:drafted ✓ → Quiz:approved ✓ → ChooseTracker:issueTracker ✓ → Publish:partlyPublished ✓

