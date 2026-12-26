# RESULT

**Verified: all 8 scripted paths passed** (`verified` true). The agents were stand-ins: no run with a real agent was made. Three routes are taken by no path, including cancelling at the outline and at the final approval (see Coverage).

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
routes: ok (TechnicalReport 25 pairs, 11 covering routes; WriteSection 13 pairs, 6 covering routes; 6 ms)
cases: ok (11 table leaves, 3801 cases, 11 from cases.json; 214 ms)
  paths-needed: 16 crossings, 15 covered, 1 no path checks; keep 5 of 10 paths: accepted-as-is, outline-repeat, real-changes, real-happy, report-repeat
  NEEDED      TechnicalReport: parameter maxFixRounds of WriteSection (WriteSections → WriteSection/ReviewSection): no path checks it where it is used
PASS       accepted-as-is (approved)
PASS       assembly-never-right (checkFailed)
PASS       cancel-at-brief (abandoned)
PASS       happy (approved)
PASS       outline-never-right (checkFailed)
PASS       outline-repeat (approved)
PASS       report-repeat (approved)
PASS       review-fix (approved)
  unproved  TechnicalReport: 10 of 25 pair(s) no path's trace takes, each on a covering route: Brief:reask, Outlining/Outline:failed, Outlining/Outline:timedOut, Outlining/ApproveOutline:abandoned, Outlining/ApproveOutline:reask, WriteSections:childFailed, Assembly/Assemble:failed, Assembly/Assemble:timedOut, ApproveReport:abandoned, ApproveReport:reask
  unproved  WriteSection: 7 of 13 pair(s) no path's trace takes, each on a covering route: DraftSection:failed, DraftSection:timedOut, ReviewSection:revise, ReviewSection:failed, ReviewSection:timedOut, DraftSection:checkFailed, ReviewSection:checkFailed
```

## Paths

| path | end reached |
| --- | --- |
| `paths/accepted-as-is.json` | `approved` |
| `paths/assembly-never-right.json` | `checkFailed` |
| `paths/cancel-at-brief.json` | `abandoned` |
| `paths/happy.json` | `approved` |
| `paths/outline-never-right.json` | `checkFailed` |
| `paths/outline-repeat.json` | `approved` |
| `paths/report-repeat.json` | `approved` |
| `paths/review-fix.json` | `approved` |
| `paths/real-happy.json` | not run (for a real agent only) |
| `paths/real-changes.json` | not run (for a real agent only) |

No scripted path ends on `failed`, `timedOut` or `childFailed`.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `data:section-changes` | When the requester asks for changes, what reaches the writer and reviewer of each named section? | The requester's comment for each named section, with that section's current text to revise. This is practice, not text: the text only says the requester "asks for changes to named sections" and that "only those sections go through step 3 again". A change request is about the text the requester has just read, so the writer revises that text and the reviewer checks the result against the comment as well as the bullet points and the audience. | fact | expert |
| `states:condition:Brief` | May the requester give a brief with no question at all? The outline has one section per question, so such a report would have no section. | At least one question is needed. The text only sets the upper limit ("up to eight questions the report must answer"), but with "one section per question" a brief with no question would give a report with no sections, so any competent owner would require one; this is practice, not text. | fact | expert |
| `states:decline:Brief` | How does the work end when the requester gives up at the brief, before any outline exists? | It ends abandoned, as at the outline. The text names cancelling only "at the outline or at the final approval", so the brief is not covered; but it gives just two ends, "approved, or abandoned", and giving up at the brief is the same decision by the requester, so no separate end is needed. | assume | expert |
| `states:bound:Outline` | When the assistant's outline or assembled report lacks a part the description asks for, how many tries may the assistant have before the work ends as failed? | 3. The text sets no such limit; a missing part is a simple defect that a retry or two should repair, and more tries would only delay reporting the failure. This limit covers only the assistant's incomplete output, not the requester's revisions of the outline, which go on "until it is approved". | assume | expert |
| `states:bound:ReviewSection` | After the second round of fixes, does the reviewer check the section once more, so that the remaining notes are about its final text? | Yes: one last check, whose notes are kept beside the section. The text does not spell this check out, but it keeps "the reviewer's remaining notes" after "two rounds of fixes", and notes can only be known to remain if the reviewer has seen the final text. This check starts no third round of fixes: the section is accepted whatever it finds. | assume | expert |

No question was left open.

## Assumptions

- Giving up at the brief ends `abandoned` (`states:decline:Brief`): the source gives only two ends, and this is the same decision by the requester.
- The assistant has 3 tries at the outline and at the report's texts (`states:bound:Outline`): the source sets no limit, and more tries would only delay reporting a simple defect.
- After the second round of fixes the reviewer checks once more (`states:bound:ReviewSection`): remaining notes can only be known if the reviewer has seen the final text.
- Not asked of anyone, chosen by the model: the section writer and the reviewer also have 3 tries at a failed check, and each agent state times out after 20 minutes. The source states neither.

## Outside resources

None. No `fixtures/` folder is needed. In scripted runs the agents are replaced by the stand-ins in `processes/*/scripted/` and `processes/*/lib/standins.ts`.

## Ambiguities of the source and the decisions

| ambiguity | decision |
| --- | --- |
| cancelling is named only at the outline and the final approval | the brief can be declined too, ending `abandoned` |
| only an upper limit on the questions | at least one is required |
| what a change request passes on | the requester's comment per named section, with its current text; written as `<section id>: <what to change>` |
| "after two rounds of fixes" and the final notes | two revisions at most, then one last review whose notes are kept |
| no limit on defective agent output | 3 tries, then `checkFailed` |
| no limit on outline revisions or change requests | unbounded |

## Verification layers

`logs/layers.txt` is from an earlier run, before `processes/cases.json` and the paths existed. Its lines:

```
routes: ok (TechnicalReport 25 pairs, 11 covering routes; WriteSection 13 pairs, 6 covering routes; 6 ms)
cases: 5 finding(s) (11 table leaves, 1323 cases, 0 from cases.json; 104 ms)
  paths-needed: 16 crossings, 0 covered, 16 no path checks; keep 0 of 0 paths: 
