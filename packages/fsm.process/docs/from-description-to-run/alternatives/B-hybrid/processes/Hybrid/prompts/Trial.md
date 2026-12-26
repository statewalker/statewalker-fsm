Run one path of the work folder `target` with the real agent, and write what happened. You judge nothing and fix nothing. `checkScript`, `fsmCli` and `target` are under "Where this state sits".

- When no process of `target/processes` has a prompt (no agent state), write `trial/summary.txt` saying so and return `event` `noTrial`.
- Pick the path: a `paths/real-*.json` the design session wrote; else the generated path to the main end (`paths/gen-<expect>-1.json`, `expect` from `fixtures/smoke-params.json`); else the first generated path not ending on a failure. None: `noTrial`.
- Run it in a copy of `target` (never in `target` itself), detached and polled: `bash <checkScript> <copy> claude <path>`, at most 20 minutes.
- Write `trial/summary.txt`: the path's name, its `PASS` or `FAIL`/`NOT ENDED` line, and the last 40 lines of its log (`logs/check/<path>.txt` of the copy). Return `event` `trialPassed` on PASS, else `trialFailed`, and `trialLine`: the path and its result line, in one line.
