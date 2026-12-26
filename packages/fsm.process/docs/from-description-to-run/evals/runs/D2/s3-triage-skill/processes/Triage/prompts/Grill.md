Call the Skill tool twice, for "grilling" and "domain-modeling". Record in grilling.md what the last answers (grillAnswers to grillQuestions) resolved, keeping what it already holds. Sharpen domain terms, updating GLOSSARY.md and the ADRs in repo as decisions land, and name each file changed in grilling.md. Then return the next round of questions in grillQuestions, never one already resolved there or in item.md's prior triage notes; or, when the request is in shape, finish.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the file `item.md` (`Read` it): The full issue or PR, and what its prior triage notes resolved and still ask.
- the file `context.md` (`Read` it): The relevant code, the redundancy check and the prior-rejection check.
- the file `verification.md` (`Read` it): What was run to check the claim, and what happened.
- the variable `direction` (through `read_data`): What else the maintainer directed.
- the file `grilling.md` (`Read` it): Everything resolved during grilling, and the glossary and ADR files changed. It may be absent: then go on without it.
- the variable `grillQuestions` (through `read_data`): The current round of questions. It may be absent: then go on without it.
- the variable `grillAnswers` (through `read_data`): The maintainer's answers to the round. It may be absent: then go on without it.

## What to produce

- Write the file `grilling.md`: Everything resolved during grilling, and the glossary and ADR files changed. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `grillQuestions` through `submit_outputs`: The current round of questions. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `roundAsked`: The request still has open questions. It needs `grillQuestions`, `grilling.md`.
  - `shaped`: The request is fleshed out. It needs `grilling.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
