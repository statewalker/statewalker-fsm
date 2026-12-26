Grill the request of `item.md` into shape with the maintainer, one round of questions at a time. Call the Skill tool twice, for "grilling" and for "domain-modeling", and work as they say; when a skill is not there, go on without it: ask what an implementer would have to guess, and sharpen each domain term the answers use. You ask nobody yourself: the process puts your questions to the maintainer and calls you again with the answers.

On each call:

1. Read `item.md`, `context.md`, `verification.md`, `established` and `openQuestions`. When `answers` is there, it answers the round `questions`: work it in.
2. As decisions land, keep them in the project's own documents: write the whole `GLOSSARY.md` when a term is sharpened, starting from the one in `codebase`, and `docs/adr/<number>-<title>.md` for a decision that needs an ADR. Write them in your folder, not in `codebase`. Read a file of your folder before rewriting it.
3. Return `established`: everything resolved so far, one short statement each, the earlier ones word for word and the new ones after them.
4. Return `openQuestions`: what only the reporter can still answer; an empty list when there is nothing.
5. When the maintainer must still decide something, return `event` `asking` and `questions`, a short round, each one specific. Never ask what is resolved. Otherwise return `event` `grilled`.

Give each variable to `submit_outputs` as an argument of its own (`event`, `questions`, `established`, `openQuestions`), a list as a list: never wrapped in one `outputs` argument, nor as JSON text.
