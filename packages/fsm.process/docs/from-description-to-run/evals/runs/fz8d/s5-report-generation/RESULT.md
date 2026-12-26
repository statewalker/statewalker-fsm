# RESULT

## Check

Every path passed (`verified` = true). The summary, `logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       approved (approved)
PASS       bound-propose-outline (checkFailed)
PASS       cancel-outline (abandoned)
PASS       cancel-report (abandoned)
PASS       decline-give-brief (abandoned)
PASS       framing-never-formed (checkFailed)
PASS       invalid-answers (approved)
PASS       notes-kept (approved)
PASS       outline-never-formed (checkFailed)
PASS       same-outline-comment (approved)
PASS       same-section-change (approved)
PASS       sendback-assemble-report (approved)
PASS       sendback-propose-outline (approved)
PASS       writer-fails (childFailed)
```

## Paths

| path | end |
| --- | --- |
| `paths/approved.json` | `approved` |
| `paths/bound-propose-outline.json` | `checkFailed` |
| `paths/cancel-outline.json` | `abandoned` |
| `paths/cancel-report.json` | `abandoned` |
| `paths/decline-give-brief.json` | `abandoned` |
| `paths/framing-never-formed.json` | `checkFailed` |
| `paths/invalid-answers.json` | `approved` |
| `paths/notes-kept.json` | `approved` |
| `paths/outline-never-formed.json` | `checkFailed` |
| `paths/same-outline-comment.json` | `approved` |
| `paths/same-section-change.json` | `approved` |
| `paths/sendback-assemble-report.json` | `approved` |
| `paths/sendback-propose-outline.json` | `approved` |
| `paths/writer-fails.json` | `childFailed` |

`paths/real-approved.json` and `paths/real-changes.json` are for runs with the real agent. They are not in the check's summary and have not been run.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `data:change-comments` | When the requester asks for changes, do they only name the sections, or also say what to change in each? | Name the sections and give a comment for each, which its writer and reviewer receive. The text says the requester "asks for changes to named sections"; that the request says what to change is practice, not text: without it the writer cannot know what to revise. | fact | expert |
| `states:bound:ProposeOutline` | How many times may the assistant write the outline when it does not have this form, before the work ends as failed? | 3. This is practice, not text: a few attempts are enough to correct the form of an outline, and more rarely help. The limit covers only badly formed outlines; the requester's own rounds of comments are not limited, since "the assistant revises it until it is approved". | fact | expert |
| `states:bound:AssembleReport` | How many times may the assistant assemble the report when a part is missing or out of order, before the work ends as failed? | 3. This is practice, not text: joining accepted sections in outline order is simple, so repeated failure means something is wrong that more attempts will not fix. The limit applies to each assembly, and starts afresh when the report is assembled again after requested changes. | fact | expert |
| `states:condition:GiveBrief` | May the requester give a brief with no question, which leaves the outline without any section? | No, at least one question. The text gives only the upper limit ("up to eight questions the report must answer"); the minimum of one is practice, because with "one section per question" a brief without questions would give a report without sections. | fact | expert |
| `states:condition:ReviewSection` | When a section is written again because the requester asked for changes, what does the reviewer check it against? | Its bullet points, the audience and the changes the requester asked for. The text names only "its bullet points and the audience" for the check; adding the requested changes is practice, because the section is being rewritten to make them and the reviewer should confirm that they were made. | fact | expert |

No question is left open.

## Assumptions

No answer is recorded as `assume`. All five are recorded as `fact`, but each rests partly or wholly on practice rather than the source's text, as the answer says. Please confirm them.

These modelling choices also go beyond the source:

- Declining the brief ends the run `abandoned`. The source names cancelling only at the outline and at the final approval.
- A badly formed section or verdict ends `checkFailed` on the third failed check, as for the outline and the framing text. No question covers the bound for sections.
- Agent work has a time limit (`timedOut`; 20 minutes recorded for the outline). The source gives none.

## Outside resources

The process uses no outside system, so there is none to fake. The agents (assistant, writer, reviewer) are replaced by stand-ins in `processes/TechnicalReport/scripted/standins.json` and `processes/SectionWriting/scripted/standins.json`.

## Ambiguities and decisions

No conflict was found in the source. These points were open to reading:

