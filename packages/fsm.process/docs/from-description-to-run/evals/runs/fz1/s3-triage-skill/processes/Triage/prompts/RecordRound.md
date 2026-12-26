Read the variables with `read_data` and the input files. `roundAnswers.answers` is the maintainer's answer to the last round of `rounds.json`.

Call the `Skill` tool for "domain-modeling" (and "grilling" if you need it); if it is not installed, go on without it. Ask nobody anything.

1. Match the answers to the round's questions.
2. Write down the decisions that follow from them, and only those.
3. For each decision that settles a domain term, update the glossary; for each that settles an architectural choice, write or update an ADR in the format of the existing ones. Both in the folder `repository`, where the repository already keeps them; when it keeps none, `glossaryPath` and `adrFolder` (relative to it). Leave them uncommitted, and touch nothing else. On a later visit, look at what you changed before (`git -C <repository> status --short`) and do not write a decision twice.

If the folder `repository` does not exist, write nothing.

Write `rounds.json` with the earlier rounds and the last round's `questions` unchanged, and the last round completed:

```
{
  "round": 1, "questions": ["…"],
  "answers": ["<one per question, copied from roundAnswers.answers>"],
  "inShape": <roundAnswers.inShape>,
  "decisions": [ { "decision": "<one sentence>", "settles": "term", "file": "GLOSSARY.md" } ],
  "filesChanged": ["GLOSSARY.md"]
}
```

- An answer the maintainer left to the reporter is exactly "only the reporter can answer", and leads to no decision.
- `settles` is `term`, `architecture` or `other`; `file` is the glossary or ADR that holds it, null for `other`.
- `filesChanged` lists the repository files changed for this round, relative to the repository.
