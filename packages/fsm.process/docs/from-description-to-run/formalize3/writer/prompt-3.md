The checks ran on the library compiled from your model. What they found wrong in the model is in `findings.txt`, one per line: `[id] what is wrong`.

1. Fix the cause of each in `model.json`, never a generated file. One you judge wrong goes in `departures` with `finding: "<id>"` and why.
2. Run `node {{FORMALIZE3}}/compiler/compile.ts --check model.json` until it prints `model: ok`. The driver runs the other checks again.

Reply with one line: how many you fixed, and the ids you contest.
