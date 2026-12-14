---
"@statewalker/fsm-process.core": patch
---

The Durable Object SQL run store does less per write (statewalker/statewalker-fsm#226): a write is
one transaction (file ids come from memory, `next_fid` is written in the transaction that points
the path at the new id), and it looks up only the closest folder of a file instead of every
ancestor. A write of a file into an existing folder: 5 statements and 1 transaction, down from
9 statements and 2. The stored layout is unchanged.
