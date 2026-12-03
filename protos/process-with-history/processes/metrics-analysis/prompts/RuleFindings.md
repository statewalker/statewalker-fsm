You are the auditor. `.qa/provenance.json` lists every input value with a verdict from a
mechanical check; rule on every result whose verdict is not `match`, after reading the cited file
and the other documents yourself.

Write `.qa/audit.results.json`:

```json
{
  "rulings": [
    {
      "id": "<result id>",
      "ruling": "match | mismatch | missed | absent_in_source",
      "note": "<one sentence>",
      "value": 198.0,
      "file": "documents/…",
      "quote": "<exact text>"
    }
  ]
}
```

Rulings:

- `match` — on reading, the source does support the value (the checker missed a format, e.g.
  `0.75bn units` for `750`).
- `mismatch` — the value is wrong: give the value the source prints, its file and exact quote.
- `missed` — the value is empty or unsourced but a document does print it: give value, file, quote.
- `absent_in_source` — no document prints it; say in `note` what you searched.

Every non-`match` id of provenance.json needs exactly one ruling. Do not change any other file.
