# RESULT

## Outcome

The process is modelled as two processes, `TechnicalReport` and `SectionWriting`. The run marks it `verified`, but **the static check is not clean under `--strict`: it counts 1 error**, a data-scope warning (D5) that strict mode raises to an error. It was judged advisory and left for you (see Contested checks). Because of it, **no path was generated or run**.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: 1 error(s), 2 warning(s) (2 processes, 14/14 states reached, 10 ends witnessed; 11 table leaves, 2037 cases; 29 reads checked)
  time: validate 45 ms, reach 4 ms, triggers 112 ms, dataflow 6 ms; total 284 ms (engine load 116 ms)
  errors: 1 VALID D5 (strict)
  warnings: 2 RULE AGENT EVENT
ERROR VALID D5 (strict)   TechnicalReport/Outline: "Outline" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: accepted, fixesListed)
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: the chart's own `event` enum (accepted, fixesListed) is replaced by the table's events (accepted, acceptedAsIs, fixesListed)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

The summary has no smoke line: no smoke path was run. The check did not time out, and no stage failed.

## Contested checks

| stage | check | reason |
| --- | --- | --- |
| Validate | data scope: warning D5 TechnicalReport TechnicalReport/Outline: "Outline" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports) | a data-scope warning (validate --strict): advisory, left for the owner |
| Verify | ERROR VALID D5 (strict) TechnicalReport/Outline: "Outline" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells | a data-scope warning (validate --strict): advisory, left for the owner |
| Verify | paths: not generated (validate --strict fails: check.sh would not run the paths) | the path generator could not make this path: its route is proved statically only |

The design's own reason for keeping the group (`logs/contested.json`): `Outline` is a stage of the plan and holds the source's approval loop. What crosses it is inherent to the report (the brief comes in, the approved outline goes out, `cancelledAt` records a cancellation). Ungrouping would change no state's reads or writes.

## Verification

From the final `logs/check/summary.txt`:

