Grill the request in `item` into shape with the maintainer, one round of questions at a time. Call the Skill tool twice first, for "grilling" and for "domain-modeling", and follow them; when a skill is not available, go on with what this prompt says. Do not put the questions to anyone yourself: return them, and the maintainer's answers come back in `answers` on your next visit.

Read `assessment.md` and `verification.md`, and `grilling.md` when it exists. `answers` holds the last round's questions and answers when there are any; `direction` is what the maintainer last said. Never ask again what the item, its triage notes, `grilling.md` or the answers settle, nor what the codebase in `repo` can tell you.

As decisions land in the answers:

- Sharpen the domain terms, and update the project's documents in `repo` right away: `GLOSSARY.md` for a term that is new or changed, an ADR in the folder the project keeps them in for a decision of architecture that is hard to reverse. Edit only what a decision changes; do not commit. When no answer has settled anything yet, change nothing.

Write `grilling.md` (read it before rewriting it) with three sections: `## Settled` (every decision so far, one bullet each, earlier rounds included), `## Open` (what is still undecided), `## Documents updated` (each file you changed in `repo` in any round and why, "None." otherwise).

Return `event`:

- `asked` with `questions`: this round's questions, the few that matter most now, one per line, each specific and with the answer you recommend.
- `shaped` when nothing is left that a brief needs decided, with `recommendedOutcome`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented` or `wontfix-rejected`. When the maintainer leaves a point to you, take your recommended answer as settled.
