# RESULT — Writing a technical report (s5)

Library: `processes/Report` (root) and `processes/Section` (child, one per section and round).
Mapping: `MAPPING.md`. Paths: `paths/*.json`. Logs: `logs/`.

## check.sh output (final run, `logs/05-check.txt`)

```
validate: ok; build: ok
PASS       approved-mixed-reviews (approved)
PASS       brief-nine-questions (approved)
PASS       cancel-at-final-declined (abandoned)
PASS       cancel-at-final (abandoned)
PASS       cancel-at-outline-declined (abandoned)
PASS       cancel-at-outline (abandoned)
PASS       final-changes-unchanged (approved)
PASS       final-changes-unknown-name (approved)
PASS       final-changes (approved)
PASS       frame-agent-fails (failed)
PASS       outline-agent-fails (failed)
PASS       outline-revised-unchanged (approved)
PASS       outline-revised (approved)
PASS       section-writer-fails (childFailed)
```

All with the scripted stand-ins (`--agent scripted`); the real-agent mode was not run.

## Attempts

- `validate`: 2 standalone (1: chart only, P1 errors as expected; 2: `valid: Report, Section`), plus one inside each `check.sh` run.
- `check.sh`: 2 (1: 13/13 PASS; 2: 14/14 PASS after adding `brief-nine-questions`). No failing run.

## What each path covers

| Path | End | Covers |
| --- | --- | --- |
| approved-mixed-reviews | approved | one section per review outcome: accept, one fix then accept, two fixes then `limit` (notes in the appendix) |
| brief-nine-questions | approved | nine questions → eight kept, eight sections, eight children |
| outline-revised | approved | outline sent back once |
| outline-revised-unchanged | approved | outline sent back twice with the same comment |
| cancel-at-outline / -declined | abandoned | cancel by decision / by declining the form |
| final-changes | approved | changes to sections 2 (by number) and 3 (by heading): only those rewritten (root.4, root.5); section 2 again at the limit |
| final-changes-unchanged | approved | the same change to section 1 asked twice |
| final-changes-unknown-name | approved | no recognised section name → every section rewritten |
| cancel-at-final / -declined | abandoned | cancel at the final approval |
| outline-agent-fails / frame-agent-fails | failed | an assistant agent fails |
| section-writer-fails | childFailed | one section writer fails |

## Where the source was ambiguous, and what I decided

- "up to eight questions": one per line in a text field; more than eight → the first eight are kept.
- "asks for changes to named sections": names are numbers or headings, comma-separated, with one
  comment for all of them; unknown names are ignored; none recognised → every section is rewritten.
- A section rewritten after the final approval is a new `Section` child that gets its previous text
  and the requester's comment, and again up to two rounds of reviewer fixes.
- "After two rounds of fixes the section is accepted as it is": draft → review → fix → revise →
  review → fix → revise → review; a third fix list ends as `limit`, its notes kept beside the
  section (shared `notes/<n>.md`) and listed in the appendix. A cleanly accepted section has no notes.
- Notes of a section rewritten later are replaced by the new child's notes.
- Cancel exists only at the outline and the final approval (the source's words), as a decision and
  as a declined form; the brief has no cancel.
- Agent failures are not in the source: the run ends (`failed`, or `childFailed` for a section).
- No outside resources: the report is `report.md` in the root instance, shown at the final approval.
