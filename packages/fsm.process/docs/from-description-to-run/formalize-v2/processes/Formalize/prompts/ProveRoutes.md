Prove the routes of the library in `<workFolder>/library/` (`workFolder`, `checkScript` by `read_data`) with the check script's first layer, which walks the charts by state and event names only: `bash <checkScript> --routes <workFolder>` (it reads `<workFolder>/processes`). Change nothing in the library, the paths or the tool.

- `routeWalks` gets one `{ path, reached }` per process the layer checked (`path` the process name): `reached` is false when it prints a ROUTE line for that process (UNREACHABLE, DEAD END, NO EXIT, CHILD END).
- `stuckStates` lists the states its DEAD END or NO EXIT lines name.

Return `event`: `routesPassed` when no ROUTE line was printed, else `routeFault`, with `proveReason` quoting each ROUTE line.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when every path file has been walked and every state checked for a way to an end.
