# RESULT — Writing a technical report (s5-report-generation)

Library: `processes/Report` (root) and `processes/Section` (one child per section). Mapping: `MAPPING.md`.

## Scripted paths (`check.sh .`, logs/check/summary.txt)

```
validate: ok; build: ok
PASS       abandon-brief (abandoned)
PASS       abandon-final (abandoned)
PASS       abandon-outline (abandoned)
PASS       brief-unusable (approved)
PASS       draft-bound (childFailed)
PASS       final-changes (approved)
PASS       final-same-twice (approved)
PASS       final-unclear (approved)
PASS       happy (approved)
PASS       outline-check-bound (failed)
PASS       outline-check-once (approved)
PASS       outline-same-twice (approved)
PASS       outline-sendback (approved)
PASS       outline-unclear (approved)
PASS       review-bound (childFailed)
PASS       section-check-once (approved)
PASS       section-fix-rounds (approved)
```

17/17 PASS, no AMBIGUOUS.

| Path | What it shows |
| --- | --- |
| happy | brief → outline approved → 2 sections accepted at first review → report approved; no appendix |
| brief-unusable | nine questions asked again (asked-until-given), then a usable brief |
| outline-sendback | requester's comments revise the outline (outline.md carries them) |
| outline-same-twice | the same send-back comment twice (person-driven loop, identical answer) |
| outline-unclear | send back without comments → asked again |
| outline-check-once / outline-check-bound | the outline agent drops a section once (sent back) / always (`failed` after 3 tries) |
| abandon-brief / abandon-outline / abandon-final | each decline → `abandoned`, `status` withdrawn / cancelledAtOutline / cancelledAtFinal |
| section-fix-rounds | three children: one fix round then accept; two fix rounds then `limit` (accepted as is, notes in the appendix); accept at once |
| section-check-once | writer's wrong heading once; reviewer's garbled verdict once |
| draft-bound / review-bound | writer / reviewer check fails three times → child `failed` → root `childFailed` |
| final-changes | changes to section 2 only: one new child, report reassembled (intro mentions the revision), then approved |
| final-same-twice | the same change request twice (by heading), then approved |
| final-unclear | changes to an unknown section "7" → asked again |

## Real agent (`check.sh . claude real-report`, logs/check/summary-claude.txt)

```
PASS       real-report (approved)
```

Path `paths/real-report.json`: subject "HTTP caching for a public REST API", audience "backend engineers new to HTTP caching", two questions; outline approved; at final approval the requester asks section 1 for "a short curl example showing the response headers"; then approves. Route: Outline → ApproveOutline:approve → Sections (2 children) → Frame → Assemble → FinalApproval:changes → Sections (1 child) → Frame → Assemble → FinalApproval:approved. Took about 2 minutes 15 seconds.

What the files showed, against the outcomes:
- `outline.md`: a title and one section per question, each with a heading (not the question copied) and three bullets: meets the Outline outcome.
- Sections: each starts with `## <heading>`, uses `###` sub-headings, covers every bullet for the audience; section 1 after the change has a `curl -s -D - -o /dev/null …` example with its headers, the rest of the text kept.
- `report.md`: title, Introduction, the two sections in outline order, Conclusion; no appendix (no notes remained). The introduction after the change mentions the curl check.
- The real reviewer accepted every draft at the first review (`verdict: accept`, no notes, in all three `agent.Review.1.json`): the real agent took no fix loop; the scripted paths test the loop and its bound.
- No place where the real agent went another way than the stand-in, other than taking no fix round.

## Count of runs

- `validate` run directly: 2 (after the chart: only P1; after the code: valid, no warnings). Each `check.sh` validates again.
- `check.sh`: 3 (scripted: 16/17 then 17/17; real agent: 1/1).

## Outside resources

None: the report is written into the run's files; nothing is posted. No fixtures.

## Decisions where the source is ambiguous or silent

1. **Fix rounds.** "After two rounds of fixes the section is accepted as it is": up to three reviews and two revisions; a `fix` verdict at the third review is accepted as is (`limit`) with that review's notes kept (`shared/sections/<n>.json`) and listed in the appendix.
2. **Cancel at the brief.** The source names cancels only at the outline and the final approval. A declined brief goes to `abandoned` with `status: "withdrawn"` (the source's only non-success end).
3. **Cancel** is a declined form (`outlineReview`, `final`), `status` telling the two apart.
4. **Send back without comments** / **changes without naming existing sections or saying what to change**: asked again (`unclear`).
5. **"Named sections"**: numbers (1..n) or headings, comma separated.
6. **Changes to a section**: the new child gets the section's current text (`previous`) and the requester's words (`changes`); the writer revises from them. The redone section goes through the full step 3 (draft, review, up to two fix rounds).
7. **Re-assembly**: the introduction and conclusion are written again each time (the sections may have changed).
8. **Appendix**: present only when some section has remaining notes.
9. **Failures** the source does not mention: an agent that fails its check three times, or fails/times out, ends the run (`failed` at the root, `childFailed` for a section).
10. "The assistant" (outline, introduction, conclusion) is an AI agent; writers and reviewers are AI agents as the source says.
11. Engine check on the draft (`## <heading>` first line): not in the source, needed so the assembly keeps outline order.

## Untested

- `timedOut` routes of every agent state (Outline, Frame, Draft, Review).
- `Frame` failing (an empty intro.md or conclusion.md): no honest input makes it so.
- An outline agent that writes nothing at all (agent `failed`): same end as outline-check-bound.
