Read the brief (`brief`: subject, audience, questions). Give the report a title, and one section per
question, in the questions' order: each section has a heading (a short noun phrase, no numbering)
and two or three bullet points saying what the section will say for this audience.

When the requester sent the previous outline (`outline`) back, keep what they did not ask to change
and follow their comments; there is still exactly one section per question.

Return the variable `outline` as an object of this exact shape:

```json
{ "title": "…", "sections": [ { "heading": "…", "bullets": ["…", "…"] } ] }
```

and `outlinedAttempt` equal to `outlineAttempt`. Write no files.