```

That file also lists 5 `NO CASE` findings and 16 `NEEDED` crossings. They are superseded by the final check (`logs/check/summary.txt`), whose lines are current:

```
routes: ok (TechnicalReport 25 pairs, 11 covering routes; WriteSection 13 pairs, 6 covering routes; 6 ms)
cases: ok (11 table leaves, 3801 cases, 11 from cases.json; 214 ms)
  paths-needed: 16 crossings, 15 covered, 1 no path checks; keep 5 of 10 paths: accepted-as-is, outline-repeat, real-changes, real-happy, report-repeat
  NEEDED      TechnicalReport: parameter maxFixRounds of WriteSection (WriteSections → WriteSection/ReviewSection): no path checks it where it is used
```

- Routes: 25 pairs and 11 covering routes in `TechnicalReport`, 13 and 6 in `WriteSection`; no findings.
- Rules: 11 table leaves, 3801 cases, 11 from `cases.json`; no findings.
- Data-flow crossings: 15 of 16 checked by a path; the paths it keeps are 5 of 10 (`accepted-as-is`, `outline-repeat`, `real-changes`, `real-happy`, `report-repeat`). The count of 15 includes what the `real-*` paths, not run here, would check.
- Left `NEEDED`: the parameter `maxFixRounds` of `WriteSection` (`WriteSections` to `WriteSection/ReviewSection`).

Agents: measured only by `real-*` runs.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant WriteSection as WriteSection
  participant WriteSection_agent as WriteSection agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  Note over TechnicalReport: Outlining
  TechnicalReport->>TechnicalReport_agent: Outline (outline.json, brief, outlineComments)
  TechnicalReport_agent-->>TechnicalReport: outline.json, Outline_rounds, outline
  TechnicalReport->>Person: ApproveOutline: asks approveOutline
  Person-->>TechnicalReport: answers approveOutline
  Note over TechnicalReport: again: ApproveOutline —sendBack→ Outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+WriteSection: WriteSections spawns WriteSection (id, heading, question, bullets, subject, audience, comment, current, maxFixRounds)
      WriteSection->>WriteSection_agent: DraftSection (section.md, notes, reviewed)
      WriteSection_agent-->>WriteSection: section.md, DraftSection_rounds
      WriteSection->>WriteSection_agent: ReviewSection (section.md, fixRounds)
      WriteSection_agent-->>WriteSection: ReviewSection_rounds, fixRounds, fixes, notes, reviewed
      WriteSection->>Shared: PublishSection writes sections/*.md
      WriteSection->>Shared: PublishSection writes sections/*.notes.md
      Note over WriteSection: again: ReviewSection —acceptedAsIs→ PublishSection
      Note over WriteSection: again: ReviewSection —sendBack→ DraftSection
    WriteSection-->>-TechnicalReport: failed | checkFailed | timedOut | sectionAccepted (WriteSections joins)
  end
  Note over TechnicalReport: Assembly
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Assemble (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Assemble_rounds
  Shared-->>TechnicalReport: ComposeReport reads sections/*.notes.md
  TechnicalReport->>Person: ApproveReport: asks approveReport
  Person-->>TechnicalReport: answers approveReport
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Coverage

Pairs no path takes (`logs/coverage.json`, `untaken`):

| pair | why |
| --- | --- |
| `TechnicalReport/ApproveOutline:abandoned` | a gap to fill: a scripted path can cancel here |
| `TechnicalReport/ApproveReport:abandoned` | a gap to fill: a scripted path can cancel here |
| `TechnicalReport/WriteSections:childFailed` | a gap to fill: it needs a section child that fails, runs out of time or never passes its check |

The first two are ways the source itself says the report ends, so they are unproved. The replay's `unproved` lines in the summary above are a longer list: they also count re-asked forms, `failed`, `timedOut`, and failed checks in the section states.

## Library

Tables only: 11 table leaves, 19 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 8 | 14 | 5 | 1 | 2 | normal: 2 | medium: 2 |
| `WriteSection` | 3 | 5 | 0 | 0 | 2 | normal: 2 | medium: 2 |

## Departures

None: the tables express the whole source.

## Next step

Run with the real agent: `check.sh <work> claude real-happy`, then `check.sh <work> claude real-changes`.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/accepted-as-is.trace.json`
- `logs/check/accepted-as-is.txt`
- `logs/check/assembly-never-right.trace.json`
- `logs/check/assembly-never-right.txt`
- `logs/check/build.txt`
- `logs/check/cancel-at-brief.trace.json`
- `logs/check/cancel-at-brief.txt`
- `logs/check/exit.txt`
- `logs/check/happy.trace.json`
- `logs/check/happy.txt`
- `logs/check/outline-never-right.trace.json`
- `logs/check/outline-never-right.txt`
- `logs/check/outline-repeat.trace.json`
- `logs/check/outline-repeat.txt`
- `logs/check/paths-needed.json`
- `logs/check/report-repeat.trace.json`
- `logs/check/report-repeat.txt`
- `logs/check/review-fix.trace.json`
- `logs/check/review-fix.txt`
- `logs/check/routes.json`
- `logs/check/run.txt`
- `logs/check/summary.txt`
- `logs/check/validate.txt`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `paths/accepted-as-is.json`
- `paths/assembly-never-right.json`
- `paths/cancel-at-brief.json`
- `paths/happy.json`
- `paths/outline-never-right.json`
- `paths/outline-repeat.json`
- `paths/real-changes.json`
- `paths/real-happy.json`
- `paths/report-repeat.json`
- `paths/review-fix.json`
- `processes/TechnicalReport/lib/standins.ts`
- `processes/TechnicalReport/process.fsm.json`
- `processes/TechnicalReport/process.json`
- `processes/TechnicalReport/prompts/Assemble.md`
- `processes/TechnicalReport/prompts/Outline.md`
- `processes/TechnicalReport/scripted/index.ts`
- `processes/TechnicalReport/scripted/standins.json`
- `processes/WriteSection/lib/standins.ts`
- `processes/WriteSection/process.fsm.json`
- `processes/WriteSection/process.json`
- `processes/WriteSection/prompts/DraftSection.md`
- `processes/WriteSection/prompts/ReviewSection.md`
- `processes/WriteSection/scripted/index.ts`
- `processes/WriteSection/scripted/standins.json`
- `processes/cases.json`
