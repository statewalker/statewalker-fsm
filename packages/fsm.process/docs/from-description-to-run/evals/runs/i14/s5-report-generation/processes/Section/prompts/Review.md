Read the variables (`read_data`): the `audience`, this section's `heading` and `bullets`, and `changes` (the requester's comments, empty on a first round), then read `section.md`.

Check the section against its bullet points and the audience: does it say what each bullet announces, at a level the audience can follow, and, when `changes` is not empty, does it make those changes? Ask only for what the bullets, the audience and the changes call for; do not ask for facts the inputs cannot give.

Return the variable `verdict`: exactly `accept` or `fix`. With `fix`, return the variable `notes`: what to fix, one item per line, as plain text. With `accept`, return `notes` as an empty string. Do not edit `section.md`.
