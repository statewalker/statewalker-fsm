The request in `#<item>` needs fleshing out before it can go to `target`. Call the Skill tool twice, for "grilling" and "domain-modeling" (when a skill is not installed, follow their intent yourself: hard, specific questions; precise domain terms). Grill the request into shape with the maintainer through the `ask` tool, one round of questions at a time, until the request is specified enough for its target. As decisions land, update `GLOSSARY.md` and the ADRs in `docs/adr/` of the repository at `repo` inline.

Write `grill.md` in this shape:

```
## Established

- <one decision per line>

## Glossary and ADR changes

- <file: what changed>, or "- none"
```
