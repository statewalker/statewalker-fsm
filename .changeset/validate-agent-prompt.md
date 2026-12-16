---
"@statewalker/fsm.process": patch
---

New `validate` rule A3 (#418): a leaf with its own `agent` block and no `prompts/<State>.md` is an error (it would run as a plain leaf and wait for outputs no agent writes). A composite's `agent` block still only gives defaults to its descendants.
