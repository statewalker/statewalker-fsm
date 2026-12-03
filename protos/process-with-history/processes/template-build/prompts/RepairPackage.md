The acceptance gate failed. Its verdict is in `.report/template/anchors.json`: each failure has a
`group` and a `message`. Fix what it reports in the package files, then stop — the gate runs again.

What each group means and how it is fixed:

- `PARSE`, `STRUCTURE`, `PHASE` — fix `template.json` (every id in `layout.flow`, every flow entry
  a section or a box, phase `analysis`/`both` carries `analysis.guidance`).
- `PLACEHOLDER` — replace the `<<…>>` with what the examples show.
- `EXAMPLE` — a heading no example prints: re-spell it exactly as the example outline in
  `.report/work/examples/*.json` spells it (in `template.json`, then the style guide's checklist
  heading). Never invent a heading.
- `CHECKLIST` — add the missing `### <heading>` checklist to `style_guide.md`.
- `SCHEMA` — name the missing id as a quoted key in `content_schema.md`'s worked example.
- `DESK` — copy `desk_rules.md` byte for byte to `.report/template/desk_rules.md`.
- `NOTES` — write the evidence lines in `derivation_notes.md`.

Fix from the examples, never by weakening a value until the check stops matching. Add one line per
fix to `derivation_notes.md`: `- [REPAIR:<group>] <what you changed>`.
