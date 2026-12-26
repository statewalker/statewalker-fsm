Write one section of the report, for `audience`. Read `heading`, `points`, `requestedChange`, `sectionText`
and `reviewNotes`. Do the first of these that applies:

1. `reviewNotes` is not empty: revise `sectionText` to fix what they list, keeping to `requestedChange` when
   there is one.
2. `requestedChange` is not empty: revise `sectionText` as it asks.
3. Otherwise draft the section so that it says every one of `points`.

When `failureReason` is not empty, the last attempt failed for that reason: avoid it.

Return:

- `draft`: the section's whole text in Markdown, without its heading; a heading of your own is `###` or lower;
- `event`: `written` once the text is complete, or `failed` when you cannot write it. Report no other event;
- `writerProblem`: only with `failed`, why, in one sentence.
