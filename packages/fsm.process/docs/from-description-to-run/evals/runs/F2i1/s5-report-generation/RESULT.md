# Result: writing a technical report

Two processes, tables only, no trigger or handler code: `Report` (brief, outline, sections, assembly, final approval) and `Section` (draft, review, fix rounds, publish), one child per section, all at the same time.

- Converged: `$K diff` prints `STUBS none`, `contracts: unchanged` (`logs/27`). Levels reached: 2.
- `static: ok`, 0 warnings, 17/17 states reached, 2/2 domain ends, 9/9 decision branches (`logs/23`).
- `MAPPING.md: ok` (`logs/28`).

## Runs

| path | end | result |
| --- | --- | --- |
| `gen-approved-1` … `gen-approved-7` | `approved` | PASS |
| `gen-abandoned-1` (final approval), `gen-abandoned-2` (outline) | `abandoned` | PASS |
| `redo-section` (a wrong section number, then two change rounds on different sections) | `approved` | PASS |
| `accepted-as-is` (outline sent back, section 1 accepted after two rounds of fixes, its note in the appendix) | `approved` | PASS |
| `real-report` (real agent) | `approved` | PASS |

Not generated: none. The last run of every scripted path (`logs/29`, `logs/check/summary.txt`) passes all 11, but `check.sh` also prints `AMBIGUOUS` for five generated paths (`gen-approved-1`, `-2`, `-3`, `-5`, `-6`): their checks would pass on other approved paths too. These files are written by the generator, so I left them. That run therefore exits 1.

**Not run by any path:** the send-back of a malformed agent output (`revise`) and the engine ends `checkFailed`, `failed`, `childFailed`. The static check proves their routes and rules only. Five data crossings have no path check on the value where it is used (`NEEDED` in `logs/29`): `brief`, `comments`, `redo`, `changes`, `body.md`.

## The real agent

`logs/check/summary-claude-real-report.txt`: 10 calls (claude-sonnet-5-6), under two minutes. Route: outline sent back, revised, approved; both sections written; report assembled; section 2 sent back, rewritten alone (3 children in all); report assembled again and approved.

- The revised outline has the point asked for (network filesystems). Section 2 ends with the "Rule of thumb:" line asked for at the final approval. The brief, with its audience, is in the recorded prompts of the writer and the reviewer.
- **No fix loop taken:** the reviewer accepted all three sections at the first review. The two-round bound and the appendix are proved by stand-ins only.
- **A comment on the outline reaches the outline only.** My comment also asked for sections of about 150 words. The outline kept no trace of it, no writer saw it, and both sections came out much longer. The source gives comments to the outline's reviser alone, so I left it; if such wishes must hold, `Sections` needs `comments` as an input (a contract change).

## Restarts (from the change log in `CONTRACTS.md`)

| round | from | why |
| --- | --- | --- |
| 1 | the root, crossing into `Section` | agent work can fail: outcomes and ends `checkFailed`, `failed`, `childFailed` |
| 2 | `Report/Outline`, level 2 | the assistant revising the outline needs the outline sent back |

No level reached the limit of three.

## Ambiguities and decisions

| question | decision | by |
| --- | --- | --- |
| The requester gives up at the brief | No end: the brief is asked again (`notBriefed`) | owner, stated as a fact |
| Sections sent back: revise or restart? | The writer revises the accepted text, with a fresh allowance of two rounds of fixes | owner, an assumption |
| Which notes remain after two rounds? | Those of the review that follows the second fix | owner, an assumption |
| How sections are named at the final approval | By number, one change text for all those named | mine |
| How the requester cancels | By declining the outline or the final form | mine |
| A comment asking to merge or drop sections | "One section per question" wins: the prompt and the check hold to it | mine |
| An agent whose output fails its check three times, or that fails | The run ends `checkFailed`, `failed` or `childFailed`; the source names no such case | mine |

Departure: the check on a draft refuses only a text that repeats its section's own heading; other headings of level 1 or 2 are left to the prompt.
The stand-in for the outline writes two sections, so a hand path needs a brief of two questions (rows of data cannot build one section per question).

Outside resources: none, so no fakes.

## Counts

- `validate`: 0 runs on its own (each check run starts with it), 1 of them failed (`logs/10`).
- `check.sh`: 17 (11 `--static`, 6 of them with `--paths`; 2 `--mapping`; 4 runs of paths, one with the real agent).
- `$K diff`: 6. Sub-agents: 0.

## Sequence

```mermaid
sequenceDiagram
  participant Report as Report
  actor role_requester as requester
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>role_requester: Brief: asks brief
  role_requester-->>Report: answers brief
  Note over Report: Outline
  Report->>Report_agent: Propose (brief, comments, outline)
  Report_agent-->>Report: Propose_rounds, outline
  Report->>role_requester: ApproveOutline: asks outline
  role_requester-->>Report: answers outline
  Note over Report: again: ApproveOutline —sentBack→ Propose
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.outline.sections
    Report->>+Section: Sections spawns Section (number, question, heading, bullets, previous, change)
      Note over Section: WriteSection
      Section->>Section_agent: Draft (section.md, bullets, change, heading, notes, previous, question)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, bullets, change, heading, question)
      Section_agent-->>Section: Review_rounds, notes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Rounds —fixAgain→ Draft
      Note over Section: again: Rounds —acceptedAsIs→ Publish
    Section-->>-Report: accepted | checkFailed | failed (Sections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Introduce (body.md, brief)
  Report_agent-->>Report: Introduce_rounds, conclusion, introduction
  Shared-->>Report: Compose reads notes/*.md
  Shared-->>Report: Compose reads sections/*.md
  Report->>role_requester: FinalApproval: asks final
  role_requester-->>Report: answers final
  Note over Report: again: FinalApproval —changesAsked→ Sections
```
