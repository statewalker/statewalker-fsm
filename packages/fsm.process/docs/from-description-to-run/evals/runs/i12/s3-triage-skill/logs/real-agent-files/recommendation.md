# Recommendation for #12: Export crashes on an empty report

## Recommendation

- **Category:** bug
- **State:** ready-for-agent

**Reasoning:** Something is broken. The triage run reproduced the crash: `node src/cli.js export --empty` throws `TypeError: Cannot convert undefined or null to object` at `src/export/report.js:3`. The message wording is slightly different from the report, but it is the same crash. The cause is known and small. `exportReport` builds its header from `Object.keys(rows[0])`, and `rows[0]` is `undefined` when the report is empty. The expected behaviour is clear: output a header and no rows. `toCsv` already does this with a fixed `name,total` header, so there is a model to follow. An agent can fix this without more input. It should guard against empty input or use the known Report fields (name, total) for the header, then add a regression test for exporting an empty report. There are no open questions for the reporter and no earlier triage notes. The item has no comments.

## Codebase

- `src/cli.js`: `--empty` sets `rows = []`. Plain `export` calls `exportReport(rows)`. `export --csv` calls `toCsv(rows)`.
- `src/export/report.js`: this is where the bug is. The header comes from `Object.keys(rows[0])`, which crashes on an empty report.
- `src/export/csv.js`: `toCsv` writes the fixed header `name,total` and handles empty reports correctly. `export --empty --csv` prints `name,total`.
- **Already implemented?** No. The CSV path already works on empty reports, but the default `export` command still crashes. `implementedAt` is empty.
- **Prior rejections:** None that apply. `.out-of-scope/xml-export.md` (#3) rejects XML export, which is a different matter. ADR 0001 (British spelling) does not apply.
