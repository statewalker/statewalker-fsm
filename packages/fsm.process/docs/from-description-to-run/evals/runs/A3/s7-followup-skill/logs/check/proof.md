# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Followup (root)

- `failed`: Collect:failed engine
- `waitingOnHuman`: Collect:allSetAside ✓ → Compose:noTicket ✓ → Report:waitingOnHuman ✓
- `nothingNamed`: Collect:nothingNamed ✓
- `checkFailed`: Collect:collected ✓ → Prepare:revise engine → Prepare:checkFailed engine
- `childFailed`: Collect:collected ✓ → Prepare:prepared ✓ → Brief:briefed ✓ → Lanes:childFailed engine
- `resolved`: Collect:allSetAside ✓ → Compose:noTicket ✓ → Report:resolved ✓

## Gate (spawned)

- `cleared` (no route to it walks with the data: the shortest breaks at Judge:cleared; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Review:reviewed ✓ → Judge:cleared ✓ → Settle:cleared ✓
- `failed`: Review:failed engine → LeaveOpen:failed engine
- `checkFailed`: Review:failed engine → LeaveOpen:revise engine → LeaveOpen:checkFailed engine
- `leftOpen`: Review:failed engine → LeaveOpen:commented ✓ → Settle:leftOpen ✓

## Lane (spawned)

- `blocked`: Start:started ✓ → Next:issueDue ✓ → Work:failed engine → Hand:blocked ✓
- `finished` (no route to it walks with the data: the shortest breaks at Next:batchDone; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Start:started ✓ → Next:batchDone ✓ → Hand:finished ✓

## Release (spawned)

- `released` (no route to it walks with the data: the shortest breaks at Settle:released; a rule case in processes/cases.json may give it, else the end is unreachable with real data): VersionPull:noVersionPull ✓ → Settle:released ✓
- `nothingToRelease`: VersionPull:noVersionPull ✓ → Settle:nothingToRelease ✓
- `waitingOnHuman`: VersionPull:failed engine → Settle:waitingOnHuman ✓

