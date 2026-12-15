---
"@statewalker/fsm.process": minor
"@statewalker/fsm.process.view-shadcn": minor
---

The view objects and their React renderer are local copies of statewalker-shared's shared-views
(`src/view-objects` in fsm.process) and shared-views-react (`src/view-renderer` in
fsm.process.view-shadcn), so neither package depends on statewalker-shared. Each is a `views` subpath of its
own: `@statewalker/fsm.process/views` (`ClientStub`, `ViewHub`, `serve`, ...) and
`@statewalker/fsm.process.view-shadcn/views` (`ViewsSurfaces`, `SurfaceMirror`,
`ComponentRegistry`, ...); the main entries do not re-export them. Left out of the
copy: continuous bindings and the hub's snapshots, which nothing used.
