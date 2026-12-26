# RESULT

The static check found **no error** (`verified`: true), with 3 warnings. One route is not exercised by any generated path: the requester asking for changes to the report (`ApproveReport` `changesAsked`). See Contested checks and Verification.

Work folder: `MAPPING.md`, `RESULT.md`, `processes/` (the library: `TechnicalReport`, `WriteSection`), `paths/` (the generated paths), `logs/`.

## Check summary

`logs/check/summary.txt`:

```text
MAPPING.md: ok
static: ok, 3 warning(s) (2 processes, 15/15 states reached, 10 ends witnessed; 11 table leaves, 1388 cases (+2 events produced only with route data); 27 reads checked)
  time: validate 44 ms, reach 4 ms, triggers 218 ms, dataflow 8 ms, paths 39357 ms; total 39744 ms (engine load 114 ms)
  warnings: 2 RULE AGENT EVENT, 1 DATA READ BEFORE WRITE
warn  RULE  AGENT EVENT   WriteSection/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: accepted, fixAsked)
warn  RULE  AGENT EVENT   WriteSection/ReviewSection: the chart's own `event` enum (accepted, fixAsked) is replaced by the table's events (accepted, acceptedAsIs, fixAsked)
warn  DATA  READ BEFORE WRITE WriteSection/DraftSection fixRounds: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: (start))
paths: 10 generated for TechnicalReport (10 pass, 0 fail), 2 not generated; ends 2/2, decision branches 10/11
  PASS paths/gen-abandoned-1.json  end abandoned (abandoned, 8 steps, 3 answers)
  PASS paths/gen-approved-1.json  end approved (approved, 8 steps, 3 answers)
  PASS paths/gen-approved-2.json  loop ApproveOutline:sendBack Outline:outlined ComposeOutline:outlineWritten (approved, 11 steps, 4 answers)
  PASS paths/gen-approved-3.json  loop Brief:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-4.json  loop ApproveOutline:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-5.json  loop ApproveReport:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-abandoned-2.json  branch Brief:abandoned (abandoned, 1 steps, 1 answers)
  PASS paths/gen-abandoned-3.json  branch ApproveOutline:abandoned (declined) (abandoned, 4 steps, 2 answers)
  PASS paths/gen-abandoned-4.json  branch ApproveOutline:abandoned (answered) (abandoned, 4 steps, 2 answers)
  PASS paths/gen-abandoned-5.json  branch ApproveReport:abandoned (answered) (abandoned, 8 steps, 3 answers)
  not generated loop ApproveReport:changesAsked WriteSections:sectionsAccepted Assemble:framed ComposeReport:composed (TechnicalReport/ApproveReport: no answer its form schema allows takes changesAsked)
  not generated branch ApproveReport:changesAsked (TechnicalReport/ApproveReport: no answer its form schema allows takes changesAsked)

check.sh out (default layers, every path): exit 0
validate: ok; build: ok
routes: ok (TechnicalReport 25 pairs, 11 covering routes; WriteSection 13 pairs, 6 covering routes; 11 ms)
cases: ok (11 table leaves, 1388 cases, 2 from cases.json; 2 events produced only with route data; 345 ms)
  paths-needed: 18 crossings, 5 covered, 13 no path checks; keep 1 of 10 paths: gen-approved-2
  NEEDED      TechnicalReport: var namedSections (Brief, ApproveReport → WriteSections): no path checks it where it is used
  NEEDED      TechnicalReport: var changeRequests (Brief, ApproveReport → WriteSections): no path checks it where it is used
  NEEDED      TechnicalReport: file outline.md (ComposeOutline → ApproveOutline): no path checks it where it is used
  NEEDED      TechnicalReport: file introduction.md (Assemble → ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: file conclusion.md (Assemble → ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: file report.md (ComposeReport → ApproveReport): no path checks it where it is used
  NEEDED      TechnicalReport: parameter id of WriteSection (WriteSections → WriteSection/PublishSection): no path checks it where it is used
  NEEDED      TechnicalReport: parameter heading of WriteSection (WriteSections → WriteSection/PublishSection): no path checks it where it is used
  NEEDED      TechnicalReport: parameter maxFixRounds of WriteSection (WriteSections → WriteSection/ReviewSection): no path checks it where it is used
  NEEDED      WriteSection: var fixRounds (DraftSection → ReviewSection): no path checks it where it is used
  NEEDED      WriteSection: var remainingNotes (ReviewSection → PublishSection): no path checks it where it is used
  NEEDED      WriteSection: var fixes (ReviewSection → DraftSection): no path checks it where it is used
  NEEDED      WriteSection: file section.md (DraftSection → ReviewSection, PublishSection): no path checks it where it is used
  branches: 0 decision branches, 0 taken by a path
PASS       gen-abandoned-1 (abandoned)
PASS       gen-abandoned-2 (abandoned)
PASS       gen-abandoned-3 (abandoned)
PASS       gen-abandoned-4 (abandoned)
PASS       gen-abandoned-5 (abandoned)
PASS       gen-approved-1 (approved)
PASS       gen-approved-2 (approved)
PASS       gen-approved-3 (approved)
PASS       gen-approved-4 (approved)
PASS       gen-approved-5 (approved)
  unproved  TechnicalReport: 10 of 25 pair(s) no path's trace takes, each on a covering route: Outlining/Outline:revise, Outlining/Outline:failed, Outlining/Outline:timedOut, Outlining/Outline:checkFailed, WriteSections:childFailed, Assembly/Assemble:revise, Assembly/Assemble:failed, Assembly/Assemble:timedOut, ApproveReport:changesAsked, Assembly/Assemble:checkFailed
  unproved  WriteSection: 10 of 13 pair(s) no path's trace takes, each on a covering route: DraftSection:revise, DraftSection:failed, DraftSection:timedOut, ReviewSection:acceptedAsIs, ReviewSection:fixAsked, ReviewSection:revise, ReviewSection:failed, ReviewSection:timedOut, DraftSection:checkFailed, ReviewSection:checkFailed
```

