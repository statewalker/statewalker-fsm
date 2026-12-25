# RESULT — Writing a technical report

Processes: `Report` (root), `Section` (one child per outline section, all at the same time).

## Scripted paths (`logs/check/summary.txt`)

```
PASS       approved-plain (approved)
PASS       brief-reask-outline-cancel (abandoned)
PASS       checks-wrong-once (approved)
PASS       final-cancel (abandoned)
PASS       frame-bound (checkFailed)
PASS       outline-bound (checkFailed)
PASS       section-fails (childFailed)
PASS       section-rounds-changes (approved)
```

No AMBIGUOUS.

| Path | Covers |
| --- | --- |
| approved-plain | main chain; two sections in parallel; an accepting review's minor remark in the appendix |
| brief-reask-outline-cancel | brief asked until 1–8 questions (same unusable answer twice); outline sent back twice with the same comment; cancel at the outline |
| section-rounds-changes | review bound (two rounds of fixes, then accepted with notes in the appendix); one fix then accepted; final review asked until a real section is named (twice); changes to one named section, twice; only that section redone (4 children) |
| checks-wrong-once | outline check wrong once (4 bullets); outline unchanged after the requester's comments (check, then revised); draft with its own `##` heading once; invalid verdict once |
| outline-bound / frame-bound | the outline check and the intro/conclusion check reach their bound (`checkFailed`) |
| section-fails | a section's draft check reaches its bound → `GaveUp` → `failed` → root `childFailed` |
| final-cancel | cancel at the final approval |

## Real agent (`logs/check/summary-claude-real-approved.txt`)

```
PASS       real-approved (approved)
```

Path `real-approved` (subject "Choosing between SQLite and PostgreSQL for a small internal web app", two questions). All six agent jobs ran with `claude` (Outline, 2× Draft, 2× Review, Frame). It took no loop: both reviewers accepted on the first review. The files meet the outcomes: `outline.md` has a `#` title and two `##` sections of three bullets; the drafts have only `###` subheadings; `report.md` holds title, Introduction, both sections in order, Conclusion, and the appendix.

Where it differed from the stand-ins: on the first real run the reviewers accepted *with minor notes*, which the Review trigger dropped (the appendix said "No remaining reviewer notes"). I changed the trigger to keep an accepting review's notes too, added a stand-in case pinning it (approved-plain), and reran: the appendix now lists both reviewers' notes. The real headings keep the question marks (the stand-in strips them); no check depends on it.

## Counts

- `validate` runs: 3 by hand (`logs/01`, `02`, `07`), plus one inside every `check.sh`.
- `check.sh` runs: 7 (4 scripted over all or one path, 1 scripted dry run of the real path, 2 with the real agent).

## Outside resources

None. The source names no repository, tracker or document; everything is written inside the run. No fixtures.

## Ambiguities and decisions

- **Brief cancel**: the source names cancels only "at the outline or at the final approval". A decline of the brief form goes to `abandoned` too (patterns.md: the source's non-success end). Not covered by its own path (it leads to the same end as the outline cancel).
- **"After two rounds of fixes"**: read as: the reviewer reviews after every fix; the third review accepts whatever its verdict, keeping its notes. Fix rounds count only real fix requests; invalid verdicts and broken or unchanged drafts count in a separate `bounces` (third → `checkFailed`, the section fails).
- **Remaining reviewer notes**: notes from the bounded accept *and* minor notes an accepting reviewer gives are both "remaining" and go into the appendix, grouped per section under `###` headings; with none, the appendix says "No remaining reviewer notes."
- **The outline** is the file `outline.md` in a fixed Markdown shape (`#` title, `##` heading, `- ` bullets); the trigger parses it into `plan`. "One section per question" is checked as a count, in order; whether each section answers its question is left to the assistant (no trigger can judge it).
- **Revising the outline** after comments must change `outline.md` (an unchanged file is sent back, counted in the same 3-try bound as format failures; the count resets when the requester sends the outline back).
- **Named sections** at the final approval: numbers or headings, one per line or comma-separated; any name not in the outline, or none, re-asks with a note. The redone section's child gets the previous text and the requester's comments as parameters; its draft must differ from the previous text. The intro and conclusion are written again on each assembly.
- **Assembly** is split: `Collect` (code: sections in order, notes), `Frame` (the assistant's intro and conclusion), `Assemble` (code: `report.md`).
- **Cast assumptions**: `Collect` and `Assemble` act for the assistant (code); one writer and one reviewer per section instance.

## Untested

- Brief decline (→ `abandoned`, same as the outline cancel).
- Agent `failed` and `timedOut` of `Outline`, `Frame`, `Draft`, `Review`: no honest input makes them fail. `section-fails` covers the `childFailed` route.
- Frame check wrong once (its bound path covers the check; past three wrong-once checks, per testing.md).
- Real agent through the loops: no honest input forces a reviewer to ask for fixes; the real path takes the main chain only.
