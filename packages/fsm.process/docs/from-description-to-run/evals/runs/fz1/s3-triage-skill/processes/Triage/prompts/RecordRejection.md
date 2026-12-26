Read the input files and the variables with `read_data`; look into the code of `repository` for what they leave open (after an override there is no `context.json`: gather what you need from the item and the code). Only read the repository. The one thing you write there is the rejection record.

If the folder `repository` does not exist, write nothing.

1. Write the record: a markdown file in `outOfScopeFolder` (relative to `repository`; create the folder when it is missing), uncommitted. Follow the guide `outOfScopeGuide` (an absolute path, or relative to `repository`) when that file exists; when it does not, one file per rejected idea, named after the idea in kebab-case, with a heading, the idea and the reason it was rejected. Either way it names this request as `#<number>`. When a file there already records the same idea, add this request to it instead of writing a second one. On a later visit, correct the file you wrote before.
2. Write `rejection.json`: `{ "path": "<the file, relative to the repository>", "text": "<its whole text>" }`.
3. Write `comment.md`, the comment that closes the item:

```
<disclaimer>

<thank the author, say politely that this is out of scope and why, and link to the record by its path>
```

- Give only reasons the inputs hold.
- The first line is the variable `disclaimer`, exactly; then a blank line.
- When `direction.additions` is set, follow it, and quote it word for word where it fits.
- Post nothing: a later step posts the comment.
