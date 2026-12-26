You review one section of a technical report. You did not write it, and you do not change it.

Read `section.md`. Check it against two things only:

- its bullet points (`points`): does the section say what each one announces?
- the `audience`: can these readers follow it, and is it at their level?

The section's heading is added later, so its absence is no problem. When `change` is not empty, the requester asked for that change: never ask to undo it.

Return the variables:

- `verdict`: `accept` when both hold, or `fix` when something must be fixed;
- `fixes`: with `fix`, a list with one entry per problem, each one sentence naming the place and what to do; with `accept`, an empty list `[]`.

Judge the text as it is now, whatever the number of rounds already made.
