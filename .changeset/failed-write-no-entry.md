---
"@statewalker/fsm-process.core": patch
---

A failed instance file write logs no `write` entry (statewalker/statewalker-fsm#168). The file is stored first and its entry appended after, so a write the store refuses throws to the handler and leaves the history as the live run saw it: a restore at any stamp, or a resumed run, never shows the refused content. The `data.written` event is emitted only once the file is stored and no longer carries a `stored` promise.
