# RESULT: s5 report generation → `Report` + `Section`

## Scripted paths (`logs/check/summary.txt`)

```
PASS       brief-declined (abandoned)
PASS       brief-unusable (approved)
PASS       final-changes (approved)
PASS       final-declined (abandoned)
PASS       happy (approved)
PASS       outline-check-bound (abandoned)
PASS       outline-check-once (approved)
PASS       outline-declined (abandoned)
PASS       outline-sendback (approved)
PASS       review-undecided (childFailed)
PASS       section-fix-once (approved)
PASS       section-limit (approved)
```

12/12 PASS, no AMBIGUOUS line.

## Real agent (`logs/check/summary-claude.txt`)

```
PASS       real-report (approved)
```

Path `paths/real-report.json` (Claude Code CLI 2.1.348, every agent state real: `Outline` ×2, `Section/Draft` ×2,
`Section/Review` ×2, `Frame` ×1), end `approved`, route
`Brief → Outline → ApproveOutline:sendBack → Outline → ApproveOutline:approve → Write → Collect → Frame → Assemble → FinalApproval:approved`.

- The requester's send-back ("Add the cost of each option to the section on choosing a provider.") was followed:
  the revised outline's section 2 gained the bullet "Set out the cost of each option side by side…", still
  three bullets, one section per question, so the outline check never sent it back (no `retry`).
- Both reviewers returned `accept` on the first draft (`review.md`: "Nothing to fix."): the real agents took
  no review/fix loop; the scripted paths `section-fix-once` and `section-limit` test it.
- `report.md` (~3,000 words): `# <title>`, `## Introduction` (three paragraphs, no heading of its own),
  `## 1. …`, `## 2. …` (writers used `###` sub-headings only, as the prompt allows), `## Conclusion`, no
  appendix (no notes). Matches the outcomes in MAPPING.md.
- Where the real agent went another way than the stand-in: nowhere on the route; the stand-in's wording differs only.

## Runs it took

- `validate`: 3 direct runs (01: P1 only, as step 2 asks; 02: two P2; 03: valid), plus one inside each `check.sh`.
- `check.sh`: 3 (2 scripted: 11/12 then 12/12; 1 real: PASS).

## Outside resources

None. The source names no repository, tracker or document; no fixtures.

## Decisions where the source is ambiguous or silent

1. **Brief decline** (source names cancels only at the outline and the final approval): goes to `abandoned` with
   `status: "withdrawn"` (patterns.md: a requester withdrawing goes to the not-success end). Tested: `brief-declined`.
2. **"up to eight questions"**: 1 to 8 non-empty lines; 0 or more than 8 asks again (`unusable`). Tested: `brief-unusable`.
3. **Outline rules** ("one section per question", "two or three bullet points") are checked by the `Outline` trigger;
   a broken rule goes back to the agent, the third in a row ends `abandoned` with `status: "outlineCheckFailed"`
   (the source's only not-success end, although the source means a requester's cancel there). Tested: `outline-check-once`, `outline-check-bound`.
4. **An outline sent back but returned unchanged** is not detected (rule 1 accepts last visit's output); the requester
   sees it again and can send it back again. Not checked by a trigger.
5. **"After two rounds of fixes"**: reviews 1 and 2 may send `fix`; review 3 still asking for fixes sends `limit` and
   the section is accepted as is, the reviewer's `review.md` kept as its notes. Counted with `state:visit` of `Review`
   (per child instance). Tested: `section-fix-once`, `section-limit`.
6. **"Remaining reviewer notes are listed in an appendix"**: the appendix appears only when some section kept notes.
7. **Final changes**: sections are named by number or heading (one per line or comma-separated); a name matching no
   section, or no text saying what to change, asks again. Redone children get the request as `changes` and the
   previous accepted text as `previous`; the intro/conclusion are rewritten on each assembly (`Frame` re-runs). Tested: `final-changes` (unusable once, same change twice).
8. **A reviewer with no usable verdict** (neither accept nor fix, or a fix listing nothing) fails the section at once;
   the parent's `childFailed` ends the run (the source says nothing about failing writers). Tested: `review-undecided`.
9. **Agent failures** (`Outline`, `Frame`, `Draft`, `Review` failing or passing `agent.timeout` of 20 min) end the run
   `failed` / `childFailed`; the source has no end for them.
10. **People**: one role, `requester`, for all three forms; "the assistant", writers and reviewers are agent states.

## Untested

- `Section/Draft`'s check (section.md not empty) and `Frame`'s check (intro.md and conclusion.md not empty): no honest input breaks them.
- `failed` of `Outline`, `Frame`, `Section/Draft` (no outside resource: no honest input makes them fail); a failed child is tested once (`review-undecided`).
- Agent `timeout` routes (they become `failed`).
- `ApproveOutline` and `FinalApproval` declines are tested separately (`outline-declined`, `final-declined`); all declines go to `Abandon`.
