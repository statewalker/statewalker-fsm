Read item.md, then the repository's glossary, the ADRs in the area and the code concerned. `## Codebase`: what is relevant to the request. `## Redundancy`: search for an existing implementation of the requested behavior by domain concept, not just the request's wording; report where you looked and what you found. `## Prior rejection`: read .out-of-scope/*.md and name any that resembles this request, else None. Change nothing in the repository.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the file `item.md` (`Read` it): The full issue or PR, and what prior triage notes settled, asked and got answered.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.

## What to produce

- Write the file `findings.md`: What the codebase says about the request: summary, redundancy search and where it looked, resembling prior rejections. It has the headings `## Codebase`, `## Redundancy`, `## Prior rejection`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `explored`: The triager's findings passed the check. It needs `findings.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
