# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Report (root)

- `failed`: Brief:briefed ✓ → Outline:failed engine
- `abandoned`: Brief:abandoned ✓
- `incomplete` (no route to it walks with the data: the shortest breaks at Outline:outlined; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:incomplete ✓
- `checkFailed`: Brief:briefed ✓ → Outline:revise engine → Outline:revise engine → Outline:checkFailed engine
- `childFailed` (no route to it walks with the data: the shortest breaks at Outline:outlined; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:childFailed engine
- `approved` (no route to it walks with the data: the shortest breaks at Outline:outlined; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:written ✓ → Collect:collected ✓ → Introduce:introduced ✓ → Assemble:assembled ✓ → Approve:approved ✓

## ReportSection (spawned)

- `failed`: Draft:failed engine
- `published`: Draft:drafted ✓ → Review:accepted ✓ → Publish:published ✓
- `checkFailed`: Draft:revise engine → Draft:revise engine → Draft:checkFailed engine

