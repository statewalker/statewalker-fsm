# RESULT — Writing a technical report (s5-report-generation)

Library: `processes/Report` (root) and `processes/Section` (one child per section, at the same time). Mapping: `MAPPING.md`.

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS       approved-first (approved)
PASS       brief-decline (abandoned)
PASS       changes (approved)
PASS       draft-bound (childFailed)
PASS       final-cancel (abandoned)
PASS       frame-bound (checkFailed)
PASS       outline-bound (checkFailed)
PASS       outline-cancel (abandoned)
PASS       review-bound (childFailed)
PASS       revised (approved)
```

No `AMBIGUOUS`, no `MAPPING.md` line.

`logs/check/summary-claude-real-outline-title.txt` (real agent):

```
PASS       real-outline-title (approved)
```

Counts: 4 `validate` runs (logs/01, 03, 04; plus the one inside each check.sh), 4 `check.sh` runs (2 full scripted, 1 scripted dry run of the real path, 1 real-agent run), plus 1 `check.sh --mapping`.

## Paths and what each shows

| path | end | shows |
| --- | --- | --- |
| `approved-first` | approved | brief asked until given (9 questions twice, then 2), outline approved at once, every section accepted, no appendix |
| `revised` | approved | outline sent back twice with the same comment (a person's loop, round repeated), section 1 one fix, section 2 two fixes then `acceptedAsIs` with its note in the appendix, section 3 an invalid verdict once |
| `changes` | approved | outline check once (`revise`), draft check once, frame check once, final change request naming no section (`unusable`), then changes to section 2 only (3 children in all), reassembly, approval |
| `brief-decline`, `outline-cancel`, `final-cancel` | abandoned | the three places a decline leads, `status` `cancelled` |
| `outline-bound`, `frame-bound` | checkFailed | the outline and frame checks at their bound (3 tries) |
| `draft-bound`, `review-bound` | childFailed | the draft and review checks at their bound in a child → `Abort` → `failed` → parent `childFailed` |
| `real-outline-title` | approved | real agent: a send-back asking a title the inputs do not suggest |

## Real agent (step 5b)

Path `real-outline-title` (`check.sh . claude real-outline-title`), ended `approved` as expected. 7 agent calls, all played by `claude`: `DraftOutline` ×2, `Draft` ×2, `Review` ×2, `Frame` ×1.

- Loop taken: the requester's send-back. Outline 1 was titled "Message Queues: A Primer for Backend Engineers New to Messaging"; after the comment `Call it "Message queues for small teams".` outline 2 had exactly that title and kept the sections. `report.md` starts `# Message queues for small teams`.
- Both reviewers returned `verdict: accept`, `notes: ""` on the first round: the section fix loop and `acceptedAsIs` were **not taken by the real agent** (only by the stand-ins on `revised`).
- Files against outcomes: `report.md` has `# title`, `## Introduction` (two paragraphs naming both sections), both sections under their `##` headings in outline order using only `###` inside, `## Conclusion`, no appendix (no notes kept). The sections mark assumptions ("We assume…", "assumed here"), as the Draft prompt asks. Nothing of the stand-ins' mechanics shows in the form messages.
- It differed from the stand-ins in length and depth only.

Untested by the real agent: the outline check, the draft and frame checks, the review's invalid-verdict check (rules no honest input breaks; the stand-ins take them), the section fix loop and its bound.

## Readings and decisions

| point | decision |
| --- | --- |
| "up to eight questions" | 1–8 non-empty lines; 0 or 9+ re-asks the brief with a note. Zero questions read as unusable (assumed) |
| a decline at the brief | the source names cancel only "at the outline or at the final approval"; a decline of the brief form is read as the same cancel: `abandoned`, `status` `cancelled` (people.md: else the source's non-success end) |
| "After two rounds of fixes the section is accepted as it is" | two fix requests send the draft back; the third review runs on the twice-fixed draft and either accepts it or, asking fixes again, ends `acceptedAsIs` with its notes kept (more specific rule wins at the bound; agents.md "runs after every fix") |
| "the reviewer's remaining notes kept beside it" | shared `sections/<n>.notes.md` beside `sections/<n>.md`; the appendix lists them under `### <n>. <heading>`; no appendix when no note was kept (assumed) |
| "only those sections go through step 3 again" | the redo round spawns only the named sections (by number or heading), each a new instance given its previous text and the change request; the others keep their shared results; introduction and conclusion are rewritten on reassembly |
| a change request naming no section, or no comment | re-asked with a note (`unusable`), not routed anywhere else |
| a send-back of the outline without comments | sent back with the reason "Say what to change." (the Talk example's pattern) |
| a section check failing at its bound / a section agent failing | the child fails, the parent ends on `childFailed`: the source has no non-success end but the requester's cancel, and nothing outside needs to survive a failure |
| `DraftOutline`, `Frame` check failing at its bound | root `checkFailed` |
| timeouts | none: the source sets no time; agent failures route `failed` only |
| roles assumed | `assistant` runs `Sections` (coordinator), `Join`, `Compose`; `writer` runs `Abort`, `Publish` |
| forms used `questions` with a `decision` enum | approve / sendBack (outline), approve / changes (final): a choice with text (people.md) |

## Failure routes untested

- `failed` of `DraftOutline` and `Frame` (root `failed`) and of `Draft`, `Review` (child `failed` → `childFailed`): no honest input makes these agents fail (no outside resource); the `childFailed` route is shown by `draft-bound` and `review-bound`.
- `Draft`'s "unchanged after a fix" check: no honest key (the stand-in always revises); listed untested.
- The review bound shares `Abort` and the parent's `childFailed` end with the draft bound; both have their own path anyway.

## Outside resources

None. The subject, audience and questions come from the requester's brief; nothing is read from or written to an outside system, so there are no fixtures.

## Ambiguities

See `MAPPING.md` "Ambiguities": two rounds of fixes vs "the writer revises" (path `revised`), "only those sections" vs "every section at the same time" (path `changes`).
