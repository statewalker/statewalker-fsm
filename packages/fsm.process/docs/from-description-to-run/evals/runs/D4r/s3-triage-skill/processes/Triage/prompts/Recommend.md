From item.md and context.md, recommend one category and one state. A request already implemented is wontfix-implemented. When there are prior triage notes, give the updated picture: what is settled, what the reporter answered, what is still open. Surface any resembling prior rejection.

## What to read

- the file `item.md` (`Read` it): The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff.
- the file `context.md` (`Read` it): What the codebase, the earlier rejections and the earlier triage notes say of the request.

## What to produce

- Write the file `recommendation.md`: The category and state recommended, the reasoning and the codebase summary. It has the headings `## Recommendation`, `## Reasoning`, `## Codebase summary`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `category` through `submit_outputs`: The item's category role. Exactly one of `bug`, `enhancement`.
- Return the variable `outcome` through `submit_outputs`: The state role to apply; wontfix says why. Exactly one of `ready-for-agent`, `ready-for-human`, `needs-info`, `needs-triage`, `wontfix-implemented`, `wontfix-rejected`.
- Return the variable `event` through `submit_outputs`, one of:
  - `recommended`: The triager's recommendation passed the check. It needs `recommendation.md`, `category`, `outcome`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
