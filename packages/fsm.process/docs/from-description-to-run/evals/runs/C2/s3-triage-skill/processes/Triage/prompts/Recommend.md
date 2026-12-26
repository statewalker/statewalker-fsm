Recommend to the maintainer how to triage `item`, from `context.md` alone. Write `recommendation.md`:

- `## Recommendation`: the category and the state, in canonical role names.
- `## Reasoning`: why.
- `## Codebase summary`: brief, only what bears on the request, saying whether it is already implemented and where that was looked for (`searched`).
- `## Prior rejections`: only when `priorRejections` has any: each file and how it resembles the request.
- `## Since the last triage notes`: only when `priorNotes` is true: what was established, what the reporter has answered (`replied`), what is still open. Do not raise a resolved question again.

When `implementedAt` is not empty the state is `wontfix-implemented`, and the summary names that path as given.

Return `category` (`bug` or `enhancement`), `outcome` (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented` or `wontfix-rejected`) and `event`: `recommended`. For a PR, `ready-for-agent` means an agent should take the next step on the diff, `ready-for-human` that a human can merge it.
