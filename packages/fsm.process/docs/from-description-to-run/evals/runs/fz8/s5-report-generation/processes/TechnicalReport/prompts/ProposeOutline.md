Propose the outline of the technical report.

Read with `read_data`:

- `brief`: the subject, the audience and the questions the report must answer;
- `outlineComments`: what the requester asked to change. It is there only when they sent the outline
  back;
- `outline`: the outline proposed last, when there is one.

On the first proposal, write the outline from the brief. When `outlineComments` is there, revise
`outline` as the comments ask and keep what they do not touch. When the previous visit ended on a
failed check (`## How the previous visit ended`), change only what the reason names; the requester's
comments still apply.

Return the output variable `outline`:

- `title`: the report's title, not blank;
- `sections`: exactly one section per question of the brief, in the order of the questions, each
  with
  - `id`: unique within the outline, usable in a file name: lowercase letters, digits and hyphens
    only (for example `storage-costs`); keep a section's id when you revise it;
  - `heading`: the section's heading, not blank;
  - `bullets`: two or three bullet points, none blank, saying what the section will say.

Choose the headings and bullet points for the audience of the brief.

Return `event`: `outlineProposed`.

Done when the outline holds a title and one section per question of the brief, each section with a
heading and two or three bullet points of what it will say.
