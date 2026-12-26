Propose the outline of the technical report.

Read with `read_data` the variables `subject`, `audience` and `questions`, and, when the outline
was sent back, `outline` (your last proposal) and `outlineComments`.

Return the variable `outline`:

- `title`: the report's title;
- `sections`: exactly one section per item of `questions`, in the same order, each with
  - `heading`: a heading that differs from every other one (case, spacing and punctuation aside);
  - `points`: two or three bullet points saying what the section will say to answer its question,
    for the `audience`.

When the outline was sent back, revise your last proposal by `outlineComments` and keep what they
do not ask to change. The sections stay one per question.

Return `event`: `outlined`.

## How the previous visit ended

When the check sent you back, change only what its reason names.

Done when `outline` holds a title, then one section per question, each with a heading and two or
three bullet points.
