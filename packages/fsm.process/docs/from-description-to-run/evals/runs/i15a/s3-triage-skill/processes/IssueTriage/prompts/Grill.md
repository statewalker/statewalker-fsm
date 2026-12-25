The request of item `itemNo` needs fleshing out before a brief can be written; `assessment.md` holds what is known, `note` any direction from the maintainer. The codebase is the `repo` folder (read only).

Call the Skill tool twice, for "grilling" and "domain-modeling", and follow them. If those skills are not available, grill without them: ask the maintainer a round of questions at a time with the `ask` tool (a `message` and a flat JSON `schema` of string fields, one field per question), sharpen the domain terms, and go on until the request is specific enough to brief or nothing more can be resolved.

As decisions land, update the glossary and ADRs: read `GLOSSARY.md` and `docs/adr/` from the repo, and write the updated `GLOSSARY.md` and any new or changed `docs/adr/<NNNN>-<slug>.md` here, at the same relative paths (do not write into `repo`).

Write `grilling.md` with a `## Resolved` section (one line per decision taken, with the maintainer's answer) and a `## Open` section (questions still unanswered, or "None.").
