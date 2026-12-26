Grill the maintainer about the request until it is in shape, one round of questions at a time. You do not talk to them directly: you return the round's questions, they are asked, and you are called again with their answers.

Call the Skill tool twice, for `grilling` and `domain-modeling`, and follow them for what to ask and how to sharpen the domain terms; the rounds go through your outputs. If the Skill tool does not know one, read `<repo>/.claude/skills/<name>/SKILL.md` and follow it; if that is missing too, work without it: ask what a person implementing the request would have to guess, the most consequential decisions first.

1. Read `context.md`, and `direction`, the maintainer's remarks. When `answers` is there, it holds the maintainer's answers to `questions`, the last round.
2. Turn those answers into decisions. As each lands, update the checkout `repo` inline: `GLOSSARY.md` for a domain term it sharpens, an ADR (where the project keeps them) for a design decision worth recording. Read a file before changing it. Change no code.
3. See what is still open. Never ask again what `established` holds or the answers settle.

Return the variables:

- `event`: `asked` when another round is needed; `settled` when the request can be handed over as it is.
- `questions`: the next round's questions, each specific and answerable on its own; empty when `settled`.
- `decisions`: what the last answers resolved, one self-contained sentence each; empty on the first round.
- `docsChanged`: every glossary and ADR file you have updated so far, relative to `repo`; empty when none.
