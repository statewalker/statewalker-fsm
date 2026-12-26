# Waits, deadlines, timers

- A fixed wait: `after: { "15m": "expired" }` on the waiting state; `at: { "order.dueAt": "due" }` fires at the time a variable holds.
- A leaf `"timeout": "10m"` sends `timedOut` (unrouted: `failed`), routed in the leaf's own parent; a child ending on it has not failed (children.md).
- A wait the tests must shorten: a parameter (`replyWindowMs`, the source's value as its `default` in process.json) read by a clock trigger; paths pass `"params": { "replyWindowMs": 1000 }`.
- A deadline the source gives as a date: a start parameter in epoch milliseconds compared with now by a clock trigger; paths give it as `"$NOW+<ms>"` (the time the path starts).

A deadline from a parameter, ended early by an answer: `example/processes/Talk` `Confirm` (path `unconfirmed`).

- **A reply from someone outside the run** ("goes back to the queue once the customer answers"): when the source names the state the work returns to, it is a wait (an `asks` for that person with a timer for no reply, the answer going back to that state); when the reply starts the work anew, it is an end the run stops at (`needsInfo`). Name the choice in `MAPPING.md` and `RESULT.md`.
- **Answered within a window, else the next person**: per person a leaf with an `approval` ask and a clock trigger on `state:enteredAt` plus the window parameter; a reject, a decline or `expired` goes to the next person's leaf, the last one's to the source's end for nobody answering.
- A person's availability ("the reviewer is away") is a wait, never a state.
