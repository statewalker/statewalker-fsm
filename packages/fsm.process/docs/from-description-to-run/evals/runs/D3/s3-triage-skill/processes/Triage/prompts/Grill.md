First judge whether the request needs fleshing out for the state in targetState; when it does not, claim notNeeded. Otherwise: Call the Skill tool twice, for "grilling" and "domain-modeling". Add what the maintainer's last answers resolve to grillNotes.md, sharpen the domain terms, and update GLOSSARY.md and the ADRs in the repository as decisions land. Then return the next round of questions in grillQuestions, never one already resolved; or claim shaped when the request is fully specified, with everything resolved in grillNotes.md.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the project repository.
- the file `item.md` (`Read` it): The full item: body, comments, labels, author, dates and, for a PR, the diff.
- the file `findings.md` (`Read` it): What the codebase and earlier triage say of the request.
- the file `verification.md` (`Read` it): What was run to verify the claim and what happened, with the code path when confirmed.
- the variable `direction` (through `read_data`): The maintainer's direction in their words, possibly empty.
- the file `grillNotes.md` (`Read` it): Everything resolved during grilling. It may be absent: then go on without it.
- the variable `grillQuestions` (through `read_data`): The current round of questions to the maintainer. It may be absent: then go on without it.
- the variable `grillAnswers` (through `read_data`): The maintainer's answers to the current round. It may be absent: then go on without it.
- the variable `targetState` (through `read_data`): The state role the item is to get.

## What to produce

- Return the variable `grillQuestions` through `submit_outputs`: The current round of questions to the maintainer. Plain text.
- Write the file `grillNotes.md`: Everything resolved during grilling. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `shaped`: The agent found the request fully specified. It needs `grillNotes.md`.
  - `questionsRaised`: The agent raised a round of questions. It needs `grillQuestions`.
  - `notNeeded`: The agent found that the request needs no fleshing out.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
