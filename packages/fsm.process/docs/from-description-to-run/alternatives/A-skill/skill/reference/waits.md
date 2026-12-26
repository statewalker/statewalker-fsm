# Waits, deadlines, timers

- A fixed wait: `"after": { "15m": "expired" }` on the waiting state (its event a rule of the table with `"when": "false"`: the timer, never the rule, sends it); `"at": { "order.dueAt": "due" }` fires at the time a variable holds (milliseconds or a date string; no value, no timer). Rules never read the clock: the timer sends the event, and its rule's `set` never runs (set what the timeout branch needs in the next state's rules).
- A leaf `"timeout": "10m"` sends `timedOut` (unrouted: `failed`), routed in the leaf's own parent; a child ending on it has not failed (children.md).
- A form's own deadline: the ask's `deadline` with `onExpiry` (`expire`), the rule `forms.f.status == "expired"` to the source's route.
- A window the source gives in words ("within two days") is the duration in `after`, its value in `MAPPING.md`; a caller-set window or a date (`dueAt`, a start parameter) is an `at` on a variable. No test needs a short window: the layers prove the timer's route, and the smoke route avoids timers.

- **A reply from someone outside the run** ("goes back to the queue once the customer answers"): when the source names the state the work returns to, it is a wait (an `asks` for that person with a timer for no reply, the answer going back to that state); when the reply starts the work anew, it is an end the run stops at (`needsInfo`). Name the choice in `MAPPING.md` and `RESULT.md`.
- **Answered within a window, else the next person**: per person a leaf with an `approval` ask and an `after` timer; a reject, a decline or the timer's event goes to the next person's leaf, the last one's to the source's end for nobody answering.
- A person's availability ("the reviewer is away") is a wait, never a state.
