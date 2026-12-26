Read the variables `heading`, `question`, `bullets` and `audience` with `read_data`, then `section.md`: a draft of one section of a technical report.

Review it against two things only: does it say what each bullet point announces, and is it written for the audience (terms explained, depth fitting). Do not ask for anything the bullets and the audience do not call for.

Return the variable `verdict`: the bare word `accept` or `fix`.
Return the variable `notes`: when `fix`, what to fix, one item per line, each a short instruction the writer can act on; when `accept`, an empty string.
