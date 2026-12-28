---
"@statewalker/fsm.process": minor
---

A request may say `declinable: false`: an offer that takes no decline, such as "cancel this" shown while children work or a timer runs. A decline of it is refused, and it stays open until it is used or its state ends; the generated form and the terminal show no way to decline it. Requests without it are unchanged.

`validate`'s D5 counts a cell that one leaf of a composite writes and another leaf of it reads as shared, whoever else reads it.
