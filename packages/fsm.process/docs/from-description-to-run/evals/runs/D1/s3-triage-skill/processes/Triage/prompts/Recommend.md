Recommend from item.md and findings.md, saying whether the request is already implemented (then the state is wontfix) and naming any similar prior rejection. When hasPriorNotes, add an `## Updated picture` section: what was resolved, which outstanding questions the reporter has answered, what is still open. Do not re-ask resolved questions.

## What to read

- the file `item.md` (`Read` it): The full issue or pull request: body, comments, labels, author, dates, the diff for a PR, and prior triage notes.
- the file `findings.md` (`Read` it): What the codebase shows about the request, where the redundancy search looked, and any similar prior rejection.
- the variable `alreadyImplemented` (through `read_data`): Whether the requested behaviour already exists in the codebase.
- the variable `hasPriorNotes` (through `read_data`): Whether earlier triage notes exist on the item.
- the file `recommendation.md` (`Read` it): The recommended category and state with reasoning, the codebase summary, and the updated picture when resuming. It may be absent: then go on without it.

## What to produce

- Write the file `recommendation.md`: The recommended category and state with reasoning, the codebase summary, and the updated picture when resuming. It has the headings `## Recommendation`, `## Codebase summary`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `recommendedCategory` through `submit_outputs`: The category the triager recommends. Exactly one of `bug`, `enhancement`.
- Return the variable `recommendedState` through `submit_outputs`: The state the triager recommends. Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `event` through `submit_outputs`, one of:
  - `recommended`: The triager's recommendation passed the check. It needs `recommendation.md`, `recommendedCategory`, `recommendedState`. The run checks: `(!vars.alreadyImplemented || outputs.recommendedState == "wontfix") && (!vars.hasPriorNotes || hasHeading(files["recommendation.md"], "Updated picture"))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
