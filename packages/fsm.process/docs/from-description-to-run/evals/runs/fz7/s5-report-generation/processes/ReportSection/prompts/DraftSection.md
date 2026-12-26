Draft your section of the report.

Read the variables `title`, `audience`, `heading`, `bullets`, `previous` and `request` with `read_data`.

Write `section.md`: the section's text, covering each bullet point for the audience. Write no heading: the assembly adds it.

- When `previous` is not blank, the requester asked for changes: start from that text and apply the parts of `request` that concern this section.
- When the variable `fixes` lists what the reviewer asks, `Read` `section.md` and fix each item, keeping the rest.

Return `event`: `drafted`.

## How the previous visit ended

When the previous visit was sent back by the check, change only what the reason names.

Done when `section.md` holds the section's text.
