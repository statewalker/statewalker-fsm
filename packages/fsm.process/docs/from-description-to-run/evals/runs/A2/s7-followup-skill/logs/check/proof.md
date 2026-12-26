# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## Followup (root)

- `unreadable`: Collect:unreadable ✓
- `nothingToDo`: Collect:nothingToDo ✓
- `failed`: Collect:failed engine
- `checkFailed`: Collect:collected ✓ → Prepare:revise engine → Prepare:checkFailed engine
- `complete`: Collect:collected ✓ → Prepare:prepared ✓ → Brief:briefed ✓ → Claim:claimed ✓ → Lanes:joined ✓ → Gather:gathered ✓ → StartRelease:started ✓ → PickRelease:allReleased ✓ → ComposeProgress:rootless ✓ → Report:complete ✓
- `waitingOnHuman`: Collect:collected ✓ → Prepare:prepared ✓ → Brief:briefed ✓ → Claim:claimed ✓ → Lanes:joined ✓ → Gather:gathered ✓ → StartRelease:started ✓ → PickRelease:publish ✓ → MergeVersion:needsHuman ✓ → PostWaiting:posted ✓ → PickRelease:allReleased ✓ → ComposeProgress:rootless ✓ → Report:waitingOnHuman ✓

## Lane (spawned)

- `laneDone` (no route to it walks with the data: the shortest breaks at Pick:nothingToRelease; a rule case in processes/cases.json may give it, else the end is unreachable with real data): Begin:begun ✓ → Pick:nothingToRelease ✓ → Finish:laneDone ✓

