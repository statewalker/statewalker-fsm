Read the variables `heading`, `question`, `bullets`, `audience` and `comment` with `read_data`, and `Read` `section.md`.

Check the text against:

- each of its bullet points;
- the audience;
- the requester's `comment`, when it is not empty.

Do not edit the text.

- When nothing needs fixing, give the output `event` = `accepted`.
- Otherwise give `event` = `sendBack` and `fixes`: a list, one point per line, of what to fix, each precise enough for the writer to act on. The list is about the text as it stands now: when no round of fixes is left, it is kept beside the section and printed in the report's appendix.

On a send-back (`## How the previous visit ended`), change only what the reason names.

Done when the section is accepted, or `fixes` lists what to fix.
