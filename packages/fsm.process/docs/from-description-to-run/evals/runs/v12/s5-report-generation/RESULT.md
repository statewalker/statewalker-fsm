# RESULT

The static check found no error (`verified`: true). It reports 3 warnings. The processes are `TechnicalReport` and `SectionWriting`, in `processes/`. The mapping from the source is in `MAPPING.md`.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: ok, 3 warning(s) (2 processes, 17/17 states reached, 10 ends witnessed; 11 table leaves, 4267 cases (+3 events produced only with route data); 28 reads checked)
  time: validate 51 ms, reach 4 ms, triggers 213 ms, dataflow 9 ms, paths 11696 ms; total 12094 ms (engine load 120 ms)
  warnings: 1 RULE SET FAILS, 2 RULE AGENT EVENT
warn  RULE  SET FAILS     SectionWriting/ReviewSection: sendBack: its when holds but its set or reason fails in 10 cases, e.g. event="sendBack"; fixList=["x"]; fixRounds="x"; maxFixRounds=absent: no such overload: dyn<string> + int

>    1 | (has(vars.fixRounds) ? vars.fixRounds : 0) + 1
          ^
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: accepted, sendBack)
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: the chart's own `event` enum (accepted, sendBack) is replaced by the table's events (accepted, acceptedAsIs, sendBack)
paths: 9 generated for TechnicalReport (9 pass, 0 fail), 0 not generated; ends 2/2, decision branches 9/9; rows merged into 2 standins.json
  PASS paths/gen-abandoned-1.json  end abandoned (abandoned, 8 steps, 3 answers)
  PASS paths/gen-approved-1.json  end approved (approved, 8 steps, 3 answers)
  PASS paths/gen-approved-2.json  loop ApproveReport:changesAsked WriteSections:sectionsAccepted JoinSections:joined WriteIntroductionAndConclusion:written AssembleReport:assembled (approved, 13 steps, 4 answers)
  PASS paths/gen-approved-3.json  loop ApproveOutline:sentBack ProposeOutline:proposed (approved, 10 steps, 4 answers)
  PASS paths/gen-approved-4.json  loop Brief:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-5.json  loop ApproveOutline:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-6.json  loop ApproveReport:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-abandoned-2.json  branch Brief:abandoned (abandoned, 1 steps, 1 answers)
  PASS paths/gen-abandoned-3.json  branch ApproveOutline:abandoned (abandoned, 3 steps, 2 answers)
```

## Contested checks

No stage settled these; they were left standing at the stage's bound, for the owner to judge. The check texts are quoted as received, cut-off endings included.

1. Stage: `Validate`

   Check:

   ```text
   out/logs/residue.json: TechnicalReport/WriteIntroductionAndConclusion is a departure, but its reason ("The plan makes the number of attempts at incomplete work the parameter maxAttempts (default 3, the owner's answer). The ") names something the tables do: a form showing the run's data is ${} in its message and defaults, a fan-out is spawn with its join in the rules, a composed file or a
   ```

   Reason: still standing at the stage's bound: left to Verify

2. Stage: `Validate`

   Check:

   ```text
   out/logs/residue.json: SectionWriting/WriteSection is a departure, but its reason ("The plan makes the number of attempts at incomplete work the parameter maxAttempts (default 3, the owner's answer). The ") names something the tables do: a form showing the run's data is ${} in its message and defaults, a fan-out is spawn with its join in the rules, a composed file or a child's result is 
   ```

   Reason: still standing at the stage's bound: left to Verify

3. Stage: `Validate`

   Check:

   ```text
   out/logs/residue.json: SectionWriting/ReviewSection is a departure, but its reason ("The plan makes the number of attempts at incomplete work the parameter maxAttempts (default 3, the owner's answer). The ") names something the tables do: a form showing the run's data is ${} in its message and defaults, a fan-out is spawn with its join in the rules, a composed file or a child's result is
   ```

   Reason: still standing at the stage's bound: left to Verify

## Verification

```
static: ok, 3 warning(s) (2 processes, 17/17 states reached, 10 ends witnessed; 11 table leaves, 4267 cases (+3 events produced only with route data); 28 reads checked)
warn  RULE  SET FAILS     SectionWriting/ReviewSection: sendBack: its when holds but its set or reason fails in 10 cases, e.g. event="sendBack"; fixList=["x"]; fixRounds="x"; maxFixRounds=absent: no such overload: dyn<string> + int

