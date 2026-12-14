---
"@statewalker/fsm-process.core": patch
---

A join over `child:*` reads only the children that changed (statewalker/statewalker-fsm#217). A visit keeps its trigger input from one evaluation to the next (`TriggerSnapshot`), so a kind that only grows is read just for its new keys and the keys that changed. The engine also builds each child's `child:` value once per change, frozen and handed over without a copy, and lists a parent's children from an index. Triggers are written as before. The scale work counts `triggerValues`, the values read afresh for triggers, and the CI sweeps check that it grows linearly.
