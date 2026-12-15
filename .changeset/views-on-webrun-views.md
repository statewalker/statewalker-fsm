---
"@statewalker/fsm.process": minor
"@statewalker/fsm.process.view-shadcn": minor
---

The view objects and their React renderer are statewalker/webrun-views' packages: `@statewalker/fsm.process` depends on `@statewalker/webrun-views` (`ClientStub`, `ViewHub`, `serve`, ...) and `@statewalker/fsm.process.view-shadcn` on `@statewalker/webrun-views-react` (`ViewsSurfaces`, `SurfaceMirror`, `ComponentRegistry`, ...). `@statewalker/fsm.process.view-shadcn/views` re-exports the renderer drawn in the shadcn look: its basic components and its chrome (`shadcnChrome`), registered through the renderer's registry (`createRegistry`). The main entries do not re-export them.
