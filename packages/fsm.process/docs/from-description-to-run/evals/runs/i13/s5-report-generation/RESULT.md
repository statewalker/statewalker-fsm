# RESULT — Writing a technical report (`Report` + child `Section`)

## check.sh (scripted, every path) — `logs/check/summary.txt`

```
PASS       cancel-brief (abandoned)
PASS       cancel-final (abandoned)
PASS       cancel-outline (abandoned)
PASS       final-changes (approved)
PASS       happy (approved)
PASS       outline-check-bound (checkFailed)
PASS       outline-check-once (approved)
PASS       outline-failed (failed)
PASS       outline-loop (approved)
PASS       section-bound (approved)
PASS       section-checks (approved)
PASS       section-failed (childFailed)
```

No `AMBIGUOUS` line.

## Real agent (step 5b) — `logs/check/summary-claude-real-changes.txt`

```
PASS       real-changes (approved)
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Frame.1.json: claude
  agent    agent.Frame.2.json: claude
  agent    agent.Outline.1.json: claude
```

- Path `real-changes`: brief (2 questions, audience "city council members with no engineering background"), outline approved, final approval asks for changes to section 2 ("Start the section with one sentence that begins with the words "In short:" …"), then approved. End: `approved` (as expected).
- Every agent state ran with the real agent: Outline, Draft (3 children: 2 in round 1, 1 in round 2), Review (3), Frame (2 visits).
- What the files showed: `outline.md` has a title and one section per question with three bullets each, every assumption marked ("assumes a local site survey …"). `report.md` has `# <title>`, `## Introduction`, both sections in outline order, `## Conclusion`; section 2 in round 2 starts with "In short: residents keep their homes, …" and keeps the rest of the earlier text (the `previous` parameter worked). The introduction names the two questions in order; the conclusion repeats the "In short" sum-up and adds no new facts beyond assumptions it marks. No appendix: no notes remained.
- Where it went another way than the stand-ins: the real reviewer accepted every draft on its first review (`{"verdict":"accept","notes":""}` in `root.{1,2,3}/jobs/agent.Review.1.json`), so the review/fix loop (L4) and its bound were not taken by the real agent; they run with the stand-ins only (`section-bound`, `section-checks`). Outline was usable at once (no `revise`).
- Not run by a real agent: none (every agent state was visited).

## Runs it took

- `validate` (own runs): 2 — `logs/01-validate-chart.txt` (P1 only, step 2), `logs/02-validate-code.txt` (`valid: Report, Section`).
- `check.sh`: 3 — all scripted paths (12/12 PASS on the first run), the real path with stand-ins, the real path with claude. Each `check.sh` also validates and builds.

## Paths and what each shows

| Path | End | What only it shows |
| --- | --- | --- |
| happy | approved | one round everywhere, outline.md numbered sections, no appendix |
| outline-loop | approved | Brief asked again twice (9 questions), outline send-back without comments asked again twice, the same send-back sent twice (unchanged resubmission), revised title |
| outline-check-once | approved | the outline check sends back once (`Outline:revise`, 2 visits) |
| outline-check-bound | checkFailed | the outline check's bound (3 visits, `outlineTries: 3`) |
| outline-failed | failed | an agent failure at the root (Outline) |
| section-checks | approved | reviewer verdict invalid once (`root.1/Review:unclear`), writer's unchanged revision once (`root.2/Draft:unchanged`) |
| section-bound | approved | two fix rounds then accepted with notes; appendix lists them; a clean sibling with empty notes |
| section-failed | childFailed | a writer failing, the parent's `childFailed` route |
| final-changes | approved | changes naming a section not in the outline asked again; changes to section 2 twice (same answer), only that section respawned (4 children), Frame rerun |
| cancel-brief / cancel-outline / cancel-final | abandoned | each decline, `abandonedAt` = brief / outline / final |

## Outside resources

None. The source names no repository, tracker or document; the brief is a form, the report the output file `report.md`. No fixtures.

## Ambiguities and decisions

- **"up to eight questions"**: 1–8 non-empty lines; 0 or more than 8 asks again with a note (asked until given).
- **"After two rounds of fixes the section is accepted as it is"**: at most two `fix` rounds, i.e. up to three drafts and three reviews; the third `fix` verdict becomes `accepted` with its notes kept in `keptNotes` and shared in `sections/<n>.json`. An unchanged revision (`Draft:unchanged`) and an invalid verdict (`Review:unclear`) count in the same two rounds (code.md: "counted in the bound").
- **"lists what to fix"**: a `fix` verdict with no notes is invalid (`unclear`).
- **"asks for changes to named sections"**: section numbers, comma-separated, one change text for all named sections. Numbers outside the outline, no numbers, or no text → asked again with a note.
- **"only those sections go through step 3 again"**: a new `Section` child per named section (fresh review rounds), given the requester's `changes` and the `previous` shared text. Unnamed sections keep their text and notes.
- **"before the report is assembled again"**: the introduction and conclusion (Frame) are rewritten too, to match the changed sections; the source does not say whether they are.
- **Cancel at the brief**: the source names cancelling only at the outline and final approval; a declined brief also ends `abandoned` (`abandonedAt: "brief"`), patterns.md "Declines".
- **Engine ends** the source does not name: `checkFailed` (outline shape broken three times), `failed` / `timedOut` (Outline or Frame agent), `childFailed` (a section's writer or reviewer failed or timed out).
- **Requester** is one role (`requester`) for all three forms.

## Untested / stand-in only

- `Outline`/`Frame` `timedOut`, `Section` `timedOut` → `TimedOut` → `failed`: no path (testing.md: an agent's `timedOut` needs none).
- `Frame` failing: shares the root `failed` end with `outline-failed` (one path per place).
- `Section/Review` failing (a required `verdict` unwritten): shares `childFailed` with `section-failed`.
- The Frame check (both files non-empty) has no wrong-once path: an empty or missing file is also rule 1.
- The section writer's failure in `section-failed` is keyed by the question "What does the classified annex say?"; no honest input makes the real writer fail.
- The review loop (fix, unclear, unchanged, bound) was not taken by the real agent (it accepted every draft).
