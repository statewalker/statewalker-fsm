The parts, refined in parallel, propose changes to their contracts (`proposals.json`: each `{ part, changes, reason }`). You own the contracts (`rough.json`). For each proposal, decide from the source:

- **accept**: change `rough.json` — the part's contract and everything the change touches: the part that must now produce a new input, the reader of a new output, the transitions and ends of a new or removed exit. Make the smallest change the source needs.
- **reject**: the part must keep its contract; say why (the source gives it what it needs another way, or the change belongs to another part).

Write `revision.json`: `{ "decisions": [{ "part", "accepted": true|false, "why", "changed": ["<every part id whose contract you changed>"] }] }`. Then run `node tools/skeleton.mjs <fsmCli> <checkScript>` until it prints `skeleton: ok`. Read `rough.json` before writing it.
