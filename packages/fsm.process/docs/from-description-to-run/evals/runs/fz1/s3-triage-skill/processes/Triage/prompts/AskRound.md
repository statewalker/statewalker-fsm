Call the `Skill` tool twice, for "grilling" and for "domain-modeling", and use them to write the next round of questions for the maintainer. If a skill is not installed, go on without it: ask about what is still undecided, starting with what other decisions depend on, and about words used in two senses or against the glossary.

Do not ask the maintainer anything yourself: the questions are shown to them after this step, whatever a skill says. Do not change the repository (`repository`; `glossaryPath` and `adrFolder` are relative to it): only read it.

Read the input files. Write `rounds.json`: every earlier round exactly as it is, then one new round:

```
{ "rounds": [ …, { "round": <its position, from 1>, "questions": ["…"] } ] }
```

- If the last round in `rounds.json` has no `answers`, it is your own earlier try: replace it.
- Ask only what the code, the item and the earlier decisions do not answer. Never repeat a question of an earlier round, or one that `notes.json` lists as answered or resolved.
- Each question stands on its own, is one line long, and can be answered in one line. Give your recommended answer in it when you have one.
- When everything seems settled, ask the one question that would confirm it.
