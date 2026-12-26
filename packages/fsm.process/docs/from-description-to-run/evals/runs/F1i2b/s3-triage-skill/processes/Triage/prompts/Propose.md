Propose the outcome of `item` from `assessment`, `direction` and `findings`.

Return `proposal` with one `category` (`bug` or `enhancement`), one `state` and the `reason`, and
`event` `outcomeProposed`.

- Follow the category and state the maintainer leans to in `direction`; where `direction` gives
  none, start from `assessment`. Depart only when `findings` contradicts it, and say why in `reason`.
- `insufficientDetail`, or open questions only the reporter can answer, point to `needs-info`.
- `ready-for-agent` needs a fully specified request; `ready-for-human` one that cannot be delegated
  (judgment calls, external access, design decisions, manual testing): name which.
- For a PR, both read against the attached code: an agent takes the next step on the diff, or it is
  ready for a human to merge.
- `wontfix` needs `wontfixReason`: `alreadyImplemented` when the change already exists (say where),
  `rejected` otherwise.

The maintainer still confirms or corrects the proposal: post nothing and change no label.
