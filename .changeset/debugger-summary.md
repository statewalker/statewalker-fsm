---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

The debugger's first open of a run with many instances reads a page of snapshots, not every one
(statewalker/statewalker-fsm#279, the human's decision on #247 (b)). A Debug session's view
(`DebugSessionView.instances`) gives the instances in focus a page at a time (`SESSION_INSTANCES`,
100, in instance order, the picked one too) with `total`, and its watches are evaluated over them;
`createEngineApi` takes `sessionInstances`. The run tree, the timeline's groups and the chart's
instances (now the root, the picked one and those with an active path) come from an instance
index (`instanceIndex`): an ended run's from its ended-instances summary, whose lines now name each
instance's process, definition and parent. `history.restoreInstances` restores chosen instances at
the run's end, and `history.endedSummary` reads the summary. The watches
panel's model gains `page: { shown, total }`, and the panel says when its watches cover a page of
the instances in focus. A run stopped between commits keeps its whole restore for its latest view.
