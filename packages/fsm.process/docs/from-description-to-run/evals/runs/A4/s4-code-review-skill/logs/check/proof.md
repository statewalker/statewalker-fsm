# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## AxisReview (spawned)

- `failed`: PickAxis:standardsAxis ✓ → ReviewStandards:failed engine
- `published`: PickAxis:standardsAxis ✓ → ReviewStandards:standardsReviewed ✓ → Publish:published ✓
- `checkFailed`: PickAxis:standardsAxis ✓ → ReviewStandards:revise engine → ReviewStandards:revise engine → ReviewStandards:checkFailed engine

## CodeReview (root)

- `unpinned`: CheckTracker:configured ✓ → CheckPoint:pointGiven ✓ → Pin:unpinned ✓
- `unconfigured`: CheckTracker:unconfigured ✓
- `failed`: CheckTracker:configured ✓ → CheckPoint:pointGiven ✓ → Pin:failed engine
- `checkFailed`: CheckTracker:configured ✓ → CheckPoint:pointGiven ✓ → Pin:revise engine → Pin:checkFailed engine
- `incomplete`: CheckTracker:configured ✓ → CheckPoint:pointGiven ✓ → Pin:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → Review:incomplete ✓
- `reported`: CheckTracker:configured ✓ → CheckPoint:pointGiven ✓ → Pin:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → Review:reviewed ✓ → Report:reported ✓
- `childFailed`: CheckTracker:configured ✓ → CheckPoint:pointGiven ✓ → Pin:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → Review:childFailed engine

