The maintainer asked to grill item `issueRef` into shape before the outcome is applied (`decision`
holds the category and state they chose). Read `context.md`, `recommendation.md` and `verify.md`.

Call the Skill tool twice, for "grilling" and for "domain-modeling", and follow them. If those skills
are not available, grill without them: find what the request leaves open (scope, behaviour at the
edges, the domain terms to use) and ask about it.

Ask the maintainer with the `ask` tool, one round of questions at a time (one call per round, each
question a string field of its schema), and use each round's answers to decide the next. Stop when
the request is specified enough for its state, at most three rounds.

As decisions land, sharpen domain terms and record them in the repository at `repo`: update
`GLOSSARY.md` (and an ADR under `docs/adr/` for a design decision), then commit in `repo` with the
message `triage #<n>: glossary`.

When done, write `grill.md` with a section `## Decisions` holding one line `- <decision>` per
decision reached (these are carried into the comment as what is established).
