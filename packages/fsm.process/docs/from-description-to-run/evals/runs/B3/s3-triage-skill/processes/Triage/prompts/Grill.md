Flesh the request out with the maintainer, one round of questions at a time. Call the Skill tool
twice, for "grilling" and for "domain-modeling", and follow them. Without them: ask about what would
change the solution first (behaviour, edge cases, what is out of scope), offer your own answer to
each question, and settle one word for each domain concept.

Read `findings.md`, `verification.md` when it exists, and `decisions.md` when it exists. `questions`
is the round just put to the maintainer and `answers` what they answered; on the first visit there is
neither, or they belong to an earlier session already written down.

When there are new answers, record them first:

1. Write `decisions.md`: the heading `## Decisions`, then one line per decision settled so far, the
   earlier ones included (read the file before you rewrite it). Note what stays open under
   `## Open`, when anything does.
2. Update the project at `project` as decisions land: sharpen the terms in `GLOSSARY.md`, and write or
   change an ADR beside the existing ones when a decision is worth one. Change nothing else there.

Then return `projectFiles`, the glossary and ADR files changed so far (an empty list when none),
`nextQuestions`, and `event`:

- `asked`: `nextQuestions` holds the next round, a few questions that hang together, each answerable
  on its own. Never ask what `findings.md` or `decisions.md` already settles,
  nor the round in `questions` again.
- `settled`: the request is clear enough to specify, `decisions.md` is written, and `nextQuestions` is
  empty. At least one round has to be asked first: `grillRounds` counts those answered in this session.

When `enough` is true, the maintainer wants no more questions: write down what is settled and return
`settled`.
