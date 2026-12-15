---
"@statewalker/fsm-process.core": patch
---

An agent state gets only the tools its chart lists: the `claude` preset passes the state's own tools as `--tools` (the new `{ownTools}` placeholder), so a tool the chart does not list does not exist for the agent (#307). The build warns (A1) about an agent state with file outputs and no tool that writes files, and the Summarize example's Draft lists `Write` (#300).
