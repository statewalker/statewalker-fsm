# src/table.mjs

`table(rows, options)` draws a list of objects as a Markdown table and returns the text, without a line end at its end.

- Columns are `options.columns` (names) or else all keys of all rows, in the order they first appear.
- Every column is as wide as its widest cell, at least 3. Width counts Unicode code points, not UTF-16 units. Cells are padded with spaces: `| a   | bc  |`.
- A column whose values are all numbers (missing ones aside, at least one number) is aligned right and its separator ends with a colon: `| --: |`. The separator fills the width: `| ----: |` for width 5. Other columns are aligned left, with only dashes.
- `null`, `undefined` and missing values are empty cells. Other values are `String(value)`; arrays and plain objects are JSON.
- In cells and headings `|` becomes `\|` and a line end (`\n` or `\r\n`) becomes `<br>`. Widths count the text after this.
- `options.max` (a number of at least 1) shortens cells to at most that many code points, the last of them `…`. Shortening comes before the replacements, and headings are never shortened.
- No columns: the empty text. Columns but no rows: the heading and the separator only.
