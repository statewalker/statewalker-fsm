---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

Ending and restarting runs from the explorer and the debugger (statewalker/statewalker-root#768).
- **Explorer**: the run surface has a `terminate` action beside `cancel` (`EXPLORER_ACTIONS.terminate`, input `TerminateInput`, which names the run shown). The run view shows a "Terminate the run" button.
- **Debugger**: the toolbar has `cancel` and `terminate` actions on a live run, with "Cancel" and "Terminate" buttons.
- **Restart from here opens the alternative.** The toolbar model's `started` now also names the run a Restart from here created, so the debugger opens it, as it opens a run a Start created.