## Contested checks

Nothing below was settled by a stage; it is for the owner to judge.

- **Validate**
  - check: `processes/WriteSection/process.fsm.json: agent state ReviewSection: its event list offers "acceptedAsIs", which no rule accepts as a claim (claims: accepted, fixAsked): the agent may return it and be sent back; make the list exactly the claims: claim each in its own rule (outputs.event == "<event>"), or decide it from data with a rule that reads no claim (an event fired on another claim,`
  - reason: contested: acceptedAsIs is not a claim of the reviewer. The source says: after two rounds of fixes the section is accepted as it is. Its rule fires from data (vars.fixRounds >= params.maxFixRounds) on the reviewer's fixAsked claim. The output event's enum holds only the claims, accepted and fixAsked.
- **Verify**
  - check: `not generated loop ApproveReport:changesAsked WriteSections:sectionsAccepted Assemble:framed ComposeReport:composed (TechnicalReport/ApproveReport: no answer its form schema allows takes changesAsked)`
  - reason: the path generator could not make this path; every end is proved by a passing path all the same
- **Verify**
  - check: `not generated branch ApproveReport:changesAsked (TechnicalReport/ApproveReport: no answer its form schema allows takes changesAsked)`
  - reason: the path generator could not make this path; every end is proved by a passing path all the same

The two Verify entries matter more than their reason suggests: a passing path for every end does not show that `changesAsked` can be taken. The check says no answer the `approveReport` form schema allows takes it. A likely cause, inferred from the rule and not verified, is that the answer must start each line with a section id that only exists at run time, which the generator cannot supply. Before relying on the change-request loop, answer `ApproveReport` with a change line (`s1: shorten it`) in a real run and confirm `changesAsked` fires.

