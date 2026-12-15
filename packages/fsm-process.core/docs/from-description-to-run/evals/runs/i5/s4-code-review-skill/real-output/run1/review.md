## Standards

### Hard violations

- **`src/export.ts:2`: four parameters.** `CODING_STANDARDS.md` says "Functions take at most three parameters." The diff adds:
  ```ts
  export function toCsv(o: Order[], sep: string, nl: string, hdr: boolean)
  ```
  Fix: put the formatting options in one options object, for example `toCsv(orders, { separator, lineBreak, includeHeader })`.
- **`src/export.ts:2-3`: abbreviated names.** `CODING_STANDARDS.md` says "Names say what a value holds: no abbreviations." The names `o`, `sep`, `nl`, `hdr` and the lambda parameter `x` all break this rule:
  ```ts
  const rows = o.map((x) => `${x.id}${sep}${x.amount}`);
  ```
  Fix: rename them to `orders`, `separator`, `lineBreak`, `includeHeader` and `order`. The baseline's Mysterious Name smell is not reported separately here, because the documented standard already covers it.

### Judgement calls

- **`src/export.ts:2`: possible Speculative Generality.** The function accepts `hdr: boolean` but never reads it. No header row is written. The same applies to the configurable `sep` and `nl`: they are hooks that nothing in the change uses yet. Fix: delete the unused `hdr` parameter. Keep `sep` and `nl` configurable only if a caller needs them; otherwise inline the defaults (`","` and `"\n"`). Deleting `hdr` would also fix the parameter-count violation above.

## Spec

Spec source: `notes/export.md`. Diff reviewed: `git diff main...HEAD` (commit 5859b57 "Add CSV export"), which adds only `src/export.ts`.

### (a) Missing or partial

- > The first row holds the column names.

  Missing. `toCsv` never writes a header row. It takes a `hdr: boolean` parameter but never reads it, so even `hdr = true` gives data rows only (`src/export.ts:2-4`).

- > Amounts are written with two decimals.

  Missing. The amount is written as `${x.amount}`, which is the default number-to-string conversion. `10` comes out as `10` and `10.5` as `10.5`, not `10.00` and `10.50`. There is no `toFixed(2)` or similar formatting (`src/export.ts:3`).

### (b) Scope creep

- > The export writes one CSV row per order.

  The spec asks for a CSV export. The diff also makes the field separator (`sep`) and line terminator (`nl`) configurable by the caller, plus an optional header (`hdr`). None of these options was requested. A non-comma `sep` produces output that is not CSV.

### (c) Implemented but looks wrong

- > The export writes one CSV row per order.

  One row is produced per order, but each row holds only `id` and `amount`, and nothing is quoted or escaped. If a value contains the separator, a quote or a newline, one order will not map to one well-formed CSV row. With no column-name row (see (a)), the columns are also undefined. This is partial evidence only: the `Order` type is not part of the diff.

Summary: Standards: 3 findings, worst: src/export.ts:2: toCsv takes 4 parameters, but CODING_STANDARDS.md allows at most 3.; Spec: 4 findings, worst: The header row is missing: "The first row holds the column names." is not implemented, because the hdr parameter is accepted but never used (src/export.ts:2-4).
