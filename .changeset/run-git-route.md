---
"@statewalker/fsm.process": minor
---

A `RunObject` serves its run repository over git protocol v2 at `…/<run>/git/…`, next to `…/<run>/bundle` (statewalker-fsm#490): upload-pack only (receive-pack and protocol v0 are refused), shallow fetches and the `blob:none` filter allowed, objects served by id, checked for `run.restore` as the bundle is. The run's branch is served as `main` (an alternative's too). An archived run's object refuses the route (409 `ArchivedRunError`): its run is still copied from its bundle. The route's path and protocol have one definition (`RUN_GIT`, `RUN_GIT_PROTOCOL`, `runGitUrl`, `runGitPath`), and the vcs layer gains `RunVcs.uploadPack`.
