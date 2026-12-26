---
"@statewalker/fsm.process": minor
---

Forms are declarative for every leaf. A leaf with `asks` and no handler opens its forms on entry
whether it has an events table or a trigger in `triggers/`: `${}` messages and field
descriptions, `defaults`, and, on a revisit, the reason its previous visit ended appended to the
message (unless the message shows `state.reason`). Its `write` and `spawn` are done the same way.
A trigger form leaf that routes `reask` to itself (`[<State>, "reask", <State>]`) opts into the
engine's re-ask: once its forms are answered or declined and its trigger proposes nothing, the
engine proposes `reask` ("The answer was not accepted."), counted in `<State>_rounds` (`rounds`
bound it), exempt from the outputs check. Validate checks such a leaf's entry (E1), no longer
asks a form leaf's handler for a dummy output (P4), refuses a composite that declares forms and
has no handler (H1), and knows the re-ask is the engine's (P10).
