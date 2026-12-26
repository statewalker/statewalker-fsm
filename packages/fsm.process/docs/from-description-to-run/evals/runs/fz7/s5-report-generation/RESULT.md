# RESULT

The library (`TechnicalReport` with one `ReportSection` child per section) passed every scripted path (`verified` = true). The two `real-*` paths were not run.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       bound-propose-outline (checkFailed)
PASS       decline-give-brief (abandoned)
PASS       full (approved)
PASS       outline-repeat (abandoned)
PASS       report-repeat (abandoned)
PASS       sendback-propose-outline (approved)
```

## Paths and ends

| path | end reached |
| --- | --- |
| `bound-propose-outline` | `checkFailed` |
| `decline-give-brief` | `abandoned` |
| `full` | `approved` |
| `outline-repeat` | `abandoned` |
| `report-repeat` | `abandoned` |
| `sendback-propose-outline` | `approved` |
| `real-approved` | not run (needs the real agent) |
| `real-sendback` | not run (needs the real agent) |

No path ends on `failed` or `childFailed`.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `states:condition:GiveBrief` | The brief holds "up to eight questions", and the outline has one section per question. May a brief be given with no question at all, which leaves the report without sections? | At least one question, at most eight. The text sets only the upper limit ("up to eight questions the report must answer"); the lower limit is practice, not text: the outline has "one section per question", so a brief with no question would give a report with no sections, nothing to write, review or assemble. | fact | expert |

Open questions: none. No answer is of kind `assume`. The lower limit of one question rests on practice, not on the source's text, as the answer says.

## Outside resources

None. The source names no outside system, so there is no fake and no `fixtures/` folder. The scripted paths replace the agents with stand-ins (`processes/*/scripted/`).

## Ambiguities and decisions

These were decided while modelling and building, and were not asked as questions. Please confirm them.

| ambiguity | decision |
| --- | --- |
| The source names cancelling only at the outline and at the final approval | Cancelling or declining the brief form also ends `abandoned` |
| How the brief's questions are entered | One per line; blank lines are dropped; 1 to `maxQuestions` (8) |
| How sections are named | Each outline section has a unique lower-case hyphenated id |
| How changes to named sections are asked | The requester lists section ids separated by commas and gives one text of changes; every named section's writer gets the whole text |
| What "two rounds of fixes" counts | Two revisions are allowed; a third list of fixes accepts the section as it is, and that list is kept as the remaining notes |
| No limit on outline or report revisions | Both loops run until the requester approves or cancels |
| A draft, review, outline, introduction or conclusion that fails its check | Retried, at most 3 rounds, then `checkFailed` |

## Coverage

`logs/coverage.json` lists one `untaken` pair:

| pair | why |
| --- | --- |
| `TechnicalReport/WriteSections:childFailed` | A gap to fill. It needs a section child that ends without an accepted text (`checkFailed` or `failed`), and no path makes a child do that. |

Also untested, although not in `untaken`: no path's taken list has `revise` or `checkFailed` for `DraftSection`, `ReviewSection` or `WriteIntroAndConclusion`, and no path ends on `failed`. A `failed` end comes from failing work; the check failures could be scripted in further paths.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort | code lines (triggers, handlers, coded stand-ins) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 8 | 14 | 6 | 1 | 3 | normal: 2 | medium: 2 | 0, 0, 0 |
| `ReportSection` | 3 | 5 | 0 | 0 | 2 | normal: 2 | medium: 2 | 0, 0, 0 |

In total there are 0 lines of code, so there is no residue to explain.

## Next step

Run the paths with the real agent: `check.sh <work> claude real-approved`, then `check.sh <work> claude real-sendback`.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/bound-propose-outline.trace.json`
- `logs/check/decline-give-brief.trace.json`
- `logs/check/exit.txt`
- `logs/check/full.trace.json`
- `logs/check/outline-repeat.trace.json`
- `logs/check/report-repeat.trace.json`
- `logs/check/sendback-propose-outline.trace.json`
- `logs/check/summary.txt`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/residue.json`
- `logs/validate.txt`
- `paths/bound-propose-outline.json`
- `paths/decline-give-brief.json`
- `paths/full.json`
- `paths/outline-repeat.json`
- `paths/real-approved.json`
- `paths/real-sendback.json`
- `paths/report-repeat.json`
- `paths/sendback-propose-outline.json`
- `processes/ReportSection/lib/standins.ts`
- `processes/ReportSection/process.fsm.json`
- `processes/ReportSection/process.json`
- `processes/ReportSection/prompts/DraftSection.md`
- `processes/ReportSection/prompts/ReviewSection.md`
- `processes/ReportSection/scripted/index.ts`
- `processes/ReportSection/scripted/standins.json`
- `processes/TechnicalReport/lib/standins.ts`
- `processes/TechnicalReport/process.fsm.json`
- `processes/TechnicalReport/process.json`
- `processes/TechnicalReport/prompts/ProposeOutline.md`
- `processes/TechnicalReport/prompts/WriteIntroAndConclusion.md`
- `processes/TechnicalReport/scripted/index.ts`
- `processes/TechnicalReport/scripted/standins.json`
