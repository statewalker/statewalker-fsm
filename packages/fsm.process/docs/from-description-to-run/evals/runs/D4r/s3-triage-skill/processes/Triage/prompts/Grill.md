Call the Skill tool twice, for "grilling" and "domain-modeling". From the item, its context and the rounds in grillLog, sharpen the domain terms and update GLOSSARY.md and the ADRs in the repository as decisions land. When something is still open, return one round of questions in grillQuestions and end your turn: the maintainer's answers come back in grillLog. Never re-ask a resolved question. When nothing is open, write everything resolved in established.md.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the file `item.md` (`Read` it): The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff.
- the file `context.md` (`Read` it): What the codebase, the earlier rejections and the earlier triage notes say of the request.
- the file `verification.md` (`Read` it): What happened when the claim was checked, with the code path when confirmed. It may be absent: then go on without it.
- the variable `direction` (through `read_data`): What the maintainer adds to the direction.
- the variable `grillLog` (through `read_data`): Each round's questions and answers so far. It may be absent: then go on without it.

## What to produce

- Return the variable `grillQuestions` through `submit_outputs`: The current round's questions. Plain text.
- Write the file `established.md`: Everything resolved during grilling. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `roundAsked`: The triager asked a round of questions. It needs `grillQuestions`.
  - `grilled`: The triager wrote what the grilling established. It needs `established.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
