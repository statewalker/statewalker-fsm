---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

The view objects and their React renderer are local copies of statewalker-shared's shared-views
(`src/view-objects` in fsm-process.core) and shared-views-react (`src/view-renderer` in
fsm-process.view.react), so neither package depends on statewalker-shared. Each is a `views` subpath of its
own: `@statewalker/fsm-process.core/views` (`ClientStub`, `ViewHub`, `serve`, ...) and
`@statewalker/fsm-process.view.react/views` (`ViewsSurfaces`, `SurfaceMirror`,
`ComponentRegistry`, ...); the main entries do not re-export them. Left out of the
copy: continuous bindings and the hub's snapshots, which nothing used.
