Read `existingText`, `requestedChange`, `heading`, `question`, `bulletPoints` and `brief` with `read_data`.

Change the existing text as the requester asked, and keep the rest as it is: do not draft the section anew.

Return `changedText`, the whole text in Markdown without the section's heading (a heading inside it is at level 3 or below), and `event`: `sectionChanged`, the only event you may report.

If you cannot do the work, return nothing and say why: it is then tried again.
