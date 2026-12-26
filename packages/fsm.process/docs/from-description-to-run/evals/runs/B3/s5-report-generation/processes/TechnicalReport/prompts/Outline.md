Propose the outline of a technical report on `subject`, for `audience`.

1. Read `questions`. The report gets one section per question, in the questions' order: never merge, split, add or drop one.
2. When `comments` is given, start from the outline as last proposed (`sections`) and change what the comments ask; leave the rest as it is.
3. For each section choose a heading, and two or three bullet points of what the section will say to answer its question for this audience. An introduction and a conclusion are written later: give them no section.

Return:

- the variable `title`: the report's title, one line of plain text;
- the variable `outline`: a list with one object per question, `{ "heading": "<one line>", "points": ["<what it will say>", "<…>"] }`, with two or three points each.
