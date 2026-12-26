Recommend an outcome for the item to the maintainer, from `item` and `context`.

Return the variable `recommendation`:

- `category`: `bug` or `enhancement`.
- `outcome`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `alreadyImplemented` or
  `rejected` (the last two close the item as wontfix). When `context.existingImplementation` names where
  the requested behaviour already lives, it is `alreadyImplemented`. For a PR the states read against the
  attached code: `ready-for-agent` means an agent takes the next step on the diff, `ready-for-human`
  means a person can merge it.
- `reasoning`: why this category and state. Say so when `context.priorRejection` resembles the request.
- `codebase`: a brief summary of the code relevant to the request, including whether it is already
  implemented and where that was looked for.
- `needsGrilling`: true when the request still needs fleshing out.
- `implementedAt`: where the change lives; give it for `alreadyImplemented` only.

Do not ask again what `context.established` already resolved. Return `event`: `recommended`.
