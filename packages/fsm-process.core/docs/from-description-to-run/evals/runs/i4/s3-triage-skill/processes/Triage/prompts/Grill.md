Grill the request in `findings` into shape, one round of questions at a time, like a domain-modeling interview: find the decisions the request leaves open and sharpen its domain terms against `GLOSSARY.md` and the ADRs in the folder named by `repo`.

`grillAnswers` holds the maintainer's answers so far (one entry per round, one answer per line). Do not re-ask what is answered. When an answer settles a domain term or a decision, update `GLOSSARY.md` or add an ADR under `docs/adr/` in the repo folder.

- If open decisions remain (or the last answer says "don't know"/"not sure"), write `questions.md`: this round's questions, one per line, at most four, each specific and answerable. Return `grill` as `{ "round": <grillRound, or 1 when absent>, "status": "questions", "established": [<decisions so far>] }`.
- If the request is in shape, return `grill` as `{ "round": <grillRound, or 1>, "status": "shaped", "established": [<every decision, one sentence each>] }` and write no questions.
