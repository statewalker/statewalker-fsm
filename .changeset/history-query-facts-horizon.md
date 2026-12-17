---
"@statewalker/fsm.process": patch
---

Kept history query facts no longer pass over an entry stored late on a running run
(statewalker/statewalker-fsm#466). A run's instances log at once, so an entry may be stored after
one another instance stamped later. `History.storedThrough(run)` gives the stamp up to which every
entry the history stamped is stored, and a running run's fold keeps only the entries up to it. The
few after it fold into a throwaway extension for each query (`HistoryFactFold.extended`), and the
next query reads them again. A run the history records nothing of keeps folding as before: once
found ended, it is folded again from its first entry, once.
