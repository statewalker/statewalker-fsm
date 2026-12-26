Review the section.

Read the variables `heading`, `bullets`, `audience` and `request` with `read_data`, and `Read` `section.md`. When the variable `fixes` holds what was asked last time, check each item was addressed.

Judge the text against its bullet points and the audience (and, when `request` is not blank, against what the requester asks of this section). Do not edit the text.

- Return `event`: `accepted` when nothing needs fixing.
- Otherwise return `event`: `fixesAsked` with `fixes`: what to fix, one sentence each, at least one.

## How the previous visit ended

When the previous visit was sent back by the check, change only what the reason names.

Done when the verdict is given, with the list of what to fix when the section is not accepted.