```
static: 1 error(s), 2 warning(s) (2 processes, 14/14 states reached, 10 ends witnessed; 11 table leaves, 2037 cases; 29 reads checked)
ERROR VALID D5 (strict)   TechnicalReport/Outline: "Outline" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: accepted, fixesListed)
warn  RULE  AGENT EVENT   SectionWriting/ReviewSection: the chart's own `event` enum (accepted, fixesListed) is replaced by the table's events (accepted, acceptedAsIs, fixesListed)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

What the static check covers: every state (14/14) and end (10 witnessed) is reachable from the start, triggers were checked over 2037 cases for determinism and for producing the events the transitions need, and 29 reads were checked as written on the way in. The one error it reports is the D5 data-scope finding above. The first `RULE AGENT EVENT` warning means the `ReviewSection` agent's `event` list offers `acceptedAsIs`, which is the check's to claim; an agent that returns it may be sent back.

Not proved: no path was run to its end, neither generated nor written by an agent. The routes are proved statically only.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| data:section-changes | When a named section goes through step 3 again, what does its writer start from? | The current section text and the requester's changes, which the reviewer also sees. The text says the requester "asks for changes to named sections", so the existing section is what gets changed; giving the reviewer the requested changes too is practice, not text, since otherwise nobody checks that they were made. | fact | expert |
| states:decline:GiveBrief | The source lets the requester cancel at the outline and at the final approval only. How does the work end when they decline to give the brief? | Abandoned, as for the other cancellations. The text does not cover declining the brief, but it names only two ends ("The report ends approved, or abandoned"), and a separate end would add a distinction the process does not need. | assume | expert |
| states:condition:GiveBrief | The outline has one section per question. May the requester give a brief with no question at all? | No, at least one question is needed, and at most eight. The minimum is practice, not text: with "one section per question", a brief without questions would give a report without sections. | fact | expert |
| states:bound:WriteOutline | How many tries does an AI agent get when what it wrote (the outline, a section, a review, the introduction and conclusion) fails the automatic check of its form, before the work stops as failed? | 3. The text sets no limit; three tries is a common, sensible bound for correcting a malformed output. These tries are separate from the "two rounds of fixes" on a section's content. | assume | expert |
| states:condition:ReviewSection | After the second round of fixes, does the reviewer check the section once more, so that the remaining notes are what is still wrong? | Yes, a last review gives the remaining notes. The text says "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it": notes can only be "remaining" if they are checked against the text after the second fix. That last review never leads to a third round; if it finds nothing, there are no notes to keep. | fact | expert |

No question is left open.

## Assumptions

- `states:decline:GiveBrief`: declining the brief ends `abandoned`. The source does not cover it but names only two ends.
- `states:bound:WriteOutline`: an agent gets 3 tries to pass the form check. The source sets no limit; three is a common bound. These are separate from the two rounds of fixes.

## Outside resources

The source names no outside system, so there is no resource and no fake.

## Ambiguities and decisions

- What a redone section starts from: its current text and the requester's changes, which the reviewer also sees.
- Declining the brief: `abandoned`.
- A brief with no question: not accepted; one to eight are needed.
- Failed form checks: 3 tries, then `checkFailed`.
- "Remaining notes": a last review after the second round of fixes gives them; it never starts a third round.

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
  TechnicalReport->>role_requester: GiveBrief: asks giveBrief
  role_requester-->>TechnicalReport: answers giveBrief
  Note over TechnicalReport: Outline
  TechnicalReport->>TechnicalReport_agent: WriteOutline (audience, outline, outlineComments, questions, subject)
  TechnicalReport_agent-->>TechnicalReport: WriteOutline_rounds, outline
  TechnicalReport->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>TechnicalReport: answers approveOutline
  Note over TechnicalReport: again: ApproveOutline —sentBack→ WriteOutline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+SectionWriting: WriteSections spawns SectionWriting (id, heading, points, subject, audience, current, changes, maxFixRounds)
      SectionWriting->>SectionWriting_agent: WriteSection (section.md, fixRounds, fixes)
      SectionWriting_agent-->>SectionWriting: section.md, WriteSection_rounds, fixRounds
      SectionWriting->>SectionWriting_agent: ReviewSection (section.md, fixRounds)
      SectionWriting_agent-->>SectionWriting: ReviewSection_rounds, fixRounds, fixes, notes, remainingNotes
      SectionWriting->>Shared: PublishSection writes sections/*.md
      SectionWriting->>Shared: PublishSection writes sections/*.notes.md
      Note over SectionWriting: again: ReviewSection —acceptedAsIs→ PublishSection
      Note over SectionWriting: again: ReviewSection —fixesListed→ WriteSection
    SectionWriting-->>-TechnicalReport: failed | checkFailed | timedOut | sectionAccepted (WriteSections joins)
  end
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteIntroductionAndConclusion (conclusion.md, introduction.md, sections.md, audience, outline, subject)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteIntroductionAndConclusion_rounds
  Shared-->>TechnicalReport: AssembleReport reads sections/*.notes.md
  TechnicalReport->>role_requester: ApproveReport: asks approveReport
  role_requester-->>TechnicalReport: answers approveReport
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Library

Tables only: 11 table leaves, 19 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TechnicalReport | 8 | 14 | 6 | 1 | 2 | normal: 2 | medium: 2 |
| SectionWriting | 3 | 5 | 0 | 0 | 2 | normal: 2 | medium: 2 |

## Departures

None: the tables express the whole source.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/exit.txt`
- `logs/check/run.txt`
- `logs/check/static.json`
- `logs/check/static.txt`
- `logs/check/summary.txt`
- `logs/contested.json`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `processes/SectionWriting/process.fsm.json`
- `processes/SectionWriting/process.json`
- `processes/SectionWriting/prompts/ReviewSection.md`
- `processes/SectionWriting/prompts/WriteSection.md`
- `processes/TechnicalReport/process.fsm.json`
- `processes/TechnicalReport/process.json`
- `processes/TechnicalReport/prompts/WriteIntroductionAndConclusion.md`
- `processes/TechnicalReport/prompts/WriteOutline.md`
- `processes/cases.json`

## Next step

Run the library with the real agents on a real input (agent states: `TechnicalReport/WriteOutline`, `TechnicalReport/WriteIntroductionAndConclusion`, `SectionWriting/WriteSection`, `SectionWriting/ReviewSection`). That run would be the first to execute these routes.
