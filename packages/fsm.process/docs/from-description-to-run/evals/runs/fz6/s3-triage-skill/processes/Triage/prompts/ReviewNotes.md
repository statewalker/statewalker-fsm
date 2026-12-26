Read `issue.json`: the comments under a "Triage Notes" heading and what was written after them. Check
which of their questions the reporter has answered.

Write `notes.json`:

```json
{ "established": ["point"],
  "questions": [ { "question": "…", "status": "answered", "answer": "…" },
                 { "question": "…", "status": "outstanding" } ] }
```

This file is the updated picture the maintainer is shown, so write it readably. Never re-ask a
resolved question. Return `event`: `notesReviewed`.

Done when `notes.json` lists the established points and every question as answered or outstanding.

## How the previous visit ended

When it was sent back, change only what the reason names.
