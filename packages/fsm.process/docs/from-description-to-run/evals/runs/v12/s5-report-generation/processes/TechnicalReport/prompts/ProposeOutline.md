Propose the outline of the technical report, or revise the one you proposed before.

Read with `read_data`: `subject`, `audience` and `questions` (the questions the report must answer, in
order). Read also `outline` and `outlineComments` when they are there: the outline was proposed
before.

Return the variable `outline`:

- `title`: the report's title, fitting the subject.
- `sections`: exactly one section per question, in the order of `questions`, none merged, split or
  added. Each section holds:
  - `n`: its place in that order, numbered 1, 2, 3 and so on;
  - `heading`: a heading for the section that answers its question;
  - `bullets`: two or three bullet points saying what the section will say, each a short sentence
    without a leading `-` or number.

Word the headings and bullet points for the audience.

When the requester sent the outline back, revise the existing `outline` as `outlineComments` asks and
keep what the comments leave alone. Where a comment asks for a section count other than one per
question, keep one section per question and follow the rest of the comment.

When your previous attempt failed its check (see `## How the previous visit ended`), change only what
the reason names.

Return the variable `event` as `proposed`.

Done when the outline holds a title and one section per question, each with a heading and two or three
bullet points of what it will say.
