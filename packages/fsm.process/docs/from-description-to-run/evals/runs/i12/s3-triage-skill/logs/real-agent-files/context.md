# Context for #12

## The item

- **Kind:** issue
- **Number:** #12
- **Title:** Export crashes on an empty report
- **Author:** bob (not a collaborator; collaborators are maint, alice)
- **Created:** 2026-11-05
- **State:** open
- **Labels:** `type: bug` (bug), `triage` (needs-triage)

**Body:**

> Steps: run `node src/cli.js export --empty`. Expected an empty CSV with a header. Got: TypeError: Cannot read properties of undefined.

**Comments:** none.

## Prior triage notes

None. The item has no comments, so there are no earlier AI triage notes and no open questions.

## Redundancy check

This is a bug report, so "already implemented" does not apply. I still looked at the code to check the report.

Glossary terms: **Report** (a list of rows with a name and a total) and **Export** (writing a report to a file format).

Where I looked:
- `GLOSSARY.md`, `docs/adr/0001-british-spelling.md` (ADR 0001 is about spelling and does not apply here).
- `src/cli.js`: with `--empty`, `rows = []`. `export` without `--csv` calls `exportReport(rows)`. With `--csv` it calls `toCsv(rows)`.
- `src/export/report.js`: `exportReport` builds the header from `Object.keys(rows[0])`. For an empty report `rows[0]` is `undefined`, so it throws.
- `src/export/csv.js`: `toCsv` writes a fixed header, `name,total`, and works on an empty report.
- `src/paginate.js`, `src/total.js`, `test/` have nothing to do with export.

Reproduction (run locally):
- `node src/cli.js export --empty` → `TypeError: Cannot convert undefined or null to object` at `src/export/report.js:3` (`Object.keys(rows[0])`). This confirms the crash. The message wording differs slightly from the report.
- `node src/cli.js export --empty --csv` → prints `name,total`, which is what the reporter expected ("an empty CSV with a header").

Finding: the bug is real, in `src/export/report.js` (the default text export uses the first row to make its header). The CSV path already handles empty reports, but that does not fix the bug. The default `export` command still crashes. implementedAt = "".

## Prior rejections

None. The only file, `.out-of-scope/xml-export.md` (XML export, #3), rejects adding an XML format. That has nothing to do with an empty report crashing.
