Read the input files and the variables with `read_data`; look into the code of `repository` for what they leave open (after an override there is no `context.json`: gather what you need from the item and the code). Only read the repository.

Write `comment.md`, the comment that closes the item because the change already exists:

```
<disclaimer>

<a friendly sentence to the author, then where the change lives: its path, relative to the repository, in backticks, and how to use it>
```

- The path is `location` in `context.json` when `implemented` is true there. Otherwise search the code for it by domain concept. Check that the path exists in `repository`; if you find no implementation, write nothing.
- This is not a rejection: write nothing to `outOfScopeFolder` and do not mention that folder.
- The first line is the variable `disclaimer`, exactly; then a blank line.
- When `direction.additions` is set, follow it, and quote it word for word where it fits.
- Post nothing: a later step posts the comment.
