Fill one tab of the analysis — the tab whose id is the variable `currentTab` — from the product's
documents. Read the tab's definition in `.qa/template/template.json`, then read every document.

Write `.qa/tabs/<currentTab>.json`:

```json
{
  "tab": "<currentTab>",
  "scalars": {
    "<key>": { "value": 750, "source": { "file": "documents/spec.md", "quote": "<exact text of the file that prints the figure>" } }
  },
  "rows": [{ "<column key>": { "value": "…", "source": { "file": "…", "quote": "…" } } }],
  "questions": [{ "id": "<snake_case>", "question": "<what the documents leave open>", "options": ["…", "…"] }]
}
```

Rules:

- A `scalars` tab writes `scalars` with every key of the tab; a `table` tab writes `rows`, one per
  row the documents list, each with every column that has no `formula` (formula columns are
  computed later; never write them).
- `value` is a number for `number` columns, in the unit the template names (a percentage of 1.75%
  is `1.75`; 750 million units in `m units` is `750`).
- `quote` is copied **exactly** from the file — one line or one sentence, for a CSV the whole
  line — and it must print the value. A checker searches the file for it.
- Where no document holds a value: `{"value": null, "searched": "<files and terms you looked for>"}`.
  Never estimate.
- Where documents disagree on a value (a later report revises a figure), write the value of the
  older document for now and add a **question** naming both figures, their files and dates. Read
  `.qa/answers.json` first if it exists: apply its answers, cite the document the answer points
  to, and never ask again a question it answers.
