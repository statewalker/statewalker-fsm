# RESULT — Writing a technical report → `Report` + `Section`

Library: `processes/Report` (root: Brief → Outline{Propose, Approve} → Write (one `Section` child per
section, joined on `job:*`) → Assemble{Gather, Frame, Join} → Final) and `processes/Section`
(Draft ⇄ Check, at most two rounds of fixes → Publish to the shared data). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       approved (approved)
PASS       brief-declined (abandoned)
PASS       brief-unusable (approved)
PASS       final-cancel (abandoned)
PASS       final-changes-same (approved)
PASS       final-changes (approved)
PASS       final-unusable (approved)
PASS       outline-cancel (abandoned)
PASS       outline-revise-same (approved)
PASS       outline-revise (approved)
PASS       section-failed (childFailed)
PASS       section-fix (approved)
PASS       section-limit (approved)
```

13/13 PASS, no AMBIGUOUS line (first run `logs/03-check.txt`, final run `logs/05-check.txt`).

| path | what it shows |
| --- | --- |
| approved | straight through: outline approved first time, both sections accepted first review, report approved |
| brief-unusable | 9 questions → `Brief:unusable` → asked again (loop 1) |
| brief-declined | brief form declined → `abandoned` (source silent; decided) |
| outline-revise / outline-revise-same | outline sent back once / twice with the same comment (loop 2) |
| outline-cancel | outline form declined → `abandoned` (source end) |
| section-fix | child 1 reviewer asks for benchmark numbers once, then accepts (loop 3, unbounded part) |
| section-limit | child 1 never satisfies the reviewer: fix, fix, `limit` → accepted with notes in `shared/notes/1.md` and the appendix (loop 3 bound) |
| final-changes / final-changes-same | changes to section 2 once / twice with the same data: only section 2 is respawned (3 / 4 children) and the report reassembled (loop 4) |
| final-unusable | changes to a section that does not exist (`7`) → asked again (loop 5) |
| final-cancel | final form declined → `abandoned` (source end) |
| section-failed | a bullet needing confidential data: the writer fails, child fails, root ends `childFailed` |

## Real agent (step 5b) — `check.sh <work> claude section-fix`

`logs/04-check-claude-section-fix.txt` (summary), `logs/claude/section-fix.txt` (full run with route),
`logs/claude/outline.md`, `logs/claude/report.md` (what the agents wrote).

- Ended **approved**, as expected; the path's route/file checks **FAIL** because the real agents took
  another way inside child 1: `Draft → Check:fix → Draft → Check:fix → Draft → Check:limit → Publish`
  (child 2: `Check:accepted` first time).
- Why: the brief asks "Which benchmark shows the speed-up?" and gives no data. The real writer,
  following its prompt, refused to invent numbers and said so; the real reviewer kept asking for the
  actual benchmark; after two fixes the section was accepted as it is and the reviewer's notes went to
  the appendix. That is the source's rule working as written. The stand-in, by contrast, "finds"
  numbers after one fix — it invents data the real agent rightly would not. The stand-in for
  `section-fix` is therefore less honest than the real agent; the real run matches the
  `section-limit` shape.
- Files against the outcomes: `outline.md` has a title and one section per question, each with three
  bullets; `report.md` has the title, an introduction, both sections in outline order under
  `## <n>. <heading>`, a conclusion, and an appendix with the reviewer's four remaining notes for
  section 1. Intro and conclusion are prose without their own headings, as the prompt asked. Content is
  accurate and states plainly that no benchmark data was supplied.

## Counts

- `validate` runs: 2 direct (`logs/01-validate.txt`: P1 only; `logs/02-validate.txt`: valid) + 3 inside check.sh.
- `check.sh` runs: 3 (scripted 13/13, real agent 1 path, scripted 13/13 again to restore `logs/check/`).

## Outside resources and fakes

None. The requester is answered by the path files; the writers, the reviewer and the assistant are
agent states with scripted stand-ins. Nothing is sent outside the run: the report is `report.md` of the
root instance, sections and notes go through the run's shared data (`sections/<n>.md`, `notes/<n>.md`).
No `fixtures/`.

## Ambiguities and decisions

- "After two rounds of fixes the section is accepted as it is": the reviewer reviews after each fix;
  when the third review still lists fixes, the section is accepted with those notes. Sections accepted
  earlier have no notes (appendix says "No remaining reviewer notes.").
- "Up to eight questions": 0 or more than 8 is unusable; the brief form is asked again with the reason.
- Declining the brief form: not named by the source as a cancel point; treated as `abandoned` too.
- A writer or reviewer that fails (or times out, 10m): the section cannot be accepted, so the report
  stops: root ends `childFailed`. The outline or framing agent failing ends the root `failed`. The
  source says nothing about failures.
- Changes at the final approval: named by section number or heading; the redone section's writer gets
  its previous text and the requested changes, and the section goes through the whole step 3 again
  (draft, review, up to two fixes). Its notes replace the old ones. Naming no existing section asks again.
- The outline review is a `questions` form (`approve` / `revise` + comments); cancel is declining it.