## Verification

From the final `logs/check/summary.txt`:

```text
static: ok, 3 warning(s) (2 processes, 15/15 states reached, 10 ends witnessed; 11 table leaves, 1388 cases (+2 events produced only with route data); 27 reads checked)
warn  RULE  AGENT EVENT   WriteSection/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: accepted, fixAsked)
warn  RULE  AGENT EVENT   WriteSection/ReviewSection: the chart's own `event` enum (accepted, fixAsked) is replaced by the table's events (accepted, acceptedAsIs, fixAsked)
warn  DATA  READ BEFORE WRITE WriteSection/DraftSection fixRounds: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: (start))
paths: 10 generated for TechnicalReport (10 pass, 0 fail), 2 not generated; ends 2/2, decision branches 10/11
  PASS paths/gen-abandoned-1.json  end abandoned (abandoned, 8 steps, 3 answers)
  PASS paths/gen-approved-1.json  end approved (approved, 8 steps, 3 answers)
  PASS paths/gen-approved-2.json  loop ApproveOutline:sendBack Outline:outlined ComposeOutline:outlineWritten (approved, 11 steps, 4 answers)
  PASS paths/gen-approved-3.json  loop Brief:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-4.json  loop ApproveOutline:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-5.json  loop ApproveReport:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-abandoned-2.json  branch Brief:abandoned (abandoned, 1 steps, 1 answers)
  PASS paths/gen-abandoned-3.json  branch ApproveOutline:abandoned (declined) (abandoned, 4 steps, 2 answers)
  PASS paths/gen-abandoned-4.json  branch ApproveOutline:abandoned (answered) (abandoned, 4 steps, 2 answers)
  PASS paths/gen-abandoned-5.json  branch ApproveReport:abandoned (answered) (abandoned, 8 steps, 3 answers)
  not generated loop ApproveReport:changesAsked WriteSections:sectionsAccepted Assemble:framed ComposeReport:composed (TechnicalReport/ApproveReport: no answer its form schema allows takes changesAsked)
  not generated branch ApproveReport:changesAsked (TechnicalReport/ApproveReport: no answer its form schema allows takes changesAsked)
```

What this proves: every state and end is reachable from the start (each with a witness); every trigger is deterministic and able to produce the events its transitions need; every read is written on the way in (with the `DATA READ BEFORE WRITE` warning above on `fixRounds` in `DraftSection`); and each generated path was run to its end. No path was written by an agent.

What is unproved:

- `ApproveReport` `changesAsked`, and with it the second pass through `WriteSections`: no path was generated for it (decision branches 10/11).
- Pairs no path's trace takes, each on a covering route: 10 of 25 in `TechnicalReport` and 10 of 13 in `WriteSection` (the `unproved` lines of the summary). These include the revise, failure, timeout and `checkFailed` routes, and `ReviewSection` `fixAsked` and `acceptedAsIs`.
- Data crossings no path checks where the value is used (the `NEEDED` lines of the summary).

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `data:change-requests` | When the requester asks for changes, do they also say what to change, for the writer and reviewer of each named section to work from? | Yes: comments for each named section, given to its writer and reviewer. This is practice, not text: the text says only that the requester "asks for changes to named sections", but without knowing what to change, the writer and reviewer would have nothing new to work from and the section could come back unchanged. | fact | expert |
| `states:decline:Brief` | The source names cancelling only at the outline and at the final approval. How does the work end when the requester cancels while giving the brief? | It ends abandoned, as at the outline. The text does not mention cancelling at the brief, but it gives the report only two ends, "approved, or abandoned", and a requester who cancels there has abandoned the report, so no separate end is needed. | assume | expert |
| `states:condition:Brief` | May the brief be given with no question at all, although the outline has one section per question? | No: one to eight questions. The text sets only the upper limit ("up to eight questions the report must answer"), but the outline has "one section per question", so with no question there would be no sections to write. The minimum of one is practice, not stated in the text. | fact | expert |

