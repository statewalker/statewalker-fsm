Read OUT-OF-SCOPE.md in docs and record the rejection of itemRef in repo's `.out-of-scope/` as it asks, from item.md and, where present, context.md, grilling.md and direction. Return the file's path in the repository in outOfScopeFile and its text, as written, in rejection.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- `docs` (a start parameter, through `read_data`): The folder of the skill's reference docs, AGENT-BRIEF.md and OUT-OF-SCOPE.md.
- the variable `itemRef` (through `read_data`): The issue or PR, such as #42.
- the file `item.md` (`Read` it): The full issue or PR, and what its prior triage notes resolved and still ask.
- the file `context.md` (`Read` it): The relevant code, the redundancy check and the prior-rejection check. It may be absent: then go on without it.
- the file `verification.md` (`Read` it): What was run to check the claim, and what happened. It may be absent: then go on without it.
- the file `grilling.md` (`Read` it): Everything resolved during grilling, and the glossary and ADR files changed. It may be absent: then go on without it.
- the variable `direction` (through `read_data`): What else the maintainer directed. It may be absent: then go on without it.

## What to produce

- Return the variable `outOfScopeFile` through `submit_outputs`: The path of the rejection's record in the repository. Plain text.
- Return the variable `rejection` through `submit_outputs`: The text of the rejection's record. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `rejectionRecorded`: The out-of-scope record passed the check. It needs `outOfScopeFile`, `rejection`. The run checks: `outputs.outOfScopeFile.startsWith(".out-of-scope/")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
