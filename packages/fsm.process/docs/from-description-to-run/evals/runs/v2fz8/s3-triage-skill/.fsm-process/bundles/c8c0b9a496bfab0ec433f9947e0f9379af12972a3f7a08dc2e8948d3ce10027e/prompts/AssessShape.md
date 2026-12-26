Read `itemContent`, `direction`, `openQuestions`, `grillingDecisions` and `grillingStopped` with `read_data`.

Judge what the directed state still depends on: for `ready-for-agent`, everything an agent would have to guess; for `ready-for-human`, what the human needs to start; for any other state, what the maintainer wanted grilled.

Return `stillBlocking`, empty when the request is in shape.

Return the variable `event`, one of:

- `inShape`: nothing the directed outcome depends on is still open, whether or not the maintainer said to stop.
- `cutShort`: something is still open and `grillingStopped` is true.
- `anotherRound`: something is still open and `grillingStopped` is false; there is no limit on rounds.
