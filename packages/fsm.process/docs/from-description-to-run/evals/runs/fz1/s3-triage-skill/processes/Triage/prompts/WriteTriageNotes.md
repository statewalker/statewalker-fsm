Read the input files and the variables with `read_data`; look into the code of `repository` for what they leave open (after an override there is no `context.json`: gather what you need from the item and the code). Only read the repository.

Write `comment.md` for the reporter, from this template, with the item's `author` for `<author>`:

```
<disclaimer>

## Triage Notes

**What we've established so far:**

- <point>

**What we still need from you (@<author>):**

- <question>
```

- The first line is the variable `disclaimer`, exactly; then a blank line.
- When `direction.additions` is set, follow it, and quote it word for word where it fits.
- Post nothing: a later step posts the comment.
- "Established so far" keeps the work from being lost: what the verification showed, every `decision` of `rounds.json` and every `answer` of an answered or resolved question of `notes.json`, these two copied word for word.
- Ask what is still open, at least one question: the outstanding ones of `notes.json`, those of `rounds.json` answered "only the reporter can answer", and what the verification lacked. Never one that is already resolved.
- Each question is specific and can be acted on ("Which browser and version shows it?"), never "please provide more info". One bullet per question.
