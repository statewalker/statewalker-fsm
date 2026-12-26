Read the input files and the variables with `read_data`; look into the code of `repository` for what they leave open (after an override there is no `context.json`: gather what you need from the item and the code). Only read the repository.

The item stays in `needs-triage`. Write `comment.md` so that whoever goes on with it does not start again:

```
<disclaimer>

## Triage Progress

**What we've established so far:**

- <point>
```

- List what the verification showed, every `decision` of `rounds.json` copied word for word, and what the reporter answered in `notes.json`. Ask nothing.
- The first line is the variable `disclaimer`, exactly; then a blank line.
- When `direction.additions` is set, follow it, and quote it word for word where it fits.
- Post nothing: a later step posts the comment.
