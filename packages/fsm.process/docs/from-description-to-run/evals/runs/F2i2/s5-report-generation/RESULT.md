# Result: writing a technical report

Two processes, tables only (no trigger or handler code): `TechnicalReport` (brief, outline, sections, assembly, final approval) and `ReportSection` (one child per section: draft, review, two rounds of fixes at most, publish).

## Checks

- `check.sh --static --paths` (`logs/17-static-paths.txt`): `static: ok`, 0 warnings, 17 of 17 states reached, 8 ends witnessed. 9 paths generated, 9 pass, no `not generated` line.
- `check.sh` (`logs/18-check.txt`): 16 of 16 paths `PASS`.
- `check.sh --mapping`: `MAPPING.md: ok`. `$K diff`: `STUBS none`, `contracts: unchanged`.

| root end | generated paths | hand paths |
| --- | --- | --- |
| `approved` | `gen-approved-1` to `gen-approved-6` | `changes-named-section`, `notes-in-appendix` |
| `abandoned` | `gen-abandoned-1` to `gen-abandoned-3` | `reasks-then-cancel` |
| `checkFailed` | – (the generator leaves engine ends out) | `outline-unusable`, `section-unusable` |
| `failed` | – | `outline-fails` |
| `childFailed` | – | `section-fails` |

- `AMBIGUOUS` (advisory, not fixed): `gen-abandoned-1`, `gen-approved-1`, `gen-approved-2`, `gen-approved-3`. Their checks also pass on hand paths and other generated ones.
- `NEEDED` (advisory): `ReportSection`'s `notes`, `outlineComment`, and `ReportSection`'s `heading`. The tool sees no check of them where they are used. The hand paths do check their effects: the revised texts in `shared/sections/`, the second outline form, the headings in `report.md`.
- Not taken by any path, proved by the static check only: `Review` and `Introduce` sent back by their check (`revise`), reaching its bound (`checkFailed`), and failing (`failed`).

Counts: 12 static checks (10 mine, 2 by the sub-agent), 2 full `check.sh`, 1 dry run and 1 run of the real path; no `cli validate` on its own (every check runs it).

## The fractal loop

- Levels reached: 2 in each process.
- Restarts: 0. No refinement needed a contract change; the change log is empty. Two contracts were corrected while still in step 2, before any refinement: `missing` added to `Sections`, the parameters declared on `ReportSection/Write`.
- The loop converged in one pass.

## Real agent

`real-report` (`logs/check/summary-claude-real-report.txt`): `PASS`, ended `approved` as expected, 12 agent calls, no send-back by a check. The dry run passed first.

- **Outline:** sent back once with "Add a point about storm surges to the section on errors"; the second outline has it.
- **Section 1, first writing:** the reviewer asked for one fix, a drafting note left in the text ("this caution is general background and an assumption here") that would confuse the readers. The writer replaced it and the second review accepted.
- **Section 2:** accepted at the first review.
- **Changes asked on section 1:** only that section was written again (3 children in all). Its text now holds the worked example the requester asked for, and the report was assembled again with a new introduction and conclusion.
- **The report:** title, introduction, two sections in outline order, conclusion; no appendix, since no notes remained.
- **Against the stand-ins:** the same end and route; the stand-ins accept both sections at once on this path. The real agent never reached the accept-as-is bound; only the scripted `notes-in-appendix` shows the appendix.
- `Draft`'s prompt asks the writer to mark what it assumes, which is what led to the note the reviewer objected to. The loop dealt with it; the prompt was not changed.

## Outside resources

None.

## Readings and decisions

- **Two rounds of fixes** (confirmed by the owner): draft, review, fixes, review, fixes, a third review. If it still lists something, the section is accepted as it is and those notes go to the appendix.
- **Cancelling at the brief** ends `abandoned`. The source names only the outline and the final approval; the owner called this harmless.
- **Changes to named sections** (confirmed by the owner): the writer starts from the existing text, with a fresh allowance of two rounds; the new notes replace the old ones. The sections are named by id (`s1`, `s2`), shown in the form with their headings. One comment serves all the sections named at once.
- **A section that cannot be written** stops the report before assembly. A blank draft is retried twice, then the run ends `checkFailed` with `missing` naming the section.
- An outline sent back without a comment, or changes without a known section and a text, is asked again.
- Cancelling is declining the form; every decline has the one cause (the requester), so there is no `status` variable.

## Known limits

- **A crashed writer is not retried, and the result does not name its section.** The owner suggested both, as practice and not text. When an agent call fails, the engine ends `Sections` on `childFailed` before its table is read, so `missing` stays unset (seen on `section-fails`); the failed child's instance in the run shows which one it was. The `childFailed` rule in `Sections` is there for the static check. The sections already finished stay in the shared data.
- A revision identical to the draft is not caught by a check; the reviewer reads it again, and it uses up a round.
- Whether a section really covers its points and suits its audience is the reviewer agent's judgement; no rule can check it.

## Sequence

```mermaid
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor role_requester as requester
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>role_requester: Brief: asks brief
  role_requester-->>TechnicalReport: answers brief
  Note over TechnicalReport: Outline
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (brief, outline, outlineComment)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline, proposal
  TechnicalReport->>role_requester: ApproveOutline: asks outline
  role_requester-->>TechnicalReport: answers outline
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (id, heading, points, audience, changes, previous)
      Note over ReportSection: Write
      ReportSection->>ReportSection_agent: Draft (section.md, audience, changes, heading, notes, points, previous)
      ReportSection_agent-->>ReportSection: section.md, Draft_rounds
      ReportSection->>ReportSection_agent: Review (section.md, audience, changes, heading, points)
      ReportSection_agent-->>ReportSection: Review_rounds, notes, remaining
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Rounds —again→ Draft
      Note over ReportSection: again: Rounds —acceptedAsIs→ Publish
    ReportSection-->>-TechnicalReport: written | checkFailed | failed (Sections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Introduce (body.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: Introduce_rounds, conclusion, introduction
  Shared-->>TechnicalReport: Compose reads notes/*.md
  TechnicalReport->>role_requester: FinalApproval: asks report
  role_requester-->>TechnicalReport: answers report
  Note over TechnicalReport: again: FinalApproval —changesAsked→ Sections
```
