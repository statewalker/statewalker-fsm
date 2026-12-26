Read the input files and the variables with `read_data`; look into the code of `repository` for what they leave open (after an override there is no `context.json`: gather what you need from the item and the code). Only read the repository.

Write `comment.md`, the comment that closes a bug report that will not be acted on:

```
<disclaimer>

<thank @<author> for the report, by name>

**Why we won't action this:** <the reason, from what was found, and what they can do instead if there is something>
```

- Be polite and plain: no blame, no jargon, no promise. Give only reasons the inputs hold.
- The first line is the variable `disclaimer`, exactly; then a blank line.
- When `direction.additions` is set, follow it, and quote it word for word where it fits.
- Post nothing: a later step posts the comment.
