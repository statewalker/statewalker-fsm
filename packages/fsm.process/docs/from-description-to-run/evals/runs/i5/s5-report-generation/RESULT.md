# RESULT — s5 "Writing a technical report"

Library: `processes/Report` (root) + `processes/Section` (one child per outline section). Mapping and goals: `MAPPING.md`.

## Scripted run (`check.sh .`, logs/check/summary.txt)

```
PASS       approved-first-time (approved)
PASS       brief-too-many (approved)
PASS       cancel-brief (abandoned)
PASS       cancel-final (abandoned)
PASS       cancel-outline (abandoned)
PASS       final-changes-unchanged (approved)
PASS       final-changes (approved)
PASS       final-unusable-sections (approved)
PASS       outline-failed (failed)
PASS       outline-sent-back-unchanged (approved)
PASS       outline-sent-back (approved)
PASS       section-accepted-as-is (approved)
PASS       section-failed (childFailed)
PASS       section-fixed-once (approved)
```

14/14 PASS, no AMBIGUOUS, no VACUOUS.

| Path | What it shows |
|---|---|
| approved-first-time | straight through; both sections accepted first time; appendix says "No remaining reviewer notes." |
| outline-sent-back | outline sent back once with a comment, revised (comment reaches the agent), approved |
| outline-sent-back-unchanged | the same comment twice: Propose visited 3 times |
| section-fixed-once | trade-off section: reviewer lists a missing bullet, writer fixes it, accepted (root.2 Write ×2) |
| section-accepted-as-is | benchmark section the writer cannot measure: fix, fix, then `limit` → accepted as is, notes in the appendix |
| final-changes | requester asks changes to section 2: only one new Section child (3 in all), reassembled, approved |
| final-changes-unchanged | the same change request twice: WriteSections ×3, 4 children |
| final-unusable-sections | changes naming section 9 of 2: asked again with the reason, then approved |
| brief-too-many | nine questions: asked again ("9 questions were given…"), then a valid brief |
| cancel-brief / cancel-outline / cancel-final | each declined form → `abandoned` |
| section-failed | a writer cannot reach internal data (throws) → `childFailed` at the root |
| outline-failed | a subject with no words → outline agent fails → `failed` |

Untested (listed as the skill asks): the `timedOut` of every agent state (leaf `timeout: 15m`, unrouted, so it becomes `failed`, routed to the end); `Assembly/Frame` `failed` (leads to the same root end `failed` as outline-failed); a Section reviewer failing (same `childFailed` end as section-failed).

## Real agent (`check.sh . claude real-tradeoff-approved`, logs/check/summary-claude.txt)

```
PASS       real-tradeoff-approved (approved)
```

- Ended `approved` in 1m20s. Route: Brief → Propose → OutlineReview → WriteSections → Collect → Frame → Compose → FinalReview:approved.
- root.1 (what is event sourcing): Write → Review:accept. root.2 (trade-offs vs CRUD): Write → Review:**fix** → Write → Review:accept — the real reviewer took the fix loop, as the stand-in does for a trade-off question.
- Files read against the outcomes: `outline.md` has a title and one section per question with three bullets each; `report.md` has the title, an introduction, both sections in outline order under `## n. heading`, a conclusion and the appendix ("No remaining reviewer notes."). The revised section 2 replaced the long bullet labels with short ones (**Gains**, **Costs**, **Rule of thumb**); the reviewer accepted it.
- Where the real agent differed from the stand-in: only in wording; the outline variable came back as a JSON object as the prompt asked.

## Counts

- `validate` run by hand: 2 (P1-only after step 2; `valid` after step 4, first try). `check.sh` also validates on each run.
- `check.sh` runs: 3 (scripted 12/14 → scripted 14/14 → real agent 1/1).

## Outside resources

None: the requester (forms) and the agents (writer, reviewer, assistant) are the only actors; the report stays in the run's files. No fixtures.

## Where the source was ambiguous, and what I decided

- **"After two rounds of fixes the section is accepted as it is"**: read as: the reviewer may send it back at most twice; a third `fix` verdict (after the second revision) is turned into `limit` and the section is accepted with that last list of notes kept. (Alternative: accept after the second revision without a third review.)
- **Cancel at the brief**: the source names cancel only at the outline and the final approval; a declined brief form also ends `abandoned` (every form can be declined; abandoned is the only non-approved end the source names).
- **"Up to eight questions"**: none or more than eight → the brief is asked again with the reason (asked-until-given loop).
- **Changes naming no existing section**: asked again with the reason.
- **Requester's comments on changed sections**: one comment for all named sections, passed to each redone Section's writer (`request`) with its previous text (`previous`); the reviewer also checks the section follows it.
- **Remaining notes after a redo**: a redone section that is accepted clean clears its notes (the appendix lists only current notes).
- **Failures** (not in the source): an outline or framing agent failing ends the report `failed`; a section's writer or reviewer failing ends it `childFailed` (no report can be produced).
- **Introduction and conclusion "written by the assistant"**: an agent state (`Frame`); the joining itself is code (`Collect`, `Compose`).
