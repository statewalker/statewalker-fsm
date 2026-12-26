# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## AxisReview (spawned)

- `failed`: PickAxis:standardsAxis ✓ → StandardsReview:failed engine
- `reported`: PickAxis:standardsAxis ✓ → StandardsReview:standardsReviewed ✓ → Publish:reported ✓
- `checkFailed`: PickAxis:standardsAxis ✓ → StandardsReview:revise engine → StandardsReview:revise engine → StandardsReview:checkFailed engine

## CodeReview (root)

- `unresolved`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:unresolved ✓
- `unconfigured`: CheckTracker:unconfigured ✓
- `cancelled`: CheckTracker:trackerGiven ✓ → CheckPoint:pointMissing ✓ → AskPoint:cancelled ✓
- `failed`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:failed engine
- `emptyDiff`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:emptyDiff ✓
- `axisLost`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → Review:axisLost ✓
- `checkFailed`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:revise engine → PinPoint:revise engine → PinPoint:checkFailed engine
- `reviewed`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → Review:axesReported ✓ → Aggregate:reviewed ✓
- `childFailed`: CheckTracker:trackerGiven ✓ → CheckPoint:pointGiven ✓ → PinPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → Review:childFailed engine

