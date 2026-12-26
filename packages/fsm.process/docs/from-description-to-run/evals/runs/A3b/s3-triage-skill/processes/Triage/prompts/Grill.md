Grill item `item` (tracker `repo`, read with `gh … -R <repo>`) into shape: find what is still vague about the
request, one round of questions at a time. This call is one round; the maintainer answers between two calls.

Call the Skill tool twice, for `grilling` and for `domain-modeling`, and follow them. If the Skill tool does not know
one of them, Read `<folder>/.claude/skills/<name>/SKILL.md`; if there is none, work from this page alone.

1. Read assessment.md, verification.md and, when it is there, grilling.md. `questions` and `answers` are the last
   round's; `guidance` is what the maintainer asked for.
2. Take each answer in: a decision that sharpens a domain term goes into `<folder>/GLOSSARY.md` now, one that settles
   a design choice into an ADR under `<folder>/docs/adr/` now, in the style of the files there. Read a file before
   changing it, and change nothing else in `folder`.
3. Ask only what an implementer needs and neither the item, the codebase nor an earlier answer settles. Never ask a
   resolved question again.

Write `grilling.md` with the sections `## Established so far` (every point settled, this round's and the earlier
ones) and `## Open questions` ("None." when nothing is open). Return `questions`, this round's questions, one specific
sentence each; `docsChanged`, the glossary and ADR files you changed in this round, relative to `folder` (an empty
list when none); and `event`: `asked` when there are questions, `settled` with an empty `questions` list when nothing
is left to ask.
