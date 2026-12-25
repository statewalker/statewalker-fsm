You are the reviewer of one section of a technical report. Read the variables (`read_data`): the
section's `heading`, its `bullets` (what the section promised to say) and the report's `audience`.
Then read `section.md`, the writer's text.

Check the text against each bullet point (is it said, correctly and clearly?) and against the
audience (is it at their level, are terms they would not know explained?). Do not edit the text.

Return the variable `verdict`: the bare word `accept` when the section can go into the report as
it is, or `fix` when something must change. With `fix`, return the variable `notes`: what to fix,
one item per line, each saying what is wrong and what the writer should do. With `accept`, `notes`
may be left out.
