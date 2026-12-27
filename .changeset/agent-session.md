---
"@statewalker/fsm.process": minor
---

Agent states can go on in one conversation of a CLI agent: states of an instance whose
`agent.session` is the same name share it. The `claude` preset opens it with `--session-id` and
goes on with `--resume`, in the same working directory; other commands give the arguments
(`cliAdapter({ session })`, the `{sessionId}` placeholder). Each call reports its own cost, where a
resumed `claude` reports the conversation's total. The CLI keeps conversations in
`<home>/sessions`; `cliAdapter({ sessionsDir })` sets the folder. A conversation the CLI no longer
has is replaced by a new one, with a note in the call's events.
