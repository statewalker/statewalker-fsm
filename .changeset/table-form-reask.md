---
"@statewalker/fsm.process": minor
---

A table form leaf asks its form again when an answer satisfies no rule, instead of waiting forever.
- **When.** A table leaf with `asks`, no `agent` block, whose rules test an answer (`forms.<id>.value`): once such a form is answered or declined, none of the leaf's forms is open and no rule holds, the table fires `reask`. The chart gets the event and the transition `[<State>, "reask", <State>]` unless it routes that event itself, so the leaf is entered again and its forms open anew. A re-ask and its exhaustion do not check the visit's declared outputs.
- **Why it says so.** The step's `facts` are `{ reason, form, round }`. The reason is the `message` of the first rule that tests the form, else `The answer did not satisfy: <its when>`. The re-opened form's message gets the reason appended, unless the message shows `${state.reason}` itself.
- **Bounds.** The askings are counted in `<State>_rounds`, reset when an event fires. Without `rounds` the form is asked without limit (a person can always decline). `rounds` are now allowed on such form leaves: `onExhausted` fires once `max` answers satisfied no rule.
- **`state.reason`** in every table expression and `${}`: on a first visit the reason of the step that entered the state, on a later one how its previous visit ended; `""` when none.
- The Newsletter example's Plan asks its outline again when it names no section.
