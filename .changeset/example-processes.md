---
"@statewalker/fsm-process.core": minor
---

Example processes that run on their own and talk to the user through forms
(statewalker-root#769).
- **`fsm-process run`** gains `--answers <file>`, which answers open requests from a scripted
  answer file (`{ "answers": [{ request, value } | { request, decline }] }`, owned by
  `hitl/answer-script.ts`: `decodeAnswerScript`, `encodeAnswerScript`, `answerScriptPlayer`). It
  gains `--forms`, which asks each open request field by field in the terminal. And `start`,
  `answer` and `run` gain `--agent claude|codex|scripted|<command template>`; the default is the
  processes' scripted stand-ins.
- **Agents on the hosts:** `createNodeHost` and `createBrowserEngineHost` take
  `agents: (loader) => AgentStates`.
- **A hosted run's `answer`** waits for the request surface's version before it writes, so a fast
  answer is no longer refused `stale`.
- **`examples/processes`** holds six examples (deterministic, with sub-processes, and with agent
  states run through a CLI agent), each with a README and scripted answers. `pnpm example <Name>`
  runs any of them from a terminal.
