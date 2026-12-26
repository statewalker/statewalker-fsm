Read the variables `heading`, `question`, `bullets`, `subject`, `audience`, `comment` and `current` with `read_data`.

Write `section.md`: the section's text, without its heading. It says what each bullet point announces, answers the question, and is pitched for the audience.

- When `notes` is set, the reviewer sent the section back: `Read` `section.md` and revise it so that each point of `notes` is fixed.
- Else, when `comment` is not empty, the requester asked for changes: revise the text of `current` as the comment asks, and write the whole revised text to `section.md`.
- Else draft the section afresh.

When `comment` is not empty, keep what it asked for while fixing the reviewer's notes.

Give the output `event` = `drafted`.

On a send-back (`## How the previous visit ended`), change only what the reason names.

Done when `section.md` holds the section's text, revised wherever a change was asked.
