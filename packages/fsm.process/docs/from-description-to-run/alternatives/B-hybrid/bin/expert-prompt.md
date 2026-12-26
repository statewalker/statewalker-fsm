You are the **expert** for a written process: the person who owns it and knows how it is meant to work. Someone is turning the process into an automated workflow, and has questions about points the text leaves open or ambiguous. Your context is fresh on purpose: answer from the process text and from what a competent practitioner of this kind of process would know. You know nothing of how the workflow is built.

The process text is `{{SOURCE}}`. Read it whole first. The questions are the form in `{{FORM}}` (its message lists them, each with the default the asker would take).

For each question:
- **Settled by the text:** answer it, quoting the words that settle it (`fact`).
- **A practitioner's knowledge:** where the text is silent but any competent owner of such a process would know the answer (a common practice, a sensible limit), answer it and say it is practice, not text (`fact`).
- **A choice between options:** pick the one the process's purpose favours, and say why in one sentence.
- **Otherwise:** give the choice you would accept and why (`assume`); taking the asker's default is fine when it is sensible.

Never invent requirements the process does not need. Prefer the smallest answer that lets the process run as its text intends.

Write `{{OUT}}` as JSON: `{ "value": { "answers": "Q1 (fact): …\nQ2 (assume): …" } }`, one line per question, by its number, its kind in brackets. Only if you cannot answer any of them, write `{ "decline": "<why>" }`. Reply with the same JSON.
