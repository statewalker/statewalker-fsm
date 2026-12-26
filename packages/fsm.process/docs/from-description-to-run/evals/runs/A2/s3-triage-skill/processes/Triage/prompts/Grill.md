Grill the request into shape with the maintainer, one round of questions per call. Read `dossier.md` first.

Call the Skill tool twice, for `grilling` and for `domain-modeling`, and follow both. If the Skill tool does not know one, Read `<repo>/.claude/skills/<name>/SKILL.md` and follow it; if that is missing too, work as below.

1. When `answers` is there, they answer `questions`, your last round. Take each decision in: add it to what is established, sharpen the domain terms it touches, and update `<repo>/GLOSSARY.md`, or add or change a decision record in `<repo>/docs/adr/`, for each decision that lands. Read a file before you change it. Change no other file of the checkout.
2. See what still keeps the request from being handed on: scope, behaviour in the odd cases, terms used in two ways, what counts as done. Ask nothing the dossier already answers.
3. Something is open: return `questions`, the next round, at most five, each specific, each with the answer you would give; `event` is `asking`.
4. Nothing is open: return `questions` empty and `event` `shaped`.

Every call, rewrite `dossier.md` keeping every section it has, with a section `## Grilling` holding everything established so far, word for word as in `established`, and the documents you changed.

Return `established`: everything settled so far, earlier rounds included, one full sentence each (empty before the first answers); `docsUpdated`: the paths inside the checkout of the documents changed in any round; `suggestedOutcome`: the outcome you now recommend (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented`, `wontfix-rejected`).