>    1 | (has(vars.fixRounds) ? vars.fixRounds : 0) + 1
          ^
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: accepted, sendBack)
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: the chart's own `event` enum (accepted, sendBack) is replaced by the table's events (accepted, acceptedAsIs, sendBack)
paths: 9 generated for TechnicalReport (9 pass, 0 fail), 0 not generated; ends 2/2, decision branches 9/9; rows merged into 2 standins.json
  PASS paths/gen-abandoned-1.json  end abandoned (abandoned, 8 steps, 3 answers)
  PASS paths/gen-approved-1.json  end approved (approved, 8 steps, 3 answers)
  PASS paths/gen-approved-2.json  loop ApproveReport:changesAsked WriteSections:sectionsAccepted JoinSections:joined WriteIntroductionAndConclusion:written AssembleReport:assembled (approved, 13 steps, 4 answers)
  PASS paths/gen-approved-3.json  loop ApproveOutline:sentBack ProposeOutline:proposed (approved, 10 steps, 4 answers)
  PASS paths/gen-approved-4.json  loop Brief:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-5.json  loop ApproveOutline:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-6.json  loop ApproveReport:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-abandoned-2.json  branch Brief:abandoned (abandoned, 1 steps, 1 answers)
  PASS paths/gen-abandoned-3.json  branch ApproveOutline:abandoned (abandoned, 3 steps, 2 answers)
