# RESULT — s5 report generation → `Report` + `Section`

Library: `processes/Report` (root) and `processes/Section` (one child per section, spawned by `Report/Sections`).

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       brief-outline-loops (approved)
PASS       cancel-final (abandoned)
PASS       cancel-outline (abandoned)
PASS       final-changes (approved)
PASS       happy (approved)
PASS       outline-checkfailed (checkFailed)
PASS       outline-wrong-once (approved)
PASS       review-invalid-bound (childFailed)
PASS       section-loops (approved)
PASS       writer-fails (childFailed)
```

## Real agent — `logs/check/summary-claude-real-happy.txt`

```
PASS       real-happy (approved)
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

Path `real-happy`: brief "Caching in web services" for backend engineers, two questions; outline approved; final approval asks for changes to section 1 ("Add a short comparison of LRU and LFU eviction."), then approves. Ended `approved`, through every agent state (Outline, Frame ×2, Draft ×3, Review ×3).

- The real outline had a title and one section per question with three bullets each (passed the shape check first time).
- Every real reviewer returned `verdict: accept`, `notes: ""` on the first round: the real agent took no review/fix loop, so the loops (fix, fix-bound with notes in the appendix, unchanged draft, invalid verdict) are tested by the stand-ins only (`section-loops`, `review-invalid-bound`).
- The redone section 1 (child `root.3`, `changes` + `previous`) holds an LRU/LFU comparison table; section 2 was not redone (only 3 children). The report has `# title`, `## Introduction`, `## 1. …`, `## 2. …`, `## Conclusion`, no appendix (no notes remained): it meets the root outcome. The introduction mentions the LRU/LFU comparison: Frame re-ran after the change round.
- Where it went another way than the stand-in: nowhere on the route; the real texts are much longer (≈1900 words).

## Runs it took

- validate: 3 direct runs (`logs/01..03-validate.txt`), plus one inside each check.sh run.
- check.sh: 4 runs (happy alone; all 10 paths; real-happy with stand-ins; real-happy with claude). All passed first time.

## Outside resources

None: the source names no repository, tracker or linked document. No `fixtures/`.

## Decisions where the source was ambiguous or silent

- **Questions as a list**: one per line in a text field (a form schema takes no arrays); 0 or more than 8 asks again ("up to eight").
- **Brief decline** → `abandoned` with `status: "cancelled at brief"` (patterns "Declines": the source's non-success end), although the source names only the outline and final approval as cancel points. Untested by a path (shares the end with `cancel-outline`/`cancel-final`).
- **"After two rounds of fixes"**: two `fix` verdicts; a third `fix` sends `accepted` with the notes kept (`keptNotes` → `shared/sections/<n>.json` → appendix). At most three reviews per section per round.
- **"kept beside it"** = `shared/sections/<n>.json` next to `shared/sections/<n>.md`.
- **Appendix** only when notes remain (`## Appendix: remaining reviewer notes`, one `###` per section).
- **Section headings in the report** are numbered (`## 1. <heading>`) to make outline order visible.
- **Final changes**: sections named by number or heading, comma-separated; a name not on the outline, no name, or no comments asks again. One comment applies to every named section.
- **A redone section** starts a new child with `changes` (the comments) and `previous` (its accepted text); its fix rounds count afresh (two more).
- **Engine failures** (no wording in the source): Outline/Frame `failed`/`timedOut` end the root; Draft/Review `timedOut` and the `bounces` bound go to `Section/Abort` (`failed`), so the parent sees `childFailed`; `childFailed` ends the root. An outline failing its shape check three times ends the root on `checkFailed`.
- Roles: requester, assistant (Outline, Frame and the code steps), writer, reviewer.

## Untested

- Declines of `brief` (→ `abandoned`): same end as the two tested declines.
- `timedOut` routes of Outline, Frame, Draft, Review (no path, per testing.md).
- `failed` of Outline and Frame (no honest input makes them fail: no outside resource).
- Writer `unchanged` reaching its bound (`checkFailed` via Draft): same counter (`bounces`) and same end as `review-invalid-bound`.
- In `writer-fails`, the sibling child `root.2` is cancelled when the parent leaves `Sections`; its end depends on timing, so it is not pinned.
- The real agent took none of the review loops (see above).
