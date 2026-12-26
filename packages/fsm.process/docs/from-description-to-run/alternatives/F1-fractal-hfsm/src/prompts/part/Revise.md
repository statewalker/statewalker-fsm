Your sub-parts, refined in parallel, propose changes to their contracts (`proposals.json`: each `{ part, changes, reason }`). You own their contracts (`subparts.json`, and how `phase.json` routes them). For each proposal, decide from the source:

- **accept**: change `subparts.json` (the sub-part's contract, and a sibling that must now produce or read what changed) and `phase.json` (routes of a new or removed exit, a state of yours that must write a new input);
- **reject**: the sub-part keeps its contract; say why.

If the change cannot be made inside your part, because it needs an input your own contract (`context.json`'s `part`) lacks or an exit it does not have, it crosses your boundary: do not change your contract; write `proposal.json` for your parent in the same format (`{ "changes": [...], "reason" }`).

Write `revision.json`: `{ "decisions": [{ "part", "accepted": true|false, "why", "changed": ["<sub-part ids whose contracts you changed>"] }] }`. Run `node tools/harness.mjs <fsmCli>` until `logs/contract.txt` says `contract: ok` and `logs/validate.txt` has no `error` line. Read each file before writing it. Return `written`: every file of your part (all of `phase.json`, `subparts.json`, prompts, children you keep).
