---
"@statewalker/fsm-process.core": minor
---

An agent call's mid-call `ask` survives a reload (statewalker/statewalker-fsm#152).
- **How it works.** For an adapter that declares `resumes: true` (the scripted adapter does), an ask whose form is open ends the call's turn. The turn's job outcome keeps its slice of the call's transcript, which `core/agent-transcript.ts` owns and versions. The visit waits on the form, a wait a reload restores. The next turn, the job `agent.<State>.<visit>.t<n>`, is a fresh call given `call.transcript`: the earlier turns, with the ask's answer as its tool result.
- **Across turns.** The call's files, usage, progress and ask numbering carry over. Writes to files that are not outputs are undone at the call's end.
- **Adapters that do not resume** keep their ask inside the call, as before.
