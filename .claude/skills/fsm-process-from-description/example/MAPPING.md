# MAPPING (example)

The example's source, as its rows quote it: "A speaker proposes a talk (title, abstract, length). The chair accepts, declines or asks a question; talks over 30 minutes also need the committee. A writer drafts a blurb with a level line. The speaker confirms within two days, then the organiser gives a slot. For the day's programme, each talk's notes are summarised at the same time and put together."

## Stages

| source | state | kind |
| --- | --- | --- |
| "A speaker proposes a talk (title, abstract, length)" | `Talk/Propose` | a person's step, re-asked until it has a title |
| "The chair accepts, declines or asks a question" | `Selection/Chair` | a person's choice with text |
| "talks over 30 minutes also need the committee" | `Selection/Length`, `Committee` | a decision from data, a person's approval |
| (engine) one exit for every acceptance | `Selection/Accepted` | pass-through |
| "A writer drafts a blurb with a level line" | `Talk/Blurb` | agent work, checked, bounded |
| "The speaker confirms within two days" | `Talk/Confirm` | a person's step with a deadline (`replyWindowMs`) |
| "the organiser gives a slot" | `Talk/Schedule` | a person's step |
| "For the day's programme" | `Programme/Lineup` | a person's step: the list of talks |
| "each talk's notes are summarised at the same time" | `Programme/Summaries`, child `Notes` (`Summarise`, `Publish`) | per-item children, a join |
| (engine) a timed-out child must fail its parent | `Notes/TimedOut` | code |
| "and put together" | `Programme/Compose` | code |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a title of spaces | `Propose` `unusable` back to `Propose` (loop, unbounded: the speaker may decline) |
| the speaker declines a form | `withdrawn` end (`Propose`, `Confirm`) |
| the chair or committee declines | `decline` end |
| the chair asks a question | `sendBack` to `Propose`, the question as reason (loop) |
| the blurb breaks its format | `revise` back to `Blurb`; `checkFailed` on the third (loop, bounded) |
| the writer fails or runs out of time | `failed`, `timedOut` ends |
| no reply within the window | `expired` end |
| the organiser declines | `cancelled` end (`Schedule`, `Lineup`) |
| a summary fails or times out | `childFailed` end of `Programme` |
| success | `scheduled` (`Talk`), `composed` (`Programme`) |

## Cast

| role | states | sends |
| --- | --- | --- |
| speaker | `Propose`, `Confirm` | `submitted`, `unusable`, `withdrawn`, `confirmed` |
| chair | `Chair` | `accept`, `decline`, `sendBack` |
| committee | `Committee` | `accept`, `decline` |
| writer | `Blurb` | `written`, `revise`, `checkFailed` (its output's check) |
| organiser | `Schedule`, `Lineup`, `Compose` | `scheduled`, `cancelled`, `listed`, `composed` (the handler) |
| summariser | `Summaries`, `Summarise`, `Publish`, `TimedOut` | `summarised`, `published` (the handler), `failed` |
| (check, decision, clock) | `Length`, `Accepted`, `Confirm` | `short`, `long`, `accepted`, `expired` |

## Goals

- `Talk`'s outcome "the talk has a slot": `Schedule`; "blurb.md names its level": `Blurb`; each other end: the row above leading to it.
- `Selection`'s outcome: `Chair`, `Length`, `Committee`, `Accepted`.
- `Programme`'s outcome "programme.md lists every talk with its summary": `Lineup` (the list), `Summaries` and `Notes` (each summary in shared data), `Compose` (the file).
