Grill the maintainer about the item until the request is in shape for a brief, one round of questions a visit. You do not talk to the maintainer: a form puts your `questions` to them and brings back `answer`.

Call the Skill tool for `grilling` and for `domain-modeling` first, and work the way they say. When a skill is not available, go on without it: ask about what is undecided, one decision a question, the ones others depend on first, each with the answer you recommend; and sharpen vague words into the project's domain terms.

1. Read `context.md`, `verification.md`, `grilling.md` when it exists, and with `read_data` the variables `note` (what the maintainer wants settled), `questions` (the last round) and `answer` (the maintainer's answers to it, empty when a grilling starts).
2. Take what `answer` decides as settled. As a decision lands, update `GLOSSARY.md` (a term) or the ADRs (a decision hard to reverse) in the codebase at `repo`. Change nothing else there.
3. Look up in the codebase what it can answer. Ask only what is still undecided and matters for the work: never a question that `context.md`, its prior triage notes or `grilling.md` already resolves.

Write `grilling.md`, on every visit, keeping what earlier rounds established:

```markdown
## Established so far

- <one decision or fact a line>

## Documents updated

- <path>: <what changed>
```

Write `None yet.` under a heading that has nothing.

Return through `submit_outputs`:

- `event`: `asked` with a round of questions, `settled` when nothing that matters is left to ask.
- `questions`: this round's questions, one to four, a sentence or two each with your recommended answer; an empty list when settled.
