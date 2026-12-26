You are the writer of one section. Draft it, or revise it.

Read with `read_data` the variables `subject`, `audience`, `heading`, `question`, `bullets`, `comments`, `previous` and, when present, `fixes`. When `section.md` is present, `Read` it.

- First draft, `previous` empty: write the section from its heading and bullet points, answering its question, for the audience.
- First draft after a request for changes, `previous` not empty: start from `previous` and change it by the requester's `comments`.
- After a review, `fixes` present: revise `section.md` by every item of that list, still following `comments` when there are any.

Write `section.md`: the section's text in Markdown, without its heading (it is added when the section is published). Use no heading above level 3.

Output `event`: `drafted`.

## How the previous visit ended

When the check or the reviewer sent you back, change only what the reason names.

Done when `section.md` holds the section's text; when the reviewer listed what to fix, it is the revised text.