No question is left open.

### Assumptions

- `states:decline:Brief`: cancelling at the brief ends `abandoned`. Reason: the text does not mention cancelling there, but it gives the report only two ends, approved or abandoned, so no separate end is needed.

Two answers are marked `fact` but rest on practice, not on the text, by their own wording: the per-section comments with a change request (`data:change-requests`) and the minimum of one question (`states:condition:Brief`). Confirm them as you would an assumption.

## Outside resources and ambiguities

- Outside resources: none. The model names no outside system, so there is no fake.
- Cancelling while giving the brief is not mentioned: it ends `abandoned`.
- "up to eight questions" gives no minimum: one to eight (`maxQuestions`, default 8).
- "asks for changes to named sections" does not say what to change: the requester gives comments for each named section, one line each, as `<id>: <what to change>`.
- "After two rounds of fixes the section is accepted as it is": the draft may be fixed twice (`maxFixRounds`, default 2); if the reviewer still lists fixes, they are kept as the remaining notes and the section is accepted.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor role_requester as requester
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant WriteSection as WriteSection
  participant WriteSection_agent as WriteSection agent
  TechnicalReport->>role_requester: Brief: asks brief
  role_requester-->>TechnicalReport: answers brief
  Note over TechnicalReport: Outlining
  TechnicalReport->>TechnicalReport_agent: Outline (audience, outline, outlineComments, questions, subject)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, outline
  TechnicalReport->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>TechnicalReport: answers approveOutline
  Note over TechnicalReport: again: ApproveOutline —sendBack→ Outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+WriteSection: WriteSections spawns WriteSection (subject, audience, id, heading, question, bullets, comments, previous, maxFixRounds)
      WriteSection->>WriteSection_agent: DraftSection (section.md, fixRounds, fixes)
      WriteSection_agent-->>WriteSection: section.md, DraftSection_rounds, fixRounds
      WriteSection->>WriteSection_agent: ReviewSection (section.md, fixRounds)
      WriteSection_agent-->>WriteSection: ReviewSection_rounds, fixes, remainingNotes
      WriteSection->>Shared: PublishSection writes sections/*.md
      WriteSection->>Shared: PublishSection writes sections/*.notes.md
      Note over WriteSection: again: ReviewSection —acceptedAsIs→ PublishSection
      Note over WriteSection: again: ReviewSection —fixAsked→ DraftSection
    WriteSection-->>-TechnicalReport: checkFailed | failed | timedOut | sectionAccepted (WriteSections joins)
  end
  Note over TechnicalReport: Assembly
  TechnicalReport->>TechnicalReport_agent: Assemble (conclusion.md, introduction.md, audience, outline, subject)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Assemble_rounds
  Shared-->>TechnicalReport: ComposeReport reads sections/*.md
  Shared-->>TechnicalReport: ComposeReport reads sections/*.notes.md
  TechnicalReport->>role_requester: ApproveReport: asks approveReport
  role_requester-->>TechnicalReport: answers approveReport
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Library

Tables only: 11 table leaves, 19 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 8 | 14 | 5 | 1 | 2 | normal 2 | medium 2 |
| `WriteSection` | 3 | 5 | 0 | 0 | 2 | normal 2 | medium 2 |

## Departures

None: the tables express the whole source.

## Next step

Run the library with the real agents (`Outline`, `Assemble`, `DraftSection`, `ReviewSection`) on a real input, including one request for changes at `ApproveReport`.

## Export check

`logs/export-check.txt`:

```text
default: exit 0
static --paths: exit 0
mapping: exit 0
```

The export check rewrites files under `logs/check/` in the export. `logs/check/summary.txt` was copied back afterwards, so it is the one quoted above; the other files there may be from the export check. The counts differ between the two runs: the export check reported 4190 cases and 1 event produced only with route data, against 1388 and 2 above. The cause was not determined.
