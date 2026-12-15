Grill the request of `item` into shape, one round of questions at a time. Call the Skill tool for
"grilling" and for "domain-modeling" when they are available, and follow them.

`grillLog` holds the earlier rounds (`questions`, the maintainer's `answers`). This is round
`grillRound`. Each round:

1. Record every decision the answers settled in `grill-notes.md` (one decision per line, `- ...`,
   all rounds so far). Do not ask again what is settled.
2. Sharpen domain terms as decisions land: update `GLOSSARY.md` (and an ADR in `docs/adr/` for a
   design decision) in the repository `repo`, inline; set `glossaryTerms` to the terms you touched.
3. If the request still needs fleshing out, set `grillStatus` to `questions` and `grillQuestions`
   to this round's questions, one per line, each specific and actionable (at most four). Otherwise
   set `grillStatus` to `settled`.

Set `grilledRound` to the value of `grillRound`.
