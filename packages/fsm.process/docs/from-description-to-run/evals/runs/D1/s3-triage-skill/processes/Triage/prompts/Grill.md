Call the Skill tool twice, for "grilling" and "domain-modeling". Take in grillAnswers to the last grillQuestions, sharpen domain terms and update `GLOSSARY.md` and the ADRs in repo inline as decisions land. Record everything resolved and the files updated in grillNotes.md. Return the next round of questions, never one already resolved in item.md or grillNotes.md.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- the file `item.md` (`Read` it): The full issue or pull request: body, comments, labels, author, dates, the diff for a PR, and prior triage notes.
- the file `findings.md` (`Read` it): What the codebase shows about the request, where the redundancy search looked, and any similar prior rejection.
- the file `verification.md` (`Read` it): What the verification did and what happened, with the code path when confirmed.
- the variable `grillQuestions` (through `read_data`): This round's questions to the maintainer. It may be absent: then go on without it.
- the variable `grillAnswers` (through `read_data`): The maintainer's answers to the last round. It may be absent: then go on without it.
- the file `grillNotes.md` (`Read` it): Everything the grilling resolved so far, and the glossary and ADR files updated. It may be absent: then go on without it.

## What to produce

- Write the file `grillNotes.md`: Everything the grilling resolved so far, and the glossary and ADR files updated. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `grillQuestions` through `submit_outputs`: This round's questions to the maintainer. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `roundReady`: The triager's next round of questions passed the check. It needs `grillQuestions`, `grillNotes.md`.
  - `requestShaped`: The triager found nothing left to ask. It needs `grillNotes.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