```

What this proves: every state and end is reachable from the start (each with a witness), every trigger is deterministic and able to produce the events its transitions need, every read is written on the way in, and each generated path was run to its end. No path was written by an agent.

What it does not prove:

- The generated paths are all for `TechnicalReport`. None is listed for `SectionWriting`, so its `sendBack` revision loop and its `acceptedAsIs` exit were not run by any of these paths.
- `SET FAILS`: the check found that the `fixRounds` update of `sendBack` fails when `fixRounds` holds a text value. The chart's only listed write to `fixRounds` is that same integer count.
- `AGENT EVENT` (two warnings): the reviewer's allowed `event` values include `acceptedAsIs`, which only the check may decide. A reviewer that returns it is sent back.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `data:change-requests` | When the requester asks for changes to named sections, do they say what to change, and who receives that text? | A comment for each named section: the writer revises the existing section from it, and the reviewer also checks against it. The text says only that the requester "asks for changes to named sections"; that the request says what to change, and that the existing section is revised rather than drafted afresh, is practice, not text. The reviewer needs the comment too, so that the review does not pass a section that ignores it or undo what the requester asked for. | fact | expert |
| `states:last-review:ReviewSection` | After the second round of fixes, does the reviewer check the section once more to say which notes remain? | Yes: the reviewer checks it once more, and the notes of that last check are kept beside the section. The text says "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it": notes can only be called remaining if they are still open after the second fix. This last check leads to no further fix; if it finds nothing, no notes are kept. | fact | expert |
| `states:condition:ReviewSection` | When a section is redone because the requester asked for changes, does the reviewer also check that those changes were made? | Yes: the reviewer also checks it against the changes the requester asked for, in addition to the bullet points and the audience. Step 3 names only "its bullet points and the audience", but the redo exists to make the requested changes, so a check that ignores them would miss its purpose. Where a requested change conflicts with a bullet point, the requester's change wins. On a first pass there are no requested changes and the check is as step 3 says. | assume | expert |
| `states:scope:ApproveReport` | At the final approval, may the requester also ask for changes to the introduction or the conclusion, which are not sections of the outline? | No: only sections of the outline can be named; the introduction and the conclusion are written again at each assembly. The text sends named sections "through step 3 again", and the introduction and conclusion never go through step 3; they are written by the assistant in step 4, so this is the smallest reading that fits. | assume | expert |
| `states:bound:ProposeOutline` | When an agent's work misses a required part (for example an outline section without its bullet points), how many attempts may that agent make in all before the work ends as failed? | 3. The text sets no limit; three attempts in all is common practice, enough to recover from an occasional incomplete answer, while more rarely helps. This limit is only for incomplete work by an agent; it does not limit the requester's outline revisions, which go on "until it is approved", or the two rounds of fixes in step 3. | assume | expert |

No question is left open.

## Assumptions

Each is an assumption of the result, with its reason.

- **The redone section is also checked against the requested changes** (`states:condition:ReviewSection`). Step 3 names only the bullet points and the audience, but the redo exists to make the changes. A requested change wins over a bullet point it conflicts with. The recommended answer was the narrower one (bullet points and audience only), and the expert chose otherwise.
- **Only sections of the outline can be named at final approval** (`states:scope:ApproveReport`). The introduction and conclusion never go through step 3, and they are written again at each assembly.
- **An agent has three attempts at incomplete work** (`states:bound:ProposeOutline`). The source sets no limit, and three is common practice. This does not limit the outline revisions or the two rounds of fixes.

## Outside resources

None. The source names no outside system, so there is no fake.

## Ambiguities and decisions

- What a change request says: a comment for each named section. The writer revises the existing text from it, and the reviewer checks against it.
- Which notes "remain": the reviewer checks once more after the second round of fixes, and those notes are kept. That check leads to no further fix.
- What a redo is checked against: the bullet points, the audience and the requester's comment.
- Introduction and conclusion changes: they cannot be named.
- How often an agent may miss a required part: three attempts, then `checkFailed`.
- "Up to eight questions": the chart also requires at least one, and a non-blank subject and audience. An answer that misses these is asked again.
- Declining a form: the source speaks of cancelling at the outline or the final approval. The chart treats a declined form there, and at the brief, as `abandoned`.
- A send-back without comments, or a change request naming no section, is asked again.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor role_requester as requester
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant SectionWriting as SectionWriting
  participant SectionWriting_agent as SectionWriting agent
  Note over TechnicalReport: Outline
  TechnicalReport->>role_requester: Brief: asks brief
  role_requester-->>TechnicalReport: answers brief
  Note over TechnicalReport: OutlineAgreement
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, outline, outlineComments, questions, subject)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline, outlineText
  TechnicalReport->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>TechnicalReport: answers approveOutline
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Note over TechnicalReport: Writing
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+SectionWriting: WriteSections spawns SectionWriting (n, title, heading, bullets, subject, audience, comment, previousText, maxFixRounds)
      SectionWriting->>SectionWriting_agent: WriteSection (section.md, audience, bullets, comment, fixList, heading, previousText)
      SectionWriting_agent-->>SectionWriting: section.md, WriteSection_rounds
      SectionWriting->>SectionWriting_agent: ReviewSection (section.md, audience, bullets, comment, fixRounds, heading, maxFixRounds)
      SectionWriting_agent-->>SectionWriting: ReviewSection_rounds, fixList, fixRounds, remainingNotes
      SectionWriting->>Shared: PublishSection writes sections/*.md
      SectionWriting->>Shared: PublishSection writes sections/*-notes.md
      Note over SectionWriting: again: ReviewSection —acceptedAsIs→ PublishSection
      Note over SectionWriting: again: ReviewSection —sendBack→ WriteSection
    SectionWriting-->>-TechnicalReport: checkFailed | failed | timedOut | sectionAccepted (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteIntroductionAndConclusion (conclusion.md, introduction.md, sections.md, audience, outline, subject)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteIntroductionAndConclusion_rounds
  Shared-->>TechnicalReport: AssembleReport reads sections/*-notes.md
  TechnicalReport->>role_requester: ApproveReport: asks approveReport
  role_requester-->>TechnicalReport: answers approveReport
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Library

Tables only: 11 table leaves, 20 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agents by tier | agents by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 8 | 15 | 12 | 1 | 3 | normal: 2 | medium: 2 |
| `SectionWriting` | 3 | 5 | 0 | 0 | 2 | normal: 2 | medium: 2 |

## Departures

None of these was asked of the owner (none has `routes`).

- `TechnicalReport/WriteIntroductionAndConclusion` (departure): The plan makes the number of attempts at incomplete work the parameter maxAttempts (default 3, the owner's answer). The table allows exactly 3 attempts whatever maxAttempts is given, because rounds.max takes only a literal whole number.
- `SectionWriting/WriteSection` (departure): The plan makes the number of attempts at incomplete work the parameter maxAttempts (default 3, the owner's answer). The table allows exactly 3 attempts whatever maxAttempts is given, because rounds.max takes only a literal whole number.
- `SectionWriting/ReviewSection` (departure): The plan makes the number of attempts at incomplete work the parameter maxAttempts (default 3, the owner's answer). The table allows exactly 3 attempts whatever maxAttempts is given, because rounds.max takes only a literal whole number.

## Next step

Run the library with the real agents on a real input. The agent states are `TechnicalReport/ProposeOutline`, `TechnicalReport/WriteIntroductionAndConclusion`, `SectionWriting/WriteSection` and `SectionWriting/ReviewSection`.
