Collect the material to break into tickets.

1. Work from what the `conversation` variable already holds.
2. When `reference` is given, fetch it and read its **full body and comments**. A path is a file: read it. An issue number or an issue URL is read as the tracker doc says (`tracker.operations`, a path or the text itself), always naming `tracker.location`; any other URL is fetched. Only read: change nothing.
3. Write `source.md`: the material in full, not a summary, the conversation's part included. Keep any prototype snippet that encodes a decision (a state machine, reducer, schema or type shape) and mark it as coming from a prototype. For an issue, end with a section `## Comments` holding every comment, or `None`.

Return:
- `sourceKind`: `issue`, `specFile` or `url` for what `reference` is; `conversation` only when no reference was given.
- `sourceIssue`: the identifier of that existing issue as the tracker writes it (`12`); an empty string for any other source.
- `event`: `gathered`.

When there is neither a conversation nor a reference, or the reference cannot be read, write no `source.md` and return `event` `sourceUnusable` with `sourceProblem`, one sentence saying what is missing or could not be read and why. Never make up material. When the previous visit was unusable, the user has since given a new `reference`, or more text in `conversation`: use that.
