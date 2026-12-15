# RESULT: s5 report generation

Library: `processes/Report` (root) and `processes/Section` (one child per section, all spawned at once).

## Scripted run (`check.sh .`, logs/check/summary.txt)

```
PASS       approved (approved)
PASS       brief-decline (abandoned)
PASS       brief-too-many (approved)
PASS       final-cancel (abandoned)
PASS       final-changes-same (approved)
PASS       final-changes (approved)
PASS       final-decline (abandoned)
PASS       final-unknown-section (approved)
PASS       outline-cancel (abandoned)
PASS       outline-decline (abandoned)
PASS       outline-revise-same (approved)
PASS       outline-revise (approved)
```

No `AMBIGUOUS` or `VACUOUS` line. A negative control (a scratch copy of `final-changes` pinning
`"Sections": 5`) fails as it should (logs/05-check-negative-control.txt).

| Path | End | What it shows |
| --- | --- | --- |
| approved | approved | 3 sections in parallel: one accepted at once, one after one fix round (cost figure), one at the two-round limit with its notes kept (risk owner) and listed in the report's appendix |
| outline-revise | approved | outline sent back once with comments, revised, approved |
| outline-revise-same | approved | outline sent back twice with the same comments (loop with unchanged data) |
| outline-cancel | abandoned | requester cancels at the outline |
| outline-decline | abandoned | requester declines the outline form |
| brief-decline | abandoned | requester declines the brief form |
| brief-too-many | approved | nine questions, twice (unchanged), then one: the `unusable` loop |
| final-changes | approved | changes to section 2 only: one new Section child, report reassembled with the change, new introduction and conclusion |
| final-changes-same | approved | the same change to section 3 twice (unchanged data): two redo children, each at the limit again |
| final-unknown-section | approved | an unknown section name, then no name: `unusable` twice; then a section named by heading |
| final-cancel | abandoned | requester cancels at the final approval |
| final-decline | abandoned | requester declines the final form |

Child outcome kinds: accepted at once, accepted after a fix, accepted at the limit (all in `approved`).

## Real agent (`check.sh . claude real-sections`, logs/check/summary-claude.txt)

```
PASS       real-sections (approved)
```

Path `paths/real-sections.json`: a brief on moving CI from Jenkins to a managed service, for
engineering managers, with two questions (a yearly cost comparison; remaining risks and their
owners). Ended `approved` (route `Brief → Planning/Outline → ApproveOutline → Sections → Assembly → FinalApproval`).

- **Outline** (real assistant): a title and exactly two sections, three bullets each, in the
  questions' order; `outline.md` in the asked format. Passed the trigger's count check first time.
- **Section 1, cost** (`root.1`): `Write → Review:fix → Write → Review:accept`. The real reviewer's
  reason, quoted from the run (`agent.Review.1.json`): "Fix the low and high one-off migration costs,
  which do not follow from the stated inputs. Low: 8 engineer-weeks × $3,300 + … ≈ $36,500, not
  $30,000. … State the assumption behind the concurrency/seat fees … Name who owns the next steps you
  recommend …". The second draft made each fix: the report shows a one-off cost breakdown table with
  $36,500 / $54,000 / $110,000, assumptions next to the concurrency and storage rows, the
  0.55 / 0.4 engineer range, and an owner for each next step.
- **Section 2, risks** (`root.2`): accepted at first review; it names an owner for each group of risks.
- **No section reached the two-round limit**, so `shared/notes/` is empty and the report has no
  appendix, which is what the source asks for when no notes remain. The limit path is covered only by the
  scripted stand-ins (`approved`, `final-changes-same`).
- **Assembly**: `report.md` holds `# <title>`, `## Introduction` (subject, audience, the two
  questions), both sections in outline order, `## Conclusion` (the answers in short and next steps).
  Every fact in Assembly's outcome holds.
- **Where the real agent went another way than the stand-in**: the stand-in reviewer asks for fixes
  on the risk section (no named owner) and accepts the cost section after one round; the real writer
  named owners at once (accepted first time), and the real reviewer sent back the cost section for
  arithmetic and missing assumptions, not for a missing figure. The flow is the same, for different reasons.

## Counts

- validate runs: 3 direct (`$FSM validate`: 1 with P1 only, 2 valid) plus 5 inside check.sh
- check.sh runs: 5: 1 single path (approved), 2 full scripted (12/12 PASS both times), 1 negative control on a scratch copy (expected FAIL), 1 real agent (PASS)

## Outside resources

None. The source names no repository, tracker or outside file: the brief is the requester's form,
the report is the output file `report.md` of the root instance (the sections and notes are in the
run's shared data, `shared/sections/<n>.md`, `shared/notes/<n>.md`). No fixtures.

## Untested routes

- `failed` / `timedOut` of `Outline` and `Frame` (root ends `failed` / `timedOut`), and `failed` /
  `timedOut` of `Section/Write` and `Section/Review` (root ends `childFailed`): no honest input makes
  the stand-ins fail, and the timeouts are 30 minutes. `Outline` also sends `failed` when the outline
  does not have one section per question with two or three bullets: no path, the stand-in always
  complies.
- `Sections` → `failed` (a child that ended without `published`): defensive, unreachable with the
  chart as drawn (every child end other than `published` is a failure the engine reports as
  `childFailed` first).

## Ambiguities and decisions

- **"After two rounds of fixes the section is accepted as it is"**: the reviewer reviews after each
  revision; a third review that still lists fixes ends the loop (`limit`), and its notes are the
  "remaining notes" kept beside the section (`shared/notes/<n>.md`) and listed in the appendix.
  At most 3 writes and 3 reviews per section.
- **Cancel at the brief**: the source names cancel only "at the outline or at the final approval";
  a declined brief form goes to `abandoned`, the end that fits.
- **"named sections"**: by number or by (part of) heading, comma-separated. A request naming no section,
  or one not in the outline, goes back to the form with the reason (`unusable`).
- **A redone section** gets the requester's comments (`changes`) and its previous text (`previous`),
  and goes through the full review loop again, its fix count reset.
- **Introduction and conclusion** are rewritten on every assembly, since sections changed.
- **"up to eight questions"**: one per line in the form (arrays are not allowed in a form schema);
  none or more than eight is sent back (`unusable`).
- **The outline approval form** is a `questions` form with `decision` (approve / revise / cancel)
  and `comments`, not an `approval`, since the source has three outcomes.
