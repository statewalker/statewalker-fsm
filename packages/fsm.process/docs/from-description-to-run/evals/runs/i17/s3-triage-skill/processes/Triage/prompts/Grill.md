Read `context.md`, `recommendation.md`, `verification.md` and the variables `item`, `category`, `target` and `repo` with `read_data`.

The request needs fleshing out. Call the Skill tool twice, for "grilling" and "domain-modeling"; if either skill is not available, work without it: ask the questions those skills would, sharpening the domain terms the request uses against `<repo>/GLOSSARY.md` and the ADRs in `<repo>/docs/adr/`.

Grill it into shape with the maintainer through the `ask` tool, a round of questions at a time, until the open points are decided. Don't re-ask questions the prior triage notes in context.md already resolved.

Write `grilling.md`:

```
## Decisions
- <one bullet per decision that landed>

## ADR notes
<a change an ADR needs, or "None.">
```

When a domain term was sharpened or added, write `GLOSSARY.md`: the whole of `<repo>/GLOSSARY.md` with the change applied (read `GLOSSARY.md` in your folder first if it exists).
