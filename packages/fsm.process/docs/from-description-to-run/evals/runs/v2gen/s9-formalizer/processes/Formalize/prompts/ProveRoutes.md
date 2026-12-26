Read the charts in `<workFolder>/library/` and every path file in `<workFolder>/paths/`
(`workFolder` by `read_data`). Use only the names of states, events and transitions: run no agent,
rule or stand-in, and change nothing in the library or the paths.

1. For each path, follow its sequence of events through the chart, including composites and child
   processes. `routeWalks` gets one `{ path, reached }` per path file: `reached` is true only when
   every event is accepted where it is sent and the walk stops on the end the path claims.
2. List in `stuckStates` every state from which no sequence of transitions reaches an end.

Return `event`: `routesPassed` when every walk is reached and `stuckStates` is empty, else
`routeFault`, with `proveReason` naming each failing path or stuck state, the event where the walk
broke and why.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when every path file has been walked and every state checked for a way to an end.
