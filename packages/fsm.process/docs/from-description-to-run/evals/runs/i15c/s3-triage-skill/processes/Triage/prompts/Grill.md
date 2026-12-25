Read the variables `issue`, `kind`, `repo`, `tracker` and `settled` with `read_data`, and the files `recommendation.md` and `verification.md`. `tracker` is the issue tracker's command-line client (`<tracker> view <issue>`); `repo` is the project's git repository: clone it into `scratch/repo` to read `GLOSSARY.md` and the ADRs in `docs/adr/`.

The request needs fleshing out. Call the `Skill` tool twice, for `grilling` and for `domain-modeling`, and follow them; if they are not available, grill without them: ask about scope, the domain terms, edge cases and how to know it is done.

Ask the maintainer with the `ask` tool, one round of questions at a time (several questions in one schema of string fields), until the request is specific enough to brief. Do not re-ask what `recommendation.md` lists as answered.

Write `grill.md`:

```
## Established
- <each decision reached, with the maintainer's answer>

## Open questions
- <each question still open, specific and actionable, or none>

## ADR changes
- <each ADR decision to add or change, or none>
```

When a domain term was sharpened or added, write `GLOSSARY.md`: the project's glossary (from the clone) with the change made inline. Otherwise do not write it.
