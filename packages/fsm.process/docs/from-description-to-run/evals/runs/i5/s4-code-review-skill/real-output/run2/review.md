## Standards

### Hard violations

- **`src/export.ts:2` — too many parameters.** `toCsv(o: Order[], sep: string, nl: string, hdr: boolean)` takes four parameters. This breaks `CODING_STANDARDS.md`: "Functions take at most three parameters."
- **`src/export.ts:2-3` — abbreviated names.** `o`, `sep`, `nl`, `hdr` and the lambda parameter `x` are abbreviations. This breaks `CODING_STANDARDS.md`: "Names say what a value holds: no abbreviations." Better names: `orders`, `separator`, `lineEnding`, `includeHeader`, `order`.

### Judgement calls

- **`src/export.ts:2` — possible Speculative Generality.** The `hdr: boolean` parameter is never read in the body (`const rows = o.map((x) => \`${x.id}${sep}${x.amount}\`); return rows.join(nl);`). It is a hook for a need the code doesn't serve. Fix: delete it until a header row is actually produced. This also clears the parameter-count violation above.
- **`src/export.ts:2` — possible Primitive Obsession / Data Clumps.** `sep: string, nl: string, hdr: boolean` are loose primitives that together describe one CSV format. Fix: bundle the ones that stay into a small `CsvOptions` type, for example `{ separator, lineEnding }`. That would also keep the signature within the documented three-parameter limit.

## Spec

Spec: `notes/export.md`. Diff: `git diff main...HEAD` (commit 779209a "Add CSV export"), which adds `src/export.ts`.

### (a) Missing or partial

- > The first row holds the column names.

  This is missing. `toCsv` takes an `hdr: boolean` parameter but never uses it, and only the order rows are joined. No header row (for example `id,amount`) is written in any case.

- > Amounts are written with two decimals.

  This is missing. `${x.amount}` writes the raw JavaScript number (`Order.amount: number`), so `5` comes out as `5` and `12.5` as `12.5`, not `5.00` and `12.50`. There is no `toFixed(2)` or other formatting.

### (b) Scope creep

- > The export writes one CSV row per order.

  The spec describes CSV output, but `toCsv` makes the caller choose the separator (`sep`), the line ending (`nl`) and whether to add a header (`hdr`). The spec asks for none of these options. Because the separator can be anything, the output might not be CSV at all. The `hdr` flag also makes the header optional, which goes against the spec's requirement that the first row always holds the column names.

### (c) Implemented but looks wrong

- > The export writes one CSV row per order.

  The code does produce one row per order (`o.map(...)`), but the fields are not escaped or quoted. An `id` that contains the separator, a quote or a newline would break one order's row into extra or misaligned columns or rows. That breaks the "one row per order" guarantee.

Summary: Standards: 4 findings, worst: src/export.ts:2 toCsv takes four parameters (o, sep, nl, hdr), breaking CODING_STANDARDS.md "Functions take at most three parameters."; Spec: 4 findings, worst: Header row missing: "The first row holds the column names." is not implemented; the hdr parameter is ignored and no column names are written.
