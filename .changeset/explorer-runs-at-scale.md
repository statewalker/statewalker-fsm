---
"@statewalker/fsm-process.core": patch
---

The explorer's runs at 10,000 runs on Node (statewalker/statewalker-fsm#256): the Node run store
lists a folder and reads a small file with synchronous calls, not a thread-pool round trip per
entry (the run index's revalidation and its first read), and `more` lists the runs once.
