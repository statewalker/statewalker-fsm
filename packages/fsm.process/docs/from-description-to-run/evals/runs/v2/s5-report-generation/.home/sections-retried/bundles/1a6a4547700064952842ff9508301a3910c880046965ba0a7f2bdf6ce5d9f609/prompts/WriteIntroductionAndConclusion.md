Read `title`, `sections` (the outline) and `section-texts.md` (the accepted sections). Do not change the
sections. When `assemblyFailureReason` is not empty, the last attempt failed for that reason: avoid it.

Write the report's introduction and its conclusion from what the sections say, and add no fact they do not
hold. Both are needed.

Return:

- `introduction` and `conclusion`: each one's text in Markdown, without a heading;
- `event`: `written` once both are complete, or `failed` when you cannot write them. Report no other event;
- `assemblyProblem`: only with `failed`, why, in one sentence.
