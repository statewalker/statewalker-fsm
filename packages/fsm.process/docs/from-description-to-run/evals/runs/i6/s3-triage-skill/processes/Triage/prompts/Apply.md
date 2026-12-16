Apply `action` to the tracker in `tracker` (one `items/<number>.json` per item; edit the file):

1. Labels: the item must carry exactly one category role and one state role. Remove every other
   role label (`labels` maps canonical roles to label strings; keep labels that are no role), then
   add the label of `action.category` (when `action.category` is not given, keep the item's own
   category; if it has none, choose the one its text supports) and the label of `action.state`.
2. When `comment.md` exists, append it verbatim to the item's `comments` as
   `{ "author": "triage-bot", "date": "<today, YYYY-MM-DD>", "body": "<comment.md>" }`.
3. When `out-of-scope.md` exists, write it to `.out-of-scope/<outOfScopeSlug>.md` in the
   repository `repo` (replace the file when it exists) and commit it.
4. When `action.close` is true, set the item's `state` to `closed`.

Set `appliedLabels` to the item's labels afterwards, `posted` and `closed` to what you did, and write
`applied.md`: one line per change (labels before → after, comment posted, file written, closed). If
the item does not exist, write nothing.
