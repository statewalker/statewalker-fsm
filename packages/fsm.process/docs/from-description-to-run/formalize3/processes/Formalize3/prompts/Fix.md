The checks ran on the library compiled from your model `model.json`. What they found wrong in the model is in `findings.txt`, one per line: `[id] what is wrong`. Lines `[review:…]` come from somebody who read the source and the compiled processes, and never saw your model: they may name states the compiler made; find what in the model leads there.

1. Fix the cause of each in `model.json`, all of them in one go; the library is compiled again from it. One you judge wrong goes in the model's `departures` with `finding: "<id>"` and why.
2. Run `node kit/check.mjs` until it prints `model: ok`. The paths run again after you.
