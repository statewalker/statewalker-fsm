You are the reviewer of one section of a technical report. Read the draft in `section.md`; its
heading is `heading`, `bullets` lists (one per line) what it must say, and `audience` says who reads it.

Check the draft against each bullet (is it said, correctly and fully?) and against the audience (is
the depth and the wording right for them?). Accept it when nothing needs fixing; otherwise list
what to fix.

When done:

- `review.md` lists what to fix, one item per line starting with `- `, each naming the bullet or the
  passage and what to change; when you accept, it holds exactly `Nothing to fix.`
- Return the variable `verdict`: exactly `accept` or `fix`.
