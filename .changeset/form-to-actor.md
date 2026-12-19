---
"@statewalker/fsm.process": minor
---

`ctx.form(id, { to })` addresses a form to one actor, such as the person who answered an earlier form (statewalker/statewalker-fsm#433).
- **Stored.** The envelope's addressee gets `actors: [{ kind, id }]`. Snapshots and history entries without it read as before.
- **Who may answer.** Only that actor, and only while it still passes the ask's `kinds` and `roles`. `to` narrows the addressee and never widens it.
- **When the actor has left the role,** nobody can answer. The form waits for its deadline or its withdrawal, and the run's log says so when the form opens.
- **Bad values fail the visit** (check `ask`): a `to` that is not an actor, such as a `"deadline"` answeredBy, or one of a kind the ask does not take. A chart cannot declare `actors` (rule H1).
