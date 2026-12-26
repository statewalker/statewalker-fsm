# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Followup (root)

- `failed`: Collect:failed engine
- `resolved`: Collect:nothingOpen ✓ → Tally:noProblems ✓ → Summarize:noTicket ✓ → WriteNote:noteLinked ✓ → CloseOut:noFlagDue ✓ → Report:resolved ✓
- `checkFailed`: Collect:revise engine → Collect:revise engine → Collect:checkFailed engine
- `waitingOnHuman` (no route to it walks with the data: the shortest breaks at Report:waitingOnHuman; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Collect:nothingOpen ✓ → Tally:noProblems ✓ → Summarize:noTicket ✓ → WriteNote:noteLinked ✓ → CloseOut:noFlagDue ✓ → Report:waitingOnHuman ✓

## Gate (spawned)

- `cleared` (no route to it walks with the data: the shortest breaks at PublishGate:cleared; a rule case in processes/cases.json may give it, else the end is unreachable with real data): OpenGate:opened ✓ → Review:failed engine → PublishGate:cleared ✓
- `waiting` (no route to it walks with the data: the shortest breaks at PublishGate:waiting; a rule case in processes/cases.json may give it, else the end is unreachable with real data): OpenGate:opened ✓ → Review:failed engine → PublishGate:waiting ✓
- `notCleared`: OpenGate:opened ✓ → Review:failed engine → PublishGate:notCleared ✓

## Lane (spawned)

- `handedOver`: OpenLane:opened ✓ → PickIssue:laneDone ✓ → FindVersionPr:versionFound ✓ → PublishLane:handedOver ✓

