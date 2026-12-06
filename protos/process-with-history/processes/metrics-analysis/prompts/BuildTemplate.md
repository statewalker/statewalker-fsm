Turn the house analysis workbook in `.qa/examples/` into the template the workers fill. The
workbook belongs to an example product: take its **format**, never its figures or names.

Write `.qa/template/template.json`:

```json
{
  "name": "<the workbook's name, without the example product>",
  "tabs": [
    {
      "id": "<snake_case of the tab heading>",
      "title": "<heading as printed>",
      "kind": "scalars",
      "scalars": [{ "key": "<snake_case of the label>", "label": "<as printed>", "unit": "<as printed, or omit>", "type": "number | text" }]
    },
    {
      "id": "<snake_case>",
      "title": "<as printed>",
      "kind": "table",
      "row": "<key of the column that names each row>",
      "columns": [
        {
          "key": "<snake_case>",
          "label": "<header without its unit>",
          "unit": "<the unit in parentheses, or omit>",
          "type": "number | text"
        },
        { "key": "<snake_case>", "label": "<as printed>", "unit": "x", "type": "number", "formula": "<expression over column keys>" }
      ]
    }
  ],
  "summary": [
    { "key": "<snake_case>", "label": "<as printed>", "tab": "<id of a table tab>", "formula": "<expression>", "unit": "<or omit>" }
  ]
}
```

Rules:

- A `##` table headed `Field | Value | Unit` is a `scalars` tab; any other `##` table is a `table`
  tab, its first column naming the rows. The `Formulas` list and the `Summary` table are not tabs.
- A column the `Formulas` list defines is a formula column: write its expression with column keys
  (`Ratio = (Shipped + Backlog) / Planned` becomes `(shipped + backlog) / planned`). Expressions use
  only numbers, keys, `+ - * /`, parentheses and `sum() avg() min() max()` over a table's rows
  (summary formulas only).
- `type` is `number` where the workbook prints a figure, `text` otherwise.
- **No residue**: no figure, product name or date of the example may appear anywhere in the file.
