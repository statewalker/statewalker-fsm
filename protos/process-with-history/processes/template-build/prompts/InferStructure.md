Infer the house format from the example descriptions in `.report/work/examples/`. **Derive, never
inherit**: every section, label and grade is a claim about these examples.

Write `.report/work/structure.json`:

```json
{
  "name": "<the house's report name, e.g. 'Product Research Note'>",
  "language": "en",
  "layout": "single-column",
  "sections": [
    {
      "id": "<snake_case of the heading>",
      "heading": "<heading exactly as the examples print it>",
      "type": "prose | views",
      "phase": "retrieval | analysis | both",
      "guidance": "<what facts the section holds — never which document to read>",
      "analysisGuidance": "<shape of the reading; only when phase is analysis or both>",
      "words": 150,
      "facts": ["<kinds of fact, from the descriptions>"],
      "sources": ["<example files that print this heading>"]
    }
  ],
  "infoBoxes": [{ "id": "<snake_case>", "title": "<as printed>", "fields": ["<label>", "…"] }],
  "rating": { "label": "Rating", "scale": ["…"] },
  "questions": [{ "id": "<snake_case id>", "question": "<what the examples cannot settle>", "options": ["…"] }]
}
```

Rules:

- Sections are the level-1 headings of kind `prose` or `views`, in the examples' order. Headings of
  kind `infobox` become `infoBoxes`.
- **Phase**: a section is `retrieval` only when no example judges or compares there (`judgement`
  false everywhere); one judging sentence in any example makes it `both`. The views block is
  `analysis` with type `views`.
- Where examples disagree (a heading only some print, two different rating scales), the format is
  their intersection — and each disagreement becomes a **question** with an id. Read
  `.report/work/answers.json` when it exists: never ask again a question it answers, and apply its
  answers (a heading answered "yes" is a section; "no" leaves it out).
- With a single example, ask nothing about inclusion, and mark the exposure in the notes.
- When `.report/work/review.json` holds reviewer feedback, apply it and say how in the notes.
- `desk_rules.md`, when present, wins over what the examples suggest.

Also write (or extend) `.report/template/derivation_notes.md`: one evidence line per element —
`- [CONFIRMED:<id>] "<heading>" printed by <files>`, `- [PHASE:<id>] <phase>: <why>`,
`- [JUDGEMENT:<question id>] <what was decided and on what answer>`, `- [SINGLE-SOURCE] …`.
