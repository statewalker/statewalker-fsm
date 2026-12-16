---
"@statewalker/fsm.process": patch
---

An ended run's files download once its views are gone: when a run's views refuse (the run ended, or this engine does not advance it), its `a2ui:<run>` channel (`serveViewsChannel`) and its views port (`serveViews`) still serve file transfers, for reading only (`readOnlyFiles`: `openFile`, `openArchive`; uploads refused), as the actor may read the run. A run object serves them for its run once it is not live (statewalker/statewalker-fsm#389).
