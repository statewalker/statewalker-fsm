# Result: Writing a technical report

## Summary

The library takes a requester's brief, agrees an outline with them, writes one section per question in parallel, assembles the report and asks for final approval. It has two processes:

- `TechnicalReport` (root): `Brief`, `Propose`, `Review`, then the composite `ProduceReport` (`Sections`, `Gather`, `Frame`, `Assemble`, `Approve`).
- `ReportSection` (child, one per section): `Draft`, `Review`, `Revise`, `Publish`.

The root ends on `approved`, `abandoned`, `checkFailed` or `failed`. See `MAPPING.md` for the mapping from the source.

## Verification

From `out/logs/check/summary.txt`, verbatim:

```
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 6 ends witnessed; 12 table leaves, 1719 cases (+2 events produced only with route data); 24 reads checked)
paths: 10 generated for TechnicalReport (10 pass, 0 fail), 2 not generated; ends 2/2, decision branches 10/11; rows written to 2 stand-in file(s)
```

The summary has no `ERROR` line and no `warn` line. The only match for "warn" is the count `0 warning(s)` in the `static:` line.

The mapping check, run after `MAPPING.md` was written (`out/logs/mapping.txt`), prints `MAPPING.md: ok`. The "default check" section of the summary was recorded before `MAPPING.md` existed, so its "missing or empty", "lacks" and "Goals" lines are out of date.

What the checks leave open:

- **Change requests at final approval are not exercised.** The generator reports:

```
not generated loop Approve:changesAsked Sections:written Gather:gathered Frame:framed Assemble:assembled (TechnicalReport/Approve: no answer its form schema allows takes changesAsked)
not generated branch Approve:changesAsked (TechnicalReport/Approve: no answer its form schema allows takes changesAsked)
```

  From reading the chart, the `Approve` form has `decision`, `sections` and `comment` fields, so an answer such as `changes`, `s1` and a comment looks like it should take `changesAsked`. I did not run it. Treat the rewrite loop (step 5 of the source) as untested by any path.
- The default check's `paths-needed` layer lists 10 of 13 state-boundary crossings (variables, files, one spawn parameter) as `NEEDED`: no path checks them where they are used.
- No path's trace takes 7 of 12 `ReportSection` pairs or 7 of 22 `TechnicalReport` pairs. These include `acceptedAsIs` and the fix and revise rounds in `ReportSection`, so the two-round limit has not been run by a path.
- The default check ran the 10 generated paths with scripted stand-ins, all `PASS`. The logs I read show no run with a real agent.

## Hierarchy

`out/logs/f1.json` records 2 rounds, no unrefined or missing parts and 0 verify rounds.

| part | depth | sub-parts | in the merged library |
| --- | --- | --- | --- |
| `AgreeOutline` | 1 | none | flattened: `Brief`, `Propose` and `Review` sit directly in `TechnicalReport` |
| `ProduceReport` | 1 | none | composite with `Sections`, `Gather`, `Frame`, `Assemble`, `Approve`; spawns `ReportSection` |

Depth reached: 1. Flattened because it hid no data (`out/logs/merge.json`): `AgreeOutline`. `ReportSection` is a child process belonging to `ProduceReport`, not a further level of parts.

## Restarts

- Level 0, round 1, asked by `AgreeOutline` (owner: root). Change: add an exit `briefDeclined`. Why: the requester can decline the brief form before any outline exists, and `abandoned` means cancelling at the outline. Outcome: sent to Revise.
- Level 0, round 2, asked by the root's revision (owner: root). Change: none to the contracts; `AgreeOutline` was refined again. Why: the proposal was rejected, because the source names only two places to cancel (at the outline and at the final approval). Outcome: a declined brief form is asked again.

## Ambiguities

`questions.json` holds no questions, so no answer was used. `out/logs/residue.json` records no state.

Decisions and assumptions:

- **Declining the brief** (recorded in the restarts): the source names no outcome for it. The form is asked again, and the run cannot be cancelled until an outline has been proposed. This is a gap in the source for its author to settle.

The following come from my reading of the charts and prompts, not from a part's notes:

- The brief's questions are entered one per line; blank lines are dropped, and one to eight must remain.
- A declined outline form or final approval form counts as cancelling.
- The final approval form defaults to `approve`, so submitting it without changing the decision approves the report.
- The final approval form names no addressee, unlike the brief and outline forms, which name the requester. The state lists `requester` as its role. Check this before relying on who receives it.
- "Two rounds of fixes" means the reviewer may ask twice; if the third review still lists fixes, the section is accepted and those notes go to the appendix.
- When nothing remains, the appendix reads "None."
- The writer is told to state as an assumption anything it cannot know from its inputs.
- A requested change rewrites only the named sections, starting from their accepted text. The introduction and conclusion are written again from the new sections.

## Departures

None recorded: `out/logs/residue.json` is empty.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor role_requester as requester
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>role_requester: Brief: asks brief
  role_requester-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: Propose (brief, comment, outline)
  TechnicalReport_agent-->>TechnicalReport: Propose_rounds, outline
  TechnicalReport->>role_requester: Review: asks review
  role_requester-->>TechnicalReport: answers review
  Note over TechnicalReport: ProduceReport
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (id, title, subject, audience, question, heading, points, previous, comment)
      ReportSection->>ReportSection_agent: Draft (section.md, audience, comment, heading, points, previous, question, subject, title)
      ReportSection_agent-->>ReportSection: section.md, Draft_rounds, fixes
      ReportSection->>ReportSection_agent: Review (section.md, audience, comment, fixes, heading, points)
      ReportSection_agent-->>ReportSection: Review_rounds, fixes, notes, remaining, verdict
      ReportSection->>Shared: Publish writes notes/*.md
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>ReportSection_agent: Revise (section.md, audience, comment, heading, notes, points)
      ReportSection_agent-->>ReportSection: section.md, Revise_rounds
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Revise —revised→ Review
    ReportSection-->>-TechnicalReport: checkFailed | published (Sections joins)
  end
  Shared-->>TechnicalReport: Gather reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (sections.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: Frame_rounds, conclusion, introduction
  Shared-->>TechnicalReport: Assemble reads notes/*.md
  TechnicalReport->>role_requester: Approve: asks review
  role_requester-->>TechnicalReport: answers review
  Note over TechnicalReport: again: Approve —changesAsked→ Sections
  Note over TechnicalReport: again: Review —sentBack→ Propose
```
