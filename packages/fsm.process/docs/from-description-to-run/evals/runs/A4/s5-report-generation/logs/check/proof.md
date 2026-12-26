# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Report (root)

- `failed`: Brief:briefed ✓ → Outline:failed engine
- `abandoned`: Brief:abandoned ✓
- `incomplete`: Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:incomplete ✓
- `checkFailed`: Brief:briefed ✓ → Outline:revise engine → Outline:revise engine → Outline:checkFailed engine
- `childFailed`: Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:childFailed engine
- `approved`: Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:written ✓ → JoinSections:joined ✓ → Frame:framed ✓ → Compose:assembled ✓ → ApproveReport:approved ✓

## Section (spawned)

- `failed`: Draft:failed engine
- `published`: Draft:drafted ✓ → Review:accepted ✓ → Publish:published ✓
- `checkFailed`: Draft:revise engine → Draft:revise engine → Draft:checkFailed engine

