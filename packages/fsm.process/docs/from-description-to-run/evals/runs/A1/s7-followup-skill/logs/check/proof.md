# Proof per end (static.mjs)

Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.

## FollowUp (root)

- `nothingToDo`: Collect:nothingToDo ✓
- `failed`: Collect:failed engine
- `checkFailed`: Collect:collected ✓ → Claim:revise engine → Claim:checkFailed engine
- `childFailed`: Collect:collected ✓ → Claim:claimed ✓ → Prepare:prepared ✓ → Brief:briefed ✓ → Lanes:childFailed engine
- `waitingOnHuman`: Collect:collected ✓ → Claim:claimed ✓ → Prepare:prepared ✓ → Brief:briefed ✓ → Lanes:handedBack ✓ → Gather:gathered ✓ → NextRelease:allReleased ✓ → ComposeProgress:untracked ✓ → Report:waitingOnHuman ✓
- `completed`: Collect:collected ✓ → Claim:claimed ✓ → Prepare:prepared ✓ → Brief:briefed ✓ → Lanes:handedBack ✓ → Gather:gathered ✓ → NextRelease:allReleased ✓ → ComposeProgress:untracked ✓ → Report:completed ✓

## Gate (spawned)

- `cleared`: NameRisk:failed engine → Park:parked ✓ → RecordGate:cleared ✓
- `waiting`: NameRisk:failed engine → Park:parked ✓ → RecordGate:waiting ✓

## Lane (spawned)

- `handedBack`: NextIssue:handBack ✓ → HandBack:handedBack ✓

