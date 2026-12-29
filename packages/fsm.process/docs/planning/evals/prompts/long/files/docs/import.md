# Importing deliveries

`importDeliveries(warehouse, text, { dryRun })` in src/import.mjs reads a CSV text and receives the goods.

- The first line names the columns. `sku`, `quantity` and `cost` must be there, in any order and any case; others are ignored. If one is missing: code `columns`.
- Columns are separated by `,` or by `;`, whichever appears in the first line (`;` if both do). Lines end with `\n` or `\r\n`. A field may stand in double quotes; then it may contain separators and line ends, and `""` stands for a quote. Empty lines are skipped. A byte order mark at the beginning is ignored.
- `cost` is in euros, with a point or a comma and at most two decimals: `12`, `12.5`, `"12,50"`. The warehouse counts in cents. A cost of zero is allowed.
- Every line is checked. If any is wrong **nothing is received**, and the error has the code `lines` and a list `lines` of `{ line, problem }`, by line number, where `line` is the number of the line in the text on which the record begins (the first line is 1) and `problem` is the first of `sku` (empty), `quantity`, `cost` that is wrong.
- Lines are received one after the other in the order of the text; the same product may come twice at different costs.
- It gives `{ received, products, cents }`: the lines received, the number of different products, and the total cost in cents. With `dryRun: true` it checks and gives the same without receiving anything.
