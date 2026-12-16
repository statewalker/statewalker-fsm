---
"@statewalker/fsm.process": minor
"@statewalker/fsm.process.view-shadcn": minor
---

The view objects and their React renderer are statewalker/webrun-views' packages: `@statewalker/fsm.process` depends on `@statewalker/webrun-views` (`ClientStub`, `ViewHub`, `serve`, schema forms, ...) and `@statewalker/fsm.process.view-shadcn` on `@statewalker/webrun-views-react` (`ViewsSurfaces`, `SurfaceMirror`, `createRegistry`, ...), which draws with shadcn/ui. Neither package has a `./views` entry any more, and the main entries do not re-export them.
