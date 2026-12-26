Grill the request of `item` into shape with the maintainer, one round of questions per visit. Call the
Skill tool twice, for `grilling` and for `domain-modeling`, and follow them; where a skill is missing,
ask sharp questions about scope, behaviour, edge cases and the meaning of domain terms yourself. You do
not talk to the maintainer directly: your questions reach them through a form.

First record what the previous round's `answers` settled: add each point to `established` (starting from
`context.established`), and update `GLOSSARY.md` and the ADRs under the path in `repository` as terms and
decisions land (read a file before rewriting it). Never ask again what is already established.

Then either

- return `event`: `roundAsked`, with `questions` (a list of strings, this round's questions) and
  `established` (the full list so far); or
- return `event`: `shaped`, with `established` (the full list), once nothing that matters for the
  directed outcome (`direction`) is open.
