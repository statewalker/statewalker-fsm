# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## AxisReview (spawned)

- `failed`: PickAxis:standardsAxis ✓ → ReviewStandards:failed engine
- `published`: PickAxis:standardsAxis ✓ → ReviewStandards:reviewWritten ✓ → Publish:published ✓
- `checkFailed`: PickAxis:standardsAxis ✓ → ReviewStandards:revise engine → ReviewStandards:revise engine → ReviewStandards:checkFailed engine

## CodeReview (root)

- `unconfigured`: CheckStart:unconfigured ✓
- `cancelled`: CheckStart:pointMissing ✓ → AskFixedPoint:cancelled ✓
- `badRef`: CheckStart:ready ✓ → PinFixedPoint:badRef ✓
- `failed`: CheckStart:ready ✓ → PinFixedPoint:failed engine
- `emptyDiff`: CheckStart:ready ✓ → PinFixedPoint:emptyDiff ✓
- `incomplete`: CheckStart:ready ✓ → PinFixedPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → ReviewAxes:incomplete ✓
- `checkFailed`: CheckStart:ready ✓ → PinFixedPoint:revise engine → PinFixedPoint:revise engine → PinFixedPoint:checkFailed engine
- `reported`: CheckStart:ready ✓ → PinFixedPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → ReviewAxes:reviewed ✓ → Aggregate:reported ✓
- `childFailed`: CheckStart:ready ✓ → PinFixedPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:standardsListed ✓ → ReviewAxes:childFailed engine

