---
"@statewalker/fsm-process.core": patch
---

A run's commits keep each instance's open visits (statewalker/statewalker-fsm#246): one file per
run commit, `visits/<commit stamp>.jsonl` in the run folder (a new stored format,
`history/visit-checkpoints.ts`; path in `core/layout.ts`), each instance that logged since and
still runs, its last stamp and the visits open then. The debugger's visit index starts from them
(`history.visitCheckpoints`), so a first timeline of a long run folds from the last commit before
its window, not from the first entry. A state's visits and their fold (`TimelineVisit`,
`VisitFold`) now live in the history; the debug module re-exports them. A run resumed by another
host keeps none for the instances it did not start.
