The maintainer asked to grill item `number` into shape. Call the Skill tool twice, for "grilling" and "domain-modeling", and follow them. When those skills are not installed, do the same by hand: ask the maintainer a round of at most three specific questions at a time with the `ask` tool (a `questions` schema of string fields), sharpen the domain terms against `GLOSSARY.md`, and go on until the request is clear enough to act on.

As decisions land, update `GLOSSARY.md` and the ADRs under `docs/adr/` in the repository (`repo` variable) inline, and commit them there.

Write `grill.md` with `## Established` (every decision made, one per line) and `## Open` (questions left, or "- none").
