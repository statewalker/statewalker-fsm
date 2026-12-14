---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

The explorer's `runs` surface is paged (statewalker/statewalker-fsm#231, the human's decision):
`runs` holds the newest runs, a page of `RUNS_PAGE` (100) at first, and `page: { total, next? }`;
the action `more { cursor: next }` adds the next page (rows added stay while newer runs come in
on top). `createExplorer` takes `runsPage`. `RunList` shows "N of total runs" and More; the
debugger app's target picker offers "More runs…" and keeps a run named in the URL selectable.
