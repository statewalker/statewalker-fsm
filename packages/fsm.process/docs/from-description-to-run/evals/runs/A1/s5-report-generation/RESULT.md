# RESULT: Writing a technical report

Two processes: `TechnicalReport` (root) and `ReportSection` (one child per section). `validate --strict` is clean, every end is proved, the smoke run and the last real run ended `approved`. Three advisory findings are contested below. One of the three real runs was stopped by the harness, not by the process.

Runs of `validate`: 4. Runs of `check.sh`: 11 (2 `--mapping`, 2 `--static`, 2 full, 2 scripted dry runs, 3 with the real agent).

## Checks (`logs/check/summary.txt`, last full run)

```
routes: ok (ReportSection 11 pairs, 6 covering routes; TechnicalReport 24 pairs, 11 covering routes)
RULE  SET FAILS   ReportSection/Review: fixesAsked … fixRounds=absent …
RULE  GAP         TechnicalReport/Sections: 240 of 587 cases … sections=["x"]; children done:checkFailed
RULE  SET FAILS   TechnicalReport/Sections: incomplete … sections=["x"] … No such key: id
cases: 3 finding(s) (11 table leaves, 3396 cases, 8 from cases.json)
dataflow: ok (every required read written on every route into its reader)
proof: ReportSection 3/3 ends; TechnicalReport 6/6 ends reached by events the rules send
smoke: paths/smoke.json generated: TechnicalReport to `approved` through 8 steps, 3 answers
PASS       smoke (approved)
```

## Proof per end (`logs/check/proof.md`)

`ReportSection`
- `failed`: Write:failed engine
- `published`: Write:drafted ✓ → Review:accepted ✓ → Publish:published ✓
- `checkFailed`: Write:revise engine → Write:revise engine → Write:checkFailed engine

`TechnicalReport`
- `failed`: Brief:briefed ✓ → Outline:failed engine
- `abandoned`: Brief:abandoned ✓
- `incomplete`: Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:incomplete ✓
- `checkFailed`: Brief:briefed ✓ → Outline:revise engine → Outline:revise engine → Outline:checkFailed engine
- `childFailed`: Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:childFailed engine
- `approved`: Brief:briefed ✓ → Outline:outlined ✓ → ApproveOutline:outlineApproved ✓ → Sections:sectionsAccepted ✓ → Join:joined ✓ → Frame:framed ✓ → Compose:composed ✓ → ApproveReport:approved ✓

## Sequence (`logs/check/sequence.md`)

```mermaid
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: Outline (audience, outlineComments, questions, sections, subject, title)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (subject, audience, id, question, heading, points, request, previous, maxFixRounds)
      ReportSection->>ReportSection_agent: Write (section.md, fixRounds, notes)
      ReportSection_agent-->>ReportSection: section.md, Write_rounds, fixRounds, verdict
      ReportSection->>ReportSection_agent: Review (section.md, fixRounds)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, notes, verdict
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Review —fixesAsked→ Write
    ReportSection-->>-TechnicalReport: checkFailed | failed | published (Sections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: Join reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md, audience, subject, title)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  Shared-->>TechnicalReport: Compose reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —sentBack→ Outline
  Note over TechnicalReport: again: ApproveReport —changesAsked→ Sections
```

## Real agent (step 5b): `paths/real-changes.json`

Two questions; the outline sent back once with comments; one section (`s1`) changed at the final approval. The scripted dry run passes; it also shows what the real run did not: a section accepted as it is after two rounds of fixes (three drafts), and the appendix.

| run | result | what it showed |
| --- | --- | --- |
| 1 | `PASS` (`approved`) | Every check held, but reading the files found a **process defect**: the requester's comment "at most 150 words" reached only `Outline`, and the sections came out at 515 and 399 words. Fixed: `outlineComments` is now an input of `Sections`, shown to writers and reviewers, and both prompts name it. |
| 2 | `NOT ENDED` ("waits on nothing") | The harness stopped the run while the reviewer of the reworked `s1` was working (see "Harness fault"). The sections were 152 and 141 words. |
| 3 | `PASS` (`approved`) | `logs/check/summary-claude-real-changes.txt`: `PASS real-changes (approved)`, all 14 agent calls by `claude`. |

Run 3 against the outcomes:
- `report.md`: title, introduction, the two sections in outline order, conclusion; no appendix, since no notes remained. The title names the platform team, as the comment asked.
- Loops: the first `s2` was sent back ("about 156 words, over the requester's limit of 150"), and so was the reworked `s1` ("about 160 words including the table"); each accepted on its second draft, both at 146 words.
- The change asked at the final approval: only `s1` had a new child, and its text now has the sentence on lock files.
- Differences from the stand-in: the stand-in's fixes concern a missing bullet point and an estimate, the agent's concern length. No real run reached `acceptedAsIs`, `Frame:revise`, `incomplete` or `abandoned`; those rest on the static proof (and `acceptedAsIs` also on the dry run).

### Harness fault

`waits` in the skill's `scripts/trace.mjs` counts an agent job as live only when its status is `pending`, `blocked` or `running`; the engine writes `started` for a call in progress. So a real call that logs nothing for 6 seconds is reported as "waits on nothing" and the run is killed. Evidence: `agent.Review.2.json` of run 2 had `"status": "started"`, written 1.3 s before the run's last event. Run 3 used the same process and path. A real run can fail this way again until the script is fixed.

## Contested findings

- `SET FAILS ReportSection/Review: fixesAsked` (`fixRounds` absent): cannot happen. `Write`'s only success rule sets `fixRounds`, and `Review` is entered only from it (or from itself). The generated case leaves it out. Hand cases with 1 and 2 pass.
- `SET FAILS` and `GAP TechnicalReport/Sections: incomplete` (`sections=["x"]`): cannot happen. `sections` is a list of objects, checked by `Outline`'s rule; the generated case puts a string in it. The `GAP` is the same failure seen again. The hand case "a section without its text" passes with real-shaped sections.

## Outside resources and fakes

None. No `fixtures/`.

## Owner answers

None asked: no open point led to different routes without a hint in the source.

## Departures

None.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| nothing of a requester who declines the brief | `abandoned`, `status` "cancelled at the brief" | its only non-success end |
| "up to eight questions" | at least one; the bound is `maxQuestions`, default 8 | a report needs one section |
| "After two rounds of fixes the section is accepted as it is" | two revisions, so three drafts and three reviews; a third list of fixes becomes the remaining notes. `maxFixRounds`, default 2 | "remaining notes" implies a review after the second fix. This sentence wins over "lists what to fix, and the writer revises", being more specific |
| "sends it back with comments" | a send-back without comments is asked again | the assistant needs them to revise |
| "asks for changes to named sections" | sections named by id (`s1`), with one text of changes for all of them; the form asks again when a name is unknown or the text is empty | the ids are listed in the form |
| comments on the outline | also shown to the writers and reviewers | they may concern the sections' text (real run 1) |
| a section redone after the final approval | its writer starts from the earlier text; its fix rounds count afresh | "go through step 3 again" |
| "assembled again" | the introduction and conclusion are revised too | step 4 includes them |
| "Remaining reviewer notes are listed in an appendix" | no appendix when no notes remain | nothing to list |
| nothing of an agent that fails or never gives usable output | engine ends `failed`, `childFailed`, `checkFailed`, and `incomplete` with `missing` naming the sections | `abandoned` is the requester's cancel, so it does not fit |
| "cancels" | declining the form | the engine's own way to refuse a form |

Every agent's own check sends it back (three calls at most), since a person or a later step reads each output. Roles are all the source's (requester, assistant, writer, reviewer).
