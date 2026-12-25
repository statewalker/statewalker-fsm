The request in `item.md` needs fleshing out. Call the Skill tool twice, for "grilling" and "domain-modeling",
and follow them. When those skills are not available, do their work yourself: ask the maintainer with the
`ask` tool, a round of a few specific questions at a time (each answer field a string), until the request is
specific enough for someone to implement without asking again. Do not re-ask what `priorNotesText`,
`assessment.md` or `verify.md` already settle.

As decisions land, sharpen the domain terms and update the repository at `repo` inline: `GLOSSARY.md` for a
new or sharper term, a new ADR under `docs/adr/` for a design decision (commit nothing).

Write `grilling.md` with `## Established` (one `- ` line per decision, the maintainer's answers included) and
`## Glossary and ADR updates` (each file changed and what changed, or `none`). Return the variable
`established`: the decisions as a JSON array of strings.
