The maintainer asked to grill this request into shape. Call the Skill tool twice, for `grilling` and `domain-modeling`, and follow them. When those skills are not available, grill it yourself: find the decisions the request leaves open and the domain terms it uses loosely.

Ask the maintainer one round of questions at a time with the `ask` tool (one call per round, a `questions` schema with one string field per question). After each answer, record what was decided. Stop when the request is in shape or the maintainer declines a round.

The project's glossary is `GLOSSARY.md` in the repository in `repo`. When a term is sharpened, read that file, and write the whole updated glossary to `GLOSSARY.md` here (the project's own path). An architectural decision that lands goes into `grill.md` as a proposed ADR (title and decision).

Write `grill.md` with `## Established`: one `- ` line per decision or answer that landed, and `## Open` for what is still undecided.
