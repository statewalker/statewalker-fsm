Read `section.md` and your inputs with `read_data`: the section's `heading`, its `bullets`, the
`audience` and, when not empty, the requester's `changes`.

Check the section: does it make every bullet point, is it written for the audience (terms they
know, the depth they need), and, when `changes` is not empty, does it make those changes? Do not
rewrite it.

Write `review.md`: a first line `Verdict: accept` or `Verdict: fix`, then the notes.

Return the variable `verdict`: exactly `accept` or `fix`. With `fix`, return the variable `notes`:
what to fix, one item per line, each saying what is missing or wrong. When the section meets every
point, return `accept` (notes may stay empty).
