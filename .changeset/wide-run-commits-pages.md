---
"@statewalker/fsm-process.core": patch
---

A wide run's history work grows linearly with its children (statewalker/statewalker-fsm#289): a
run commit, due by time or by entries, waits until the entries since the last one are 4 per
instance it takes beyond the first, so interleaved children are no longer taken by nearly every
commit; and `history.page` remembers, in memory, where each instance stood when a page was cut,
so the page from its `next` opens an instance only once its entry is due instead of re-reading
every instance's log on each page.
