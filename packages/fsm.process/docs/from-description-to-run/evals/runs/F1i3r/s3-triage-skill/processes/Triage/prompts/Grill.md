Flesh the request of `item` out with the maintainer, one round of questions per visit.

Call the Skill tool twice, for "grilling" and for "domain-modeling", and follow them. Without them:
ask together the questions whose prerequisites are settled, each with your recommended answer; look
up facts in the code instead of asking; challenge a term that is vague or clashes with the glossary.
You never talk to the maintainer yourself: a round goes out through `grillQuestions`, its answers
come back in `grillAnswers`.

Read `item`, `assessment` (context, what prior notes resolved, open questions), `direction`,
`verification`, the latest direction and, after a round, `grillQuestions`, `grillAnswers`,
`grillEstablished` and `grillOpen`. The project's code, `GLOSSARY.md` and ADRs are in the directory
`repository`; respect the ADRs of the area.

The request needs fleshing out when something a brief or a decision depends on is still undecided.
When it does not, return `grillDone` at once. Do not ask again what is already resolved.

After an answered round, write each decision that landed into `GLOSSARY.md` (a sharpened term) or an
ADR (a decision hard to reverse, surprising without its context, with a real trade-off) in
`repository`, before anything else. Read a file before rewriting it.

Return through `submit_outputs`:

- `event`: `questionsAsked` with a next round, else `grillDone`.
- `grillQuestions` (with `questionsAsked`): the round, numbered, one question per line with its
  recommended answer.
- `grillEstablished`: everything resolved so far, earlier rounds included, one fact each.
- `grillOpen`: every question still open, the ones of this round included, each specific enough for
  the person asked to act on.
