Call the Skill tool twice, for "grilling" and "domain-modeling". Ask the maintainer a round of questions at a time, never one already resolved in item.md or grilling.md. Sharpen domain terms and update GLOSSARY.md and the ADRs in the repository inline as decisions land. Write `## Settled` (everything resolved), `## Still open` (None when nothing is) and `## Documents updated` (the files changed, or None).

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the file `item.md` (`Read` it): The full issue or PR, and what prior triage notes settled, asked and got answered.
- the file `findings.md` (`Read` it): What the codebase says about the request: summary, redundancy search and where it looked, resembling prior rejections.
- the file `verification.md` (`Read` it): What was run, what happened, and what it means for the outcome. It may be absent: then go on without it.
- the file `grilling.md` (`Read` it): What the grilling settled, what is still open, and the glossary and ADR files updated. It may be absent: then go on without it.
- the variable `maintainerNote` (through `read_data`): What the maintainer added to the direction.

## What to produce

- Write the file `grilling.md`: What the grilling settled, what is still open, and the glossary and ADR files updated. It has the headings `## Settled`, `## Still open`, `## Documents updated`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `grilled`: The triager's grilling record passed the check. It needs `grilling.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

You may ask a person a question with the `ask` tool when the work cannot go on without their answer.
