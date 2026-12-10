---
"@statewalker/fsm-process.core": minor
---

`resumeRunning(api, actor)`: at a host's start, opens through the engine API every run the index
shows running that the engine does not advance yet, skipping runs another host holds.
`RunLockedError` moves to the main entry (the Node entry still exports it). The explorer app
resumes the runs a reload left running (statewalker/statewalker-fsm#124).
