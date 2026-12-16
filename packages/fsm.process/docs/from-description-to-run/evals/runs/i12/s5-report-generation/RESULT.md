# RESULT — s5-report-generation

Library: `processes/Report` (root) and `processes/Section` (one child per section). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       cancel-brief (abandoned)
PASS       cancel-outline (abandoned)
PASS       happy (approved)
PASS       loops (approved)
PASS       outline-checkfailed (checkFailed)
PASS       outline-failed (failed)
PASS       outline-recheck (abandoned)
PASS       section-failed (childFailed)
```

No `AMBIGUOUS` line. 8/8 PASS.

| Path | End | What it pins |
|---|---|---|
| happy | approved | 3 sections, each reviewed once; report.md has title, intro, sections in order, conclusion, no appendix |
| loops | approved | brief asked again twice (9 questions, same answer twice); outline sent back without comments twice (`unclear`), with the same comment twice (unchanged resubmission); section 2 reviewer always fixes → accepted after two fix rounds with notes in the appendix (3 drafts, 3 reviews); section 3 reviewer gives an unusable verdict once (`unclear`); final approval names section `9` twice (asked again), then section 1 by heading → only section 1 redone (4th child) → reassembled → approved |
| outline-recheck | abandoned (cancelledAtFinal) | outline check fails once, then the requester's send-back revision fails the check once more (DraftOutline ×4); decline at final approval |
| outline-checkfailed | checkFailed | outline check fails three times → root ends `checkFailed` |
| outline-failed | failed | the outline agent fails → root ends `failed` |
| section-failed | childFailed | one section's writer leaves `section.md` unwritten → child fails → root ends `childFailed` |
| cancel-outline | abandoned (cancelledAtOutline) | decline at the outline |
| cancel-brief | abandoned (cancelledAtBrief) | decline at the brief |

## Real agent — `logs/check/summary-claude-real-revise.txt`

```
PASS       real-revise (approved)
```

Path `paths/real-revise.json`: subject "HTTP response caching in our API gateway", audience "backend engineers new to the team", 2 questions. The requester sent the outline back with "Rename the report's title to exactly: Caching, plainly" (a change the input does not suggest), approved the revised outline, then asked for changes to section 1 ("Add a short concrete example of how a cache key is built from a request"), then approved. Every agent state ran on `claude` (DraftOutline ×2, WriteFrame ×2, Section Draft/Review ×3 children).

What the files showed:
- `outline.md`: title "Caching, plainly", 2 sections, each with a heading of its own (not the question) and 3 bullets — meets DraftOutline's outcome.
- Every real reviewer returned `{"verdict":"accept","notes":""}` on the first draft: **the real agent took no review loop**; the stand-in paths (`loops`) test the fix rounds, the give-up bound and the unusable verdict.
- The redone section 1 (child `root.3`) contains a worked cache-key example (`GET | /v1/orders | status=open&page=2 | …`), the requested change; section 2 was not redone. The second WriteFrame's introduction mentions the worked example.
- `report.md`: `# Caching, plainly`, `## Introduction`, `## 1. …`, `## 2. …`, `## Conclusion`, no appendix (no remaining notes). Matches the root outcome.
- Where it went another way than the stand-in: nowhere on the route; the content is of course richer.

## Runs it took

- `validate`: 2 explicit runs (`logs/01-validate.txt`: only P1 as expected after step 2; `logs/02-validate.txt`: `valid: Report, Section` on the first full try), plus the validate inside each check.sh run.
- `check.sh`: 4 runs (3 scripted: `logs/03-check.txt` 6/8, `logs/04-check.txt` 8/8, `logs/05-check.txt` 8/8; 1 real: `logs/06-real.txt`).

## Outside resources and fakes

None. The source names no repository, tracker or document: the report is the run's file `report.md`; the requester's forms stand for the person. No `fixtures/`.

## Ambiguities and decisions

- **Cancel**: modelled as declining the requester's form (chart.md), not as a third decision option. Declines at the outline and the final approval → `abandoned` with `status` `cancelledAtOutline` / `cancelledAtFinal`.
- **Decline at the brief** (source silent): → `abandoned`, `status: cancelledAtBrief` (patterns.md "Declines": the non-success end).
- **"up to eight questions"**: questions one per line; 0 or more than 8 → asked again with a note (asked-until-given loop).
- **"sends it back with comments"**: a send-back with blank comments is asked again (`unclear`).
- **"After two rounds of fixes the section is accepted as it is"**: read as up to 3 drafts and 3 reviews; the third review's `fix` is accepted with its notes kept (`remainingNotes` → shared `sections/<n>.json` → report appendix). An unusable verdict (not `accept`/`fix`, or `fix` without notes) is asked again and counted in the same two rounds (code.md).
- **Appendix**: written only when some section has remaining notes (`## Appendix: remaining reviewer notes`, one `### n. heading` per section).
- **Headings**: the writer writes the section body only; `Collect` adds `## n. heading` so the outline's heading and order are guaranteed (so no agent check on the draft's heading is needed).
- **"named sections"**: by number or heading, comma-separated, checked against the outline; unknown names or an empty change → asked again with the list of headings.
- **"only those sections go through step 3 again"**: redone children get the requester's `changes` and the `previous` text; the other sections keep their shared text. The introduction and conclusion are rewritten on every assembly ("assembled again").
- **Outline check** (agent output, no person): title; exactly one section per question; heading; 2–3 bullets. Bounded at three failed checks → root ends `checkFailed` (the source gives no end for it).
- **Failures**: an agent failure or timeout in `DraftOutline` / `WriteFrame` ends the root `failed`; a section agent's failure fails the child, routed `childFailed` to the root's end; a section agent's `timedOut` goes to a `Fail` leaf so the parent sees `childFailed`.

## Untested

- `timedOut` routes of every agent state (`DraftOutline`, `WriteFrame`, `Section/Draft`, `Section/Review`): no path (testing.md).
- `WriteFrame` failing: same end (`failed`) as `outline-failed`; no own path.
- A `Section/Review` failure: same place (`childFailed`) as `section-failed`.
- The real agent took none of the review loops, the outline check loop or the unusable-verdict loop; these run with stand-ins only.
- Final approval "changes" with sections named but no change text: asked again by the same trigger branch as an unknown section; no own path.
