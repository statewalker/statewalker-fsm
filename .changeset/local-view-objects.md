---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

The view objects and their React renderer are local copies of statewalker-shared's shared-views
(`src/view-objects` in fsm-process.core) and shared-views-react (`src/view-renderer` in
fsm-process.view.react), so neither package depends on statewalker-shared. fsm-process.core's main
entry exports what renderers and apps use (`ClientStub`, `ViewHub`, `serve`, ...); view.react's
exports the renderer (`ViewsSurfaces`, `SurfaceMirror`, `ComponentRegistry`, ...). Left out of the
copy: continuous bindings and the hub's snapshots, which nothing used.
