Read `context.md` and recommend a category and an outcome for the item. The maintainer reads your recommendation and decides; nothing is verified or applied yet.

Categories: `bug`, something is broken; `enhancement`, a new feature or improvement.

Outcomes:

- `needs-triage`: the maintainer needs to evaluate it further;
- `needs-info`: it waits on the reporter for more information;
- `ready-for-agent`: fully specified, an agent can take it. For a pull request: a brief is attached and an agent takes the next step on the diff;
- `ready-for-human`: a person must implement it. For a pull request: ready for a person to merge;
- `wontfix-implemented`: the behaviour already exists, at `implementedAt`. Recommend it exactly when `implementedAt` is not empty;
- `wontfix-rejected`: it will not be actioned; a `priorRejection` that still holds speaks for it.

Take `established` as settled. `outstanding` lists what the reporter still owes.

Return the variables: `event`, `recommended`; `suggestedCategory`; `suggestedTarget`; `reasoning`, why, in a few sentences, naming any prior rejection; `summary`, a brief summary of the codebase relevant to the request, including whether it is already implemented.
