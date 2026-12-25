# RESULT — "Writing a technical report" (s5-report-generation, skill variant b)

Library: `processes/Report` (root) and `processes/Section` (one child per section).
Mapping: `MAPPING.md`. Paths: `paths/*.json`.

## Scripted runs (`logs/check/summary.txt`)

```
PASS       abandoned-brief (abandoned)
PASS       abandoned-final (abandoned)
PASS       abandoned-outline (abandoned)
PASS       approved (approved)
PASS       checks-wrong-once (approved)
PASS       final-changes-twice (approved)
PASS       outline-check-failed (checkFailed)
PASS       outline-sendback-twice (approved)
PASS       section-failed (childFailed)
PASS       unusable-answers (approved)
```

## Real agent (`logs/check/summary-claude-real-main.txt`)

```
PASS       real-main (approved)
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Frame.1.json: claude
  agent    agent.Frame.2.json: claude
  agent    agent.Propose.1.json: claude
```

Path `paths/real-main.json`: brief with two questions, outline approved, final approval asks a change to section 2 ("Add a short Markdown table comparing cron with Apache Airflow on retries, dependencies and monitoring"), then approved. End: `approved`, as expected, route as pinned (`FinalApproval:changesAsked` → `WriteSections` → `FinalApproval:approved`), 3 children.

- Every agent state ran on the `claude` adapter (Propose, Draft ×3, Review ×3, Frame ×2).
- No agent loop was taken: the outline passed its check first time, and each reviewer returned `accept` at once (`outcome.call.outputs` = `{"verdict":"accept"}` in all three `agent.Review.1.json`), so the fix loop and the "accepted as it is" bound were not exercised by the real agent (the stand-in covers them on `approved`). The appendix therefore says "No reviewer notes remain."
- The requester's change request was applied by the redone writer (root.3): section 2 gained a "Cron compared with Apache Airflow" table on dependencies, retries and monitoring, while section 1 kept its round-1 text.
- report.md against the outcome: `# <title>`, `## Introduction`, both sections as `## <heading>` in outline order (sub-headings `###` only), `## Conclusion`, `## Appendix: remaining reviewer notes`. The writer marked unconfirmed causes as assumptions, as the prompt asks; no fake mechanics leak into the text (there are no fakes).
- Differences from the stand-in: the real outline has 3 bullets per section and long headings; the real Frame introduction runs three paragraphs. Nothing else.

## Counts

- validate runs: 3 standalone (`logs/01..03-validate.txt`; only #1 had errors: P1/A3 as step 2 expects; #2 had 3 A2 warnings) (plus the one inside each check.sh run)
- check.sh runs: 4 (`logs/04`: approved only; `logs/05`: all 10 scripted paths, 10 PASS; `logs/06`: real-main dry run, scripted; `logs/07`: real-main with claude)

## Outside resources

None. The source names no repository, tracker, email or URL; all agents work only from the run's data, so there are no fixtures.

## Ambiguities and decisions

- **Who cancels and how**: "the requester cancels at the outline or at the final approval" → the decline of the `outline` form and of the `report` form, both to the end `abandoned` (`status: "cancelled"`).
- **Declining the brief** (not a place the source allows a cancel): people.md's "else" rule → the source's non-success end `abandoned` with `status: "withdrawn"`; no new end.
- **"up to eight questions"**: 1–8; more than eight, or none, re-asks the brief with a note (asked until given). Questions are one per line in a text field (forms take no arrays).
- **"sends it back with comments"**: an outline rejection needs a non-blank comment; a rejection without one re-asks the form (`unclear`).
- **"After two rounds of fixes the section is accepted as it is"**: read as draft → review → (fix 1) revise → review → (fix 2) revise → review; if this third review still asks for fixes, the section is accepted as it is and that review's notes are its "remaining notes" (kept in `sections/<n>.json`, listed in the appendix). At most three reviews, two revisions.
- **Appendix when no notes remain**: `## Appendix: remaining reviewer notes` is always written, with "No reviewer notes remain." when empty.
- **"asks for changes to named sections"**: sections named by heading or number, comma-separated, plus one change request for all of them; a name that matches no section, or no change text, re-asks the form (`unclear`). Only the named sections are spawned again (`section-<n>-r<round>`), with the change request and the section's previous text; the others keep their shared text and notes. Then the report is joined, framed (introduction and conclusion rewritten) and assembled again.
- **Writer and reviewer checks not in the source** (`(engine)` checks): the draft's first line must be `## <heading>` (the assembler pastes sections under `# <title>`) and a revision must differ from the text it revises; the review verdict must be `accept` or `fix` with notes. Each bounced check goes back with a `Check:` reason; the third bounce in a child fails it (`failed` → parent `childFailed` → root end `childFailed`).
- **Outline check** (one section per question, heading, 2–3 bullets, unique headings): three tries, then `checkFailed` (root end); the source has no end for it.
- **Engine ends** `failed` (Propose or Frame agent failed), `childFailed`, `checkFailed` are failures of the run, outside the source's two ends.
- **Roles**: `requester`, `assistant`, `writer`, `reviewer` as the source names them; no `(assumed)` sender.

## Paths and what each shows

| Path | End | Shows |
|---|---|---|
| approved | approved | main chain; three children ending differently: accepted at once, after one fix, as is after two fixes (notes in the appendix) |
| outline-sendback-twice | approved | requester sends the outline back twice with the same comment (a whole round repeated); revision shown in the form |
| final-changes-twice | approved | requester asks changes to one named section twice (by heading, then by number); only it is redone; round-1 notes kept in the appendix |
| unusable-answers | approved | brief with 9 questions twice, outline reject without comment twice, final changes naming an unknown section twice |
| abandoned-brief | abandoned | brief declined (`status: withdrawn`) |
| abandoned-outline | abandoned | outline form declined (`status: cancelled`) |
| abandoned-final | abandoned | final form declined after the report was assembled |
| checks-wrong-once | approved | outline check fails once; draft heading check fails once; review verdict check fails once |
| outline-check-failed | checkFailed | the outline check reaches its bound |
| section-failed | childFailed | a writer's heading check reaches its bound: the child fails, the parent ends `childFailed` |

## Untested

- `failed` of `Propose` and `Frame` (agent failures): no honest input makes the stand-ins fail; listed.
- The review-verdict bounce reaching its bound (`Review` → `failed`): same route as `section-failed` (child fails → `childFailed`), not run on its own.
- The "unchanged revision" and "unchanged after a change request" checks of `Draft`: the stand-in always revises; listed.
