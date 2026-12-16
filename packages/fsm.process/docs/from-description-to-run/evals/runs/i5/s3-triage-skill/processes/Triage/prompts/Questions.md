Grill the request of `item` into shape, one round of questions at a time. Use the Skill tool for "grilling" and for
"domain-modeling" when they are available; otherwise grill as they would: sharp, specific questions about the behaviour,
the domain terms and the acceptance criteria.

`round` is this round's number; `grillLog` holds the earlier rounds' questions and the maintainer's answers. Do not
re-ask what is answered. When an answer settles a domain term or a decision, update `GLOSSARY.md` or add an ADR in
`docs/adr/` of the codebase folder in `repo`, inline.

- If the request is now in shape (behaviour, terms and acceptance criteria are clear), set `shaped` to `true` and write
  `grill.md`: everything established, one point per line starting with `- `.
- Otherwise write `questions.md` (at most four questions, one per line starting with `- `), update `grill.md` with what
  is established so far, and set `shaped` to `false`.

Always set `askedRound` to the input `round` (a number).
