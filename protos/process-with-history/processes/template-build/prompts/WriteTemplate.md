Write `.report/template/template.json` from `.report/work/structure.json` (and the answers in
`.report/work/answers.json`). It is all structure: no `<<PLACEHOLDER>>` may survive, and nothing
the structure does not hold may be added. Measurements are bare JSON numbers.

```json
{
  "name": "<structure.name>",
  "language": "<structure.language>",
  "layout": { "mode": "<structure.layout>", "flow": ["<info box ids, then section ids, in printed order>"] },
  "sections": {
    "<section id>": {
      "heading": "<exactly the structure's heading>",
      "type": "prose | views",
      "phase": "retrieval | analysis | both",
      "guidance": "<the facts the section holds>",
      "analysis": { "guidance": "<analysisGuidance>", "max_words": 60 },
      "length": { "words": 150 }
    }
  },
  "info_boxes": { "<box id>": { "title": "<as printed>", "fields": ["<label>", "…"] } },
  "rating": { "label": "Rating", "scale": ["…"] },
  "labels": { "date": "Date", "sources": "Sources" }
}
```

- Every section of `structure.json` appears, keyed by its id. `analysis` only for phase `analysis`
  or `both`; its `max_words` is about a third of the section's words unless the examples show
  otherwise. `rating` is `null` when the structure has none.
- When `desk_rules.md` exists at the workspace root, copy it **byte for byte** to
  `.report/template/desk_rules.md`. Never reword, merge or drop a rule.
