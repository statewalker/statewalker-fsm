---
"@statewalker/fsm-process.core": patch
---

The OPFS run store looks each path up once: it caches folder and file handles instead of walking every path from the OPFS root, and stays correct when another context removes what it cached. Engine scenarios on OPFS run about twice as fast. It now depends on `@statewalker/webrun-files` rather than `@statewalker/webrun-files-browser`.
