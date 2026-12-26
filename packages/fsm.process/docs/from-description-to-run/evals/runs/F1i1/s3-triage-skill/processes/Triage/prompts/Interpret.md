Read the `ask` variable: what the maintainer typed when invoking triage, in natural language.
Interpret it; do not act on it yet and do not query the tracker.

Return `event`:

- `referenceNamed` when it names one issue or PR by number ("Let's look at #42", "Move #42 to
  ready-for-agent"). Also return `number`; `namedState`, the state the maintainer asks to move it
  to (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), empty when
  they ask for none; `instruction`, whatever else they said about it (for example a category),
  empty when nothing; and `listState` empty.
- `listAsked` otherwise. Return `listState`: the state when they ask for the requests in one state
  ("What's ready for agents to pick up?" is `ready-for-agent`); empty when they ask what needs
  their attention, or when the ask names nothing more precise.

Set `namedState` only when the maintainer asks for a move, never from a guess about what the
request deserves.
