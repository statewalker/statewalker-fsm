# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## AxisReview (spawned)

- `published`: Dispatch:standards ✓ → ReviewStandards:reviewed ✓ → Publish:published ✓
- `notDone`: Dispatch:standards ✓ → ReviewStandards:failed engine → RecordLoss:notDone ✓

## CodeReview (root)

- `notReviewable`: CheckFixedPoint:given ✓ → PinFixedPoint:notReviewable ✓
- `failed`: CheckFixedPoint:given ✓ → PinFixedPoint:failed engine
- `notReviewed`: CheckFixedPoint:given ✓ → PinFixedPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:listed ✓ → Review:notReviewed ✓
- `checkFailed`: CheckFixedPoint:given ✓ → PinFixedPoint:revise engine → PinFixedPoint:revise engine → PinFixedPoint:checkFailed engine
- `reported`: CheckFixedPoint:given ✓ → PinFixedPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:listed ✓ → Review:reviewed ✓ → Aggregate:reported ✓
- `childFailed`: CheckFixedPoint:given ✓ → PinFixedPoint:pinned ✓ → FindSpec:specFound ✓ → FindStandards:listed ✓ → Review:childFailed engine

