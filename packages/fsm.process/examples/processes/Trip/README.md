# Trip

**Sub-processes: different children in parallel, then a decision.** The parent starts two
different processes at once and continues only when both ended.

- Starts with the parameter `destination`.
- **Plan** spawns **Travel** (rail or air) and **Stay** (a hotel or an apartment); each asks its
  choice and ends on it. Plan's trigger assigns `booking` from the two ends.
- **Confirm** asks for an approval, naming both choices. A failing child ends the trip
  (`childFailed`).

## How to run it

From `packages/fsm.process`:

```sh
pnpm example Trip              # answer each form in the terminal
pnpm example Trip --answers    # play the scripted answers (examples/answers.json)
```

In statewalker-platform's examples application (its processes application,
[apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes), on this library),
start **Trip** from the library and answer its
requests in the run's view.

## What the user sees

```
── How to get there (Lisbon)? (choice)
Choice (1) By rail  2) By air, required): 1
── Where to stay (Lisbon)? (choice)
Choice (1) A hotel  2) An apartment, required): 1
── Book rail travel and a hotel in Lisbon? (approval)
…
run r1: ended (approve)
```
