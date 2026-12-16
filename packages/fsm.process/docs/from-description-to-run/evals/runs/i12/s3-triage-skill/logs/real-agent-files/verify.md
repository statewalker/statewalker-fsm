Verification: confirmed

# Verification of #12: Export crashes on an empty report

Kind: issue (bug). I reproduced it in a scratch clone of the repo (`git clone <repo> work`). The original repo was not touched.

## What I ran

1. `node src/cli.js export --empty` (the reporter's step)
   - The command crashed with exit code 1:
     ```
     TypeError: Cannot convert undefined or null to object
         at Function.keys (<anonymous>)
         at exportReport (src/export/report.js:3:25)
         at src/cli.js:7:74
     ```
   - This matches the report: the export crashes with a TypeError on an empty report. The message text is a little different. The reporter quoted "Cannot read properties of undefined", but Node 22 says "Cannot convert undefined or null to object" for `Object.keys(undefined)`. The cause is the same either way: `rows[0]` is `undefined`.

2. `node src/cli.js export --empty --csv` (for comparison)
   - This printed `name,total` and exited with code 0. The CSV path already gives the output the reporter expected, an empty CSV with only the header.

## Code path

- `src/cli.js` (top-level command dispatch): `--empty` sets `rows = []`. `export` without `--csv` calls `exportReport(rows)`.
- `src/export/report.js:exportReport`: line 3, `Object.keys(rows[0])`, builds the header from the first row. When there are no rows, `rows[0]` is `undefined` and `Object.keys` throws.
- For contrast, `src/export/csv.js:toCsv` uses a fixed header `name,total` and handles an empty report correctly.
