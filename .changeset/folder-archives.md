---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

A folder of a run downloads as one archive (statewalker-root#649): `history.openArchive(run, uri, { actor, format })` opens an instance whole (`run:<instance>`), a folder of its data or inputs (`run:<instance>/data/…`), or the shared data (`run:shared/…`) as zip or tar.gz, written on the fly by webrun-vcs's `git archive` writers and streamed, never held whole; `?at=<stamp>` gives the folder as it was at a history entry, LFS files read through their objects. It needs `run.read`. Transfer streams carry it (`fileTransfersClient(port).openArchive(uri, { format })`), every engine host serves it, and the explorer's run view has a download per instance (`ExplorerHost.openArchive`).
