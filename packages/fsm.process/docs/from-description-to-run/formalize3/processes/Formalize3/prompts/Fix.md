The checks ran on the library compiled from your model `model.json`. What they found wrong in the model is in `findings.txt`, one per line: `[id] what is wrong`.

1. Fix the cause of each in `model.json`; the library is compiled again from it. One you judge wrong goes in the model's `departures` with `finding: "<id>"` and why.
2. Run `node kit/check.mjs` until it prints `model: ok`. The other checks run again after you.
