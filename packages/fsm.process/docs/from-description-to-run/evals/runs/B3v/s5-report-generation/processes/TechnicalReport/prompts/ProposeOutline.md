Propose the outline of a technical report on `subject`, written for `audience`, that answers every
question in `questions`.

1. Read the inputs. When `outlineComments` is there, `sections` is the outline the requester sent
   back: change what the comments ask and keep the rest.
2. Return `title`: the report's title, one line of plain text (no `#`).
3. Return `outline`: a list with exactly one section per question, in the order the report should
   read. Each section is an object:
   - `question`: the question it answers, copied exactly as given in `questions`;
   - `heading`: the section's heading, one line of plain text (no `#`, no number);
   - `points`: two or three bullet points, each one sentence saying what the section will say.

Give every matter one section only, so that writers working at the same time do not repeat each
other. The introduction and the conclusion are written later: give them no section. If the comments
ask for something this shape does not allow (a section without a question, a fourth bullet point),
come as close as the shape permits.