- "After two rounds of fixes the section is accepted as it is": a section gets at most two fix rounds. If the review after the second still lists fixes, it is accepted and the notes are kept beside it.
- "only those sections go through step 3 again": only the named sections get new child runs, each with a fresh count of fix rounds, the previous text and the requester's comment. The others keep their accepted text.
- "the assistant revises it until it is approved": there is no limit on the requester's rounds. The limit of three covers only badly formed outlines. Rounds of changes to the report are not limited either.
- "the sections are joined ... with an introduction and a conclusion written by the assistant": code joins the sections, and the assistant writes only the introduction and conclusion.
- Cancelling: at the outline it is the `cancel` choice or declining the form. At the final approval it is declining the form.
- A section whose child run fails ends the whole report `childFailed`.

## Coverage

`logs/coverage.json` lists no pair as `untaken`, and no untraced path.

Comparing its per-path lists with the events in the model shows that no path takes the pairs below. They are untested:

- `SectionWriting/DraftSection`: `revise`, `checkFailed`, `timedOut`
- `SectionWriting/ReviewSection`: `revise`, `checkFailed`, `failed`, `timedOut`
- `TechnicalReport/ProposeOutline`: `failed`, `timedOut`
- `TechnicalReport/AssembleReport`: `failed`, `timedOut`

`revise` and `checkFailed` for sections are gaps that scripted paths could fill. `failed` and `timedOut` depend on the agent or the runtime failing; only `DraftSection` `failed` is covered, by `writer-fails`. No run used a real agent, so the quality of the prompts and of real agent output is untested.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort | code lines (triggers, handlers, coded stand-ins) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 7 | 13 | 6 | 1 | 1 | normal: 2 | medium: 2 | 0, 0, 0 |
| `SectionWriting` | 3 | 4 | 0 | 0 | 2 | normal: 2 | medium: 2 | 0, 0, 0 |

Total lines of code left: 0. No residue is listed.

## Next step

Run a path with the real agent: `check.sh /tmp/claude-0/s/095379950585/scratchpad/fzi/fz8d/s5-report-generation/out claude real-approved`. `real-changes` is the other real-agent path.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/approved.trace.json`
- `logs/check/bound-propose-outline.trace.json`
- `logs/check/cancel-outline.trace.json`
- `logs/check/cancel-report.trace.json`
- `logs/check/decline-give-brief.trace.json`
- `logs/check/exit.txt`
- `logs/check/framing-never-formed.trace.json`
- `logs/check/invalid-answers.trace.json`
- `logs/check/notes-kept.trace.json`
- `logs/check/outline-never-formed.trace.json`
- `logs/check/same-outline-comment.trace.json`
- `logs/check/same-section-change.trace.json`
- `logs/check/sendback-assemble-report.trace.json`
- `logs/check/sendback-propose-outline.trace.json`
- `logs/check/summary.txt`
- `logs/check/writer-fails.trace.json`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/validate.txt`
- `paths/approved.json`
- `paths/bound-propose-outline.json`
- `paths/cancel-outline.json`
- `paths/cancel-report.json`
- `paths/decline-give-brief.json`
- `paths/framing-never-formed.json`
- `paths/invalid-answers.json`
- `paths/notes-kept.json`
- `paths/outline-never-formed.json`
- `paths/real-approved.json`
- `paths/real-changes.json`
- `paths/same-outline-comment.json`
- `paths/same-section-change.json`
- `paths/sendback-assemble-report.json`
- `paths/sendback-propose-outline.json`
- `paths/writer-fails.json`
- `processes/SectionWriting/lib/standins.ts`
- `processes/SectionWriting/process.fsm.json`
- `processes/SectionWriting/process.json`
- `processes/SectionWriting/prompts/DraftSection.md`
- `processes/SectionWriting/prompts/ReviewSection.md`
- `processes/SectionWriting/scripted/index.ts`
- `processes/SectionWriting/scripted/standins.json`
- `processes/TechnicalReport/lib/standins.ts`
- `processes/TechnicalReport/process.fsm.json`
- `processes/TechnicalReport/process.json`
- `processes/TechnicalReport/prompts/AssembleReport.md`
- `processes/TechnicalReport/prompts/ProposeOutline.md`
- `processes/TechnicalReport/scripted/index.ts`
- `processes/TechnicalReport/scripted/standins.json`
