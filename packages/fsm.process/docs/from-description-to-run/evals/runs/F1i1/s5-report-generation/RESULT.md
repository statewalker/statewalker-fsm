# Result

## Summary

The library takes a requester's brief, agrees an outline with them, writes and reviews every section in parallel, assembles the report with an introduction, a conclusion and an appendix of remaining reviewer notes, and obtains final approval, rewriting only the sections the requester names.

Processes:
- `TechnicalReport` (root): brief, outline, sections, assembly, approval.
- `ReportSection`: drafts, reviews and publishes one section.

## Verification

Final check, from `out/logs/check/summary.txt`:

```
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 7 ends witnessed; 11 table leaves, 2398 cases (+1 events produced only with route data); 26 reads checked)
paths: 8 generated for TechnicalReport (8 pass, 0 fail), 1 not generated; ends 2/2, decision branches 8/9; rows merged into 1 standins.json
```

`ERROR` and `warn` lines in that summary: none.

The `paths:` line reports one branch with no generated path: `not generated branch AskBrief:abandoned (TechnicalReport/AskBrief: no answer its form schema allows takes abandoned)`. That branch is taken only when the requester declines or the request expires, so no path exercised it.

The generated paths use scripted stand-in answers. They check routing, not the quality of what the agents write. The stand-ins always accept at `Review`, and no path loop listed in the summary goes through `fixRequested` or `capped`.

### Earlier advisories

These `warn` lines were passed to this report step as advisories from earlier in the run. They are not in the final summary.

- `warn  RULE  AGENT EVENT   TechnicalReport/PlanReport/DraftOutline: its `event` enum lists "outlineDrafted", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: drafted)`
  The check saw a mismatch between the event the agent may return and the claim the rule accepts. The final chart's rule tests `outputs.event == "outlineDrafted"`.
- `warn  RULE  AGENT EVENT   TechnicalReport/PlanReport/DraftOutline: the chart's own `event` enum (drafted) is replaced by the table's events (outlineDrafted)`
  The event name `drafted` was replaced by `outlineDrafted`; the final chart and its prompt use `outlineDrafted`.
- `warn  REACH UNREACHABLE   TechnicalReport/PlanReport/ApproveOutline: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.
- `warn  REACH UNREACHABLE   TechnicalReport/WriteReport: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.
- `warn  REACH UNREACHABLE   TechnicalReport/WriteReport/Sections: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.
- `warn  REACH UNREACHABLE   TechnicalReport/WriteReport/Collect: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.
- `warn  REACH UNREACHABLE   TechnicalReport/WriteReport/Frame: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.
- `warn  REACH UNREACHABLE   TechnicalReport/WriteReport/Assemble: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.
- `warn  REACH UNREACHABLE   TechnicalReport/WriteReport/Approve: reached only through an event no input produces (DraftOutline:outlineDrafted)`
  The check at that time could not produce `outlineDrafted`, so this state looked unreachable; the final check reaches 15/15 states.

The advisories also carried these `paths:` notes. The final check agrees on 8 paths and 1 branch not generated.

```
paths: 8 generated for TechnicalReport (8 pass, 0 fail), 1 not generated; ends 2/2, decision branches 8/9; rows merged into 2 standins.json
not generated branch AskBrief:abandoned (TechnicalReport/AskBrief: no answer its form schema allows takes abandoned)
paths: 8 generated for TechnicalReport (8 pass, 0 fail), 1 not generated; ends 2/2, decision branches 8/9; rows merged into 1 standins.json
```

Residual errors passed to this step: none.

## Hierarchy

Depth reached: 1 (`f1.json` levels); 2 refinement rounds, 1 verify round.

| Part | Depth | Sub-parts (`f1.json`) | States in the merged library |
|---|---|---|---|
| `PlanReport` | 1 | none | `AskBrief`, `DraftOutline`, `ApproveOutline` |
| `WriteReport` | 1 | none | `Sections`, `Collect`, `Frame`, `Assemble`, `Approve`; child process `ReportSection` (`Draft`, `Review`, `Publish`) |

Composites flattened because they hid no data (`merge.json`): none. Unrefined parts: none. Missing parts: none. Seams: none.

## Restarts

none

## Ambiguities

Questions (`questions.json`): none were asked, and no answers were supplied.

Assumptions recorded by parts: `residue.json` lists no states, and `proposals.json` has no proposals. `merge.json` records one declared cell, `TechnicalReport/PlanReport: comments`.

Choices visible in the charts that the source does not state (identified while writing this report):
- A declined or expired request at any of the three person steps ends `abandoned`, including the brief, where the source names no cancellation.
- "Two rounds of fixes" is counted afresh each time a section is sent back by the requester.
- Outline comments cannot change the number of sections: there is always one per question.
- A brief may not repeat a question or exceed `maxQuestions`; it is asked again.
- A change request must name known section ids and say what to change; otherwise it is asked again.
- After a change, the introduction and conclusion are rewritten along with the reassembly.
- Each agent stage with rounds is limited to 3, then ends `checkFailed`.

## Departures

None recorded in the residue. The additions beyond the source (ends `checkFailed` and `failed`, and `abandoned` at the brief) are listed above and in `MAPPING.md`.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  actor role_requester as requester
  Note over TechnicalReport: PlanReport
  TechnicalReport->>Person: AskBrief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: DraftOutline (brief, comments, outline)
  TechnicalReport_agent-->>TechnicalReport: DraftOutline_rounds, outline
  TechnicalReport->>Person: ApproveOutline: asks review
  Person-->>TechnicalReport: answers review
  Note over TechnicalReport: again: ApproveOutline —sentBack→ DraftOutline
  Note over TechnicalReport: WriteReport
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (id, question, heading, bullets, subject, audience, maxFixRounds, changes, previous)
      ReportSection->>ReportSection_agent: Draft (section.md, audience, bullets, changes, fixRounds, fixes, heading, previous, question, subject)
      ReportSection_agent-->>ReportSection: section.md, Draft_rounds, fixRounds
      ReportSection->>ReportSection_agent: Review (section.md, audience, bullets, changes, fixRounds, heading)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, fixes, notes, verdict
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Review —fixRequested→ Draft
      Note over ReportSection: again: Review —capped→ Publish
    ReportSection-->>-TechnicalReport: checkFailed | failed | published (Sections joins)
  end
  Shared-->>TechnicalReport: Collect reads notes/*.md
  Shared-->>TechnicalReport: Collect reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  TechnicalReport->>role_requester: Approve: asks approval
  role_requester-->>TechnicalReport: answers approval
  Note over TechnicalReport: again: Approve —changesRequested→ Sections
```
