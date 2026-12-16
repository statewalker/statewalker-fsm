# RESULT — s5-report-generation (eval i8)

Library: `processes/Report` (root) and `processes/Section` (one child per section). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       abandoned-brief (abandoned)
PASS       abandoned-final (abandoned)
PASS       abandoned-outline (abandoned)
PASS       approved (approved)
PASS       brief-unusable (approved)
PASS       failed-outline (failed)
PASS       final-changes-same (approved)
PASS       final-changes (approved)
PASS       final-unclear (approved)
PASS       outline-check (approved)
PASS       outline-sendback-same (approved)
PASS       outline-sendback (approved)
PASS       outline-unclear (approved)
PASS       review-check (approved)
PASS       section-bound (approved)
PASS       section-fix (approved)
PASS       write-check (approved)
```

17/17 PASS, no AMBIGUOUS line.

## Real agent (step 5b) — `logs/check/summary-claude.txt`

```
PASS       real-outline-sendback (approved)
```

Path `paths/real-outline-sendback.json` with the Claude CLI: ended **approved**, in about 2m20s.

- **Outline loop (requester-driven).** The requester sent the outline back: "Put the words 'for backend engineers' in the title." The real agent changed the title from "HTTP Caching at the Edge: A CDN Primer for Backend Engineers" to "… for backend engineers". Both outlines had 2 sections of 3 bullets.
- **Section review loop (agent-driven).** The real reviewer drove one fix round on section 2 on its own. Its note (`root.2/jobs/agent.Review.1.json`): "In the surrogate key / cache tag bullet, the header name for Akamai is wrong: Akamai uses `Edge-Cache-Tag`, not `Cache-Tag`…". The writer fixed it (`agent.Write.2.json` summary: "Fixed the surrogate-key bullet … `Edge-Cache-Tag`"), and the second review accepted it. Section 1 was accepted at the first review.
- **Files** (copy: `logs/real-report.md`, 2711 words). The report has `# <title>`, `## Introduction`, the two sections in outline order (each starts with `## <heading>` and uses `###` subsections), and `## Conclusion`. It has no appendix, because no notes remained (both sections were accepted). The introduction names both questions, and the conclusion draws the sections together. This meets the outcomes in MAPPING.md.
- **Where it differs from the stand-ins:** the real writers used `###` subsections, which the prompt allows. The real run never reached the two-round bound: the stand-in paths `section-bound`, `section-fix` and `review-check` test that.

## Effort

- `validate` runs: 4 by hand (`logs/01`, `02`, `03`, `05`). check.sh also validates on every run.
- `check.sh` runs: 3 (2 scripted: `logs/04` (14/17), `logs/06` (17/17); 1 real: `logs/07`).

## Outside resources

None. The source names no repository, tracker or outside file. "The requester" is the role `requester` on the forms `brief`, `outlineReview` and `final`. No fixtures.

## Decisions where the source was ambiguous or silent

1. **"After two rounds of fixes the section is accepted as it is."** Decided: draft → review → (fix → revise → review) at most twice. A third `fix` verdict becomes `acceptWithNotes`, and that third review's notes are "the reviewer's remaining notes". Path `section-bound`.
2. **Where remaining notes go.** In `shared/sections/<n>.json` beside the section ("kept beside it"). They are listed in `report.md` under `## Appendix: reviewer notes` only when there are any, since the source does not ask for an empty appendix.
3. **Decline of the brief form.** The source names cancelling only "at the outline or at the final approval". A requester who declines the brief goes to the source's non-success end `abandoned`, with `abandonedAt: "brief"` (patterns.md). Path `abandoned-brief`.
4. **"Up to eight questions" outside 1–8.** The brief is asked again (asked until given), with the count in the message. Path `brief-unusable`.
5. **A send-back of the outline with no comment, and "changes" naming no (or an unknown) section.** Both are asked again (`unclear`). Paths `outline-unclear` and `final-unclear`. A person-driven loop is unbounded, as the source says ("revises it until it is approved").
6. **"Only those sections go through step 3 again."** A new `Section` child for each named section only, given its previous accepted text and the change request. The others keep their shared text. Path `final-changes` (3 children: 2 + 1).
7. **Introduction and conclusion "written by the assistant".** An agent state `Frame`. Joining the sections in outline order and building the appendix is code (`Collect`, `Compose`), so the order cannot drift.
8. **Input checks the source implies.** One section per question, with two or three bullets (`Outline`, bounded at 3 tries, then `failed`). A section starting with its heading (`Write`, the same bound). A verdict of accept or fix with notes (`Review`, the same bound).
9. **A section that ends otherwise than `published`** (a timed-out child) fails the report (`Sections` → `failed`). A failed child gives `childFailed`. The source is silent on both.

## Untested routes (no honest input reaches them)

- `Sections` `childFailed` (a section failing): only a writer or reviewer malformed 3 times in a row or a crashed agent reaches it. The bounded loops themselves are tested once each (`write-check`, `review-check`).
- `Outline` malformed 3 times → `failed`: the loop is tested once (`outline-check`). `failed` from Outline is tested by an unanswerable question (`failed-outline`).
- `Frame` `failed` (intro/conclusion missing or with a heading), and `timedOut` on `Outline`, `Frame`, `Section/Write` and `Section/Review` (leaf timeout 20m).
- Declines of `brief`, `outlineReview` and `final` are each tested (`abandoned-brief`, `abandoned-outline`, `abandoned-final`).

## Paths

| Path | End | Shows |
| --- | --- | --- |
| approved | approved | the short route; report parts in order |
| outline-sendback | approved | requester's comments reach the outline (revised title) |
| outline-sendback-same | approved | the same comment twice (Outline ×3) |
| outline-unclear | approved | send-back with no comment, asked again |
| abandoned-outline / abandoned-final / abandoned-brief | abandoned | `abandonedAt` outline / final / brief |
| brief-unusable | approved | 9 questions refused, asked again |
| section-fix | approved | one review fix round (missing bullet) |
| section-bound | approved | two fix rounds, then accepted with notes in the appendix |
| final-changes | approved | changes to section 2 only (one more child) |
| final-changes-same | approved | the same change request twice |
| final-unclear | approved | changes naming no section / section 5 of 2 |
| outline-check | approved | malformed outline (4 bullets) sent back once |
| write-check | approved | wrong heading sent back once |
| review-check | approved | invalid verdict sent back once |
| failed-outline | failed | an unanswerable question: the Outline agent writes nothing |
| real-outline-sendback | approved | real Claude CLI agents (step 5b) |
