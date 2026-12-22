---
"@statewalker/fsm.process": patch
---

Conformance: the explorer's navigation scenario no longer checks that an action based on an older version is refused stale. That is the views layer's rule, and since statewalker/webrun-views#30 only a versioned change refuses it.
