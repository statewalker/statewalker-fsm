---
"@statewalker/fsm-process.core": patch
---

The explorer keeps its Start form, and what was typed into it, when the process already on it is chosen again (statewalker/statewalker-root#768). Choosing it replaced the form, so a person's drafts (and the apps' end-to-end tests under load) could be wiped while typing, and the next Start refused as empty.
