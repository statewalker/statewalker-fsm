The one refinement pass. `.qa/audit.results.json` holds the auditor's rulings; correct the parts
in `.qa/tabs/` for every ruling `mismatch` or `missed`:

- The ruling's `id` names the cell: `<tab>.<key>` is a scalar of `.qa/tabs/<tab>.json`;
  `<tab>[<row>].<key>` is the column `<key>` of the row whose naming column prints `<row>`.
- Set the cell to `{"value": <the ruling's value>, "source": {"file": <file>, "quote": <quote>}}`
  after checking the quote is in that file and prints the value. If the ruling is wrong on
  reading, leave the cell as it is.
- Leave `absent_in_source` and `match` rulings alone, and change nothing else in the parts.
