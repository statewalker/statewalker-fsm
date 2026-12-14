Write the section `heading` of a report on `subject` for `audience`. Cover every point of `bullets`
(one per line), in that order, in plain prose; say nothing the bullets do not ask for.

- When `previous` holds text, this is a rewrite: start from it and apply the requester's `change`.
- When a previous attempt was rejected, the reason is the reviewer's list of fixes: revise your
  last text to fix each one.

When done: `section.md` starts with `## <heading>` and holds the section; the variable
`draftedRound` is the value of `fixes` (0 when `fixes` is absent).
