# RESULT — eval i11 s5-report-generation

Library: `processes/Report` (root) and `processes/Section` (one child per section). Mapping in
`MAPPING.md`.

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
PASS       approved (approved)
PASS       brief-declined (abandoned)
PASS       brief-unusable (approved)
PASS       final-changes-same (approved)
PASS       final-declined (abandoned)
PASS       final-unclear (approved)
PASS       outline-check-bound (checkFailed)
PASS       outline-check-once (approved)
PASS       outline-declined (abandoned)
PASS       outline-sendback-same (approved)
PASS       outline-unclear (approved)
PASS       section-fix-bound (approved)
PASS       section-fix-once (approved)
PASS       section-review-failed (childFailed)
```

14/14 PASS, no AMBIGUOUS.

| Path | What it covers |
|---|---|
| approved | the main route, 3 sections accepted clean, report.md parts, appendix "None" |
| brief-unusable | loop 1 (9 questions twice, then 2) |
| brief-declined | decline of the brief → `abandoned`, `status: withdrawn` |
| outline-sendback-same | loop 3, same comments twice |
| outline-unclear | loop 4, a send-back without comments twice (missing, then spaces) |
| outline-declined | end `abandoned`, `status: cancelledAtOutline` |
| outline-check-once | loop 2, the outline's shape is wrong once (4 bullets) |
| outline-check-bound | loop 2 bound → `checkFailed` |
| section-fix-once | loop 5, one fix round |
| section-fix-bound | loop 5 bound: two fix rounds, accepted as is, notes in the appendix and in `shared/sections/2.json` |
| final-changes-same | loop 6, the same change request for section 2 twice: only section 2 redone (5 children for 3 sections), and the redone child fails its review once (revise, then fail the check once) |
| final-unclear | loop 7, a change request naming section 7 of 3, twice |
| final-declined | end `abandoned`, `status: cancelledAtFinal` |
| section-review-failed | the reviewer's verdict is unusable → child `failed` → root `childFailed` |

## Real agent, `logs/check/summary-claude.txt`

```
PASS       real-outline-revise (approved)
  agent    agent.Draft.1.json: claude      (×2, one per section)
  agent    agent.Review.1.json: claude     (×2)
  agent    agent.DraftOutline.1.json: claude
  agent    agent.DraftOutline.2.json: claude
  agent    agent.Frame.1.json: claude
```

Path `paths/real-outline-revise.json`: 2 questions. The requester sends the outline back with "Change
the report's title to exactly: Queue Adoption Brief" (a change the inputs do not suggest), then
approves the outline and the report. It ended `approved` in about 70 s. Every agent state ran with
the real agent (no "not run by a real agent" line).

What the files showed:
- `outline.md` (second draft): `# Queue Adoption Brief`, two sections in question order, 3 bullets
  each. The `outline` variable passed the shape check on both visits. The revision changed only the
  title, as asked, and tightened the bullets.
- `section.md` ×2: substantial text that makes each bullet. `review.md` ×2: `Verdict: accept` with a
  bullet-by-bullet check against the points and the audience.
- `introduction.md` and `conclusion.md` are plain paragraphs with no headings, as the prompt asks.
  `report.md` has every part in order, and its appendix reads "None".
- **The real agent took no review loop**: both reviewers accepted the first draft. The fix loop
  (one round, and the bound) is tested only by the stand-ins (`section-fix-once`,
  `section-fix-bound`, `final-changes-same`).
- Where it differs from the stand-in: the Frame and Draft agents invented context about "our" current
  order flow ("Today, order intake calls payment, inventory and fulfilment directly"). The brief
  does not say this. The source gives the agents no facts beyond the subject, so they write from
  general knowledge. A brief with more context would need a start parameter, and the source names
  none.

## Runs it took

- validate: 2 standalone (`logs/01`, `logs/02`), plus the validate inside each check.sh run (3).
  5 in all, and 2 of them reported errors: the chart-only run had the expected P1 errors, and the
  code validated on its first try.
- check.sh: 3 runs (`approved` alone, all 14 paths, the real path). Every path passed on its first
  run.

## Outside resources

None. The subject comes as text in the brief, and the agents write from their own knowledge. No
`fixtures/`.

## Ambiguities and decisions

- **"up to eight questions"**: 1 to 8 non-blank lines. Zero or more than eight asks again
  (`unusable`, loop 1).
- **Brief declined**: the source names no cancel at the brief. Per patterns.md (a decline that fits
  no named end goes to the end that is not a success), it goes to `abandoned` with
  `status: "withdrawn"`.
- **"sends it back with comments"**: a send-back without comments is asked again (`unclear`). A
  revised outline is not checked for being different from the last one, because the requester sees it
  again.
- **The outline's shape** (title, one section per question, 2–3 bullets each) is checked by the
  trigger. A failed check sends the outline back, at most 3 failed checks in a row, then
  `checkFailed`. That is the root's end for this failure, since the source names none. The counter
  resets when the requester sends the outline back.
- **"After two rounds of fixes the section is accepted as it is"**: the review runs after every fix.
  At the third review (two fix rounds done), a `fix` verdict is read as `accept`, and its notes are kept
  as `remainingNotes` → `shared/sections/<slot>.json` → the report's appendix.
- **A reviewer verdict that is neither accept nor fix** (or fix without notes) fails the Section at
  once. The parent receives `childFailed` and the root ends `childFailed`. The source says nothing
  about failures.
- **"changes to named sections"**: the form takes section numbers (comma-separated) and what to
  change. Unusable numbers or empty comments ask again (`unclear`, loop 7). The redone sections get
  the change request and their previous text as parameters. Their review also checks the change.
- **Agent failure/timeouts**: `DraftOutline`, `Frame`: `failed`/`timedOut` end the root on that
  event. In `Section`, `failed` fails the child, and `timedOut` goes to `TimedOut`, which returns
  `failed`. All of these are **untested**: no honest input makes these agents fail.
- **Section headings in report.md** are numbered (`## 2. Main risks`), so the requester can name
  sections by number.
- **Roles**: every form is addressed to role `requester`.

## Untested checks

- `Section/Draft` (section.md not empty) and `Frame` (both files not empty): an empty file fails rule
  1 / waits. No stand-in path gets them wrong. Per step 5, the checks later steps depend on (the
  outline's shape and the review verdict) got their paths first.
- Agent `timedOut` routes, and `failed` of `DraftOutline`, `Frame` and `Section/Draft`.
