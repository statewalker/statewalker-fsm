# Result: writing a technical report

## Summary

The library turns "Writing a technical report" into two processes:

- `TechnicalReport`: takes the requester's brief, agrees an outline, has the sections written in parallel, joins and frames them, assembles `report.md` and asks for final approval.
- `ReportSection`: a child run per section. A writer drafts it, a reviewer checks it for at most two rounds of fixes, and it is published with any remaining notes.

The mapping from the source to the charts is in `MAPPING.md`; `bash check.sh --mapping out` prints `MAPPING.md: ok`.

## Verification

The static check passes and all 9 generated paths pass. They ran with scripted stand-ins, so this does not show how real agents behave. **The "ask for changes" loop at final approval was not run by any path.**

From `out/logs/check/summary.txt`:

```
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 8 ends witnessed; 11 table leaves, 5068 cases; 25 reads checked)
paths: 9 generated for TechnicalReport (9 pass, 0 fail), 2 not generated; ends 2/2, decision branches 9/10; rows merged into 1 standins.json
```

`summary.txt` has no `ERROR` or `warn` line.

The generator reports these as not generated (its report, not something I checked):

```
  not generated loop Approve:changesAsked Sections:written Join:joined Frame:framed Assemble:assembled (TechnicalReport/Approve: no answer its form schema allows takes changesAsked)
  not generated branch Approve:changesAsked (TechnicalReport/Approve: no answer its form schema allows takes changesAsked)
```

From reading the chart, a person could answer `change` with section ids such as `s1` and a comment, which would satisfy the rule for `changesAsked`. The generator probably cannot invent such strings. This is untested, so try that loop by hand before relying on it.

Coverage gaps from the default check section of the same file:

- `ReportSection`: 8 of 11 state/event pairs are on no path's trace, including `Review:fixesAsked` and `Review:capped`. The two-rounds-of-fixes cap has therefore not been run by these paths.
- `TechnicalReport`: 9 of 24 pairs are on no path's trace, including `Report/Approve:changesAsked`.
- 12 of 15 data crossings are marked `NEEDED`: no path checks the value where it is used. They include `fixes`, `notes`, `remaining`, `redo`, `comment`, the section files and `report.md`.
- Its "MAPPING.md: missing or empty" lines predate `MAPPING.md` and are now resolved.

Advisory `warn` lines handed to this report step (they are not in the final `summary.txt`):

| Line | Explanation |
|---|---|
| `warn  RULE  AGENT EVENT   ReportSection/Review: its `event` enum lists "accepted", "fixesAsked", "capped", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: fix, accept)` | The reviewer's allowed values are the chart's event names. The prompt tells it never to choose `capped`, and the rules decide between `fixesAsked` and `capped`. |
| `warn  RULE  AGENT EVENT   ReportSection/Review: the chart's own `event` enum (accept, fix) is replaced by the table's events (accepted, fixesAsked, capped)` | An earlier enum (`accept`, `fix`) was replaced by the event names. The final chart has the latter. |
| `warn  REACH UNREACHABLE   ReportSection/Publish: reached only through an event no input produces (Review:fixesAsked, Review:accepted, Review:capped)` | The analysis found no input producing the reviewer's events. The final static line reports 15/15 states reached. |
| `warn  DATA  READ BEFORE WRITE ReportSection/Write fixes: never written before this state on any route (the read is guarded) (route: (start))` | Expected: there is no fix count on the first draft, and the input is optional. |
| `warn  DATA  READ BEFORE WRITE ReportSection/Write notes: never written before this state on any route (the read is guarded) (route: (start))` | Expected: there are no reviewer notes on the first draft. |
| `warn  DATA  READ BEFORE WRITE ReportSection/Review fixes: never written before this state on any route (the read is guarded) (route: Write:written)` | Expected: the first review comes before any fixes. |

## Hierarchy

Depth reached: 1 (`f1.json`, 3 rounds, 1 verify round). Neither part was split into further parts.

| Part | Depth | Sub-parts | States it covers (`merge.json`) |
|---|---|---|---|
| `Outline` | 1 | none | `Outline`, `GiveBrief`, `ProposeOutline`, `ReviewOutline` |
| `Report` | 1 | none | `Report`, `Sections`, `Join`, `Frame`, `Assemble`, `Approve`, and `ReportSection` (`Write`, `Review`, `Publish`) |

Composites flattened because they hid no data: none. Unrefined or missing parts: none.

## Restarts

- Level 0, round 1, asked by `Outline`: add an exit `briefDeclined`, because declining the brief form had no exit. Outcome: sent to Revise.
- Level 0, round 2, root revision answering that request: rejected, no contract changed, `Outline` refined again. The source allows cancelling only at the outline or at the final approval, so the brief is asked again.

## Ambiguities

`questions.json` holds no questions, so no answers were used. No part recorded notes, and `residue.json` is empty.

The one recorded judgement is the rejected restart above: **a requester cannot cancel while being asked for the brief**. Declining just asks again, and they can cancel once the outline is proposed.

I also read these choices from the charts and prompts; no part recorded them as assumptions:

- Declining the outline review or the final approval counts as cancelling.
- The brief's questions are entered one per line.
- Outline comments cannot add or remove a section.
- A change at final approval names sections by id (`s1`, `s2`, …), and one comment applies to all of them. The introduction and conclusion are rewritten but cannot be named.
- Each agent state gets at most 3 rounds, then the run ends `checkFailed`.
- A section that ends without publishing fails the report run.

## Departures

None: the residue is empty.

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
  Note over TechnicalReport: Outline
  TechnicalReport->>Person: GiveBrief: asks giveBrief
  Person-->>TechnicalReport: answers giveBrief
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (brief, outline, outlineComments)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline
  TechnicalReport->>Person: ReviewOutline: asks reviewOutline
  Person-->>TechnicalReport: answers reviewOutline
  Note over TechnicalReport: again: ReviewOutline —outlineSentBack→ ProposeOutline
  Note over TechnicalReport: Report
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (subject, audience, id, question, heading, points, comment, previous)
      ReportSection->>ReportSection_agent: Write (section.md, fixes, notes)
      ReportSection_agent-->>ReportSection: section.md, Write_rounds
      ReportSection->>ReportSection_agent: Review (section.md, fixes)
      ReportSection_agent-->>ReportSection: Review_rounds, fixes, notes, remaining
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Review —fixesAsked→ Write
      Note over ReportSection: again: Review —capped→ Publish
    ReportSection-->>-TechnicalReport: failed | checkFailed | published (Sections joins)
  end
  Shared-->>TechnicalReport: Join reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  Shared-->>TechnicalReport: Assemble reads notes/*.md
  TechnicalReport->>role_requester: Approve: asks approve
  role_requester-->>TechnicalReport: answers approve
  Note over TechnicalReport: again: Approve —changesAsked→ Sections
```
