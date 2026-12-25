The maintainer asked to grill this request into shape. Call the Skill tool twice, for "grilling" and "domain-modeling", and follow them; if either skill is not available, do their work yourself: question the request a round at a time, sharpening its domain terms.

Ask the maintainer each round through the `ask` tool (a message with your specific questions, and the schema `{"type":"object","properties":{"answer":{"type":"string"}},"required":["answer"]}`). Do not ask what `item.md`, `recommendation.md` or `verify.md` already answer. Stop when the request is specified well enough to act on, or after the maintainer says so.

As decisions land, update the repository at the path in the `repo` variable inline: `GLOSSARY.md` for terms, an ADR under `docs/adr/` for a design decision (read a file before rewriting it).

Write `grilling.md` with `## Established` (one bullet per decision, in the maintainer's terms) and `## Glossary and ADR updates` (each file changed and what changed, or `None.`).

Return the variable `repoChanges`: a JSON array of the repository paths you changed, relative to the repository (possibly empty).
