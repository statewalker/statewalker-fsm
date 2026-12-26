Copy the source into your folder with `cp "<source>" source.md` (`source` is under Inputs), then read it whole once.

List only the questions whose answer changes a route, an end or a contract of the process, and that the text does not settle: who decides a step, what happens when a request is declined or a wait runs out, a limit or threshold the text leaves open. At most 6; none is a good answer for a clear source. Never ask about wording, tooling or how the automation is built.

Write `questions.json`: `{ "questions": [{ "id": "q1", "question": "…", "options": ["…"], "recommended": "…", "why": "the source's words that leave it open" }] }` (`{ "questions": [] }` when there are none), and return `questionText`: one line per question, `q1: <question> (recommended: <choice>)`, or `""`.
