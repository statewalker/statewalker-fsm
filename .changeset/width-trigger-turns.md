---
"@statewalker/fsm-process.core": patch
---

A run with thousands of children side by side no longer costs CPU that grows with the square of its children (statewalker/statewalker-fsm#272). A trigger is evaluated once for all the changes made to its data in one turn of the event loop, not once per change, so a join over `child:*` reads its children once per burst of changes. The first evaluation, when the visit's handlers finish, and timer wake-ups stay immediate. A child finds its spawn job, and a new child's id is checked against the recorded ones, through an index rather than a walk of every job. The scale work counts `triggerInputs`, the values and entries handed to evaluations, and the CI sweeps check that it grows linearly.
