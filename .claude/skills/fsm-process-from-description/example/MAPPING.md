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
| the speaker declines a form | the source's `decline` end, `status` `withdrawn` (`Propose`, `Confirm`: after the acceptance too); path `retitle-withdrawn`, its `vars` |
| the chair or committee declines | `decline` end, `status` `declined`; path `chair-declines`, its `route` |
| the chair asks a question | `sendBack` to `Propose`, the question as reason (loop) |
| the blurb breaks its format | `revise` back to `Blurb`; `checkFailed` on the third (loop, bounded) |
| the writer fails or runs out of time | `failed`, `timedOut` ends |
| no reply within the window | `expired` end |
| the organiser declines | `Schedule`: `decline` end, `status` `cancelled`; `Lineup`: `cancelled` end (`Programme`'s source names no other end) |
| a summary fails or times out | `childFailed` end of `Programme` |
| success | `scheduled` (`Talk`), `composed` (`Programme`) |

## Cast

| role | states | sends |
| --- | --- | --- |
| speaker (starts the run: `Talk`) | `Propose`, `Confirm` | `submitted`, `unusable`, `decline`, `confirmed` |
| chair | `Chair` | `accept`, `decline`, `sendBack` |
| committee | `Committee` | `accept`, `decline` |
| writer | `Blurb` | `written` |
| organiser (starts the run: `Programme`) | `Schedule`, `Lineup`, `Compose` | `scheduled`, `decline`, `cancelled`, `listed` |
| summariser | `Summaries`, `Summarise`, `Publish`, `TimedOut` | `summarised` (`Summarise`), `failed` (engine) |
| (check, decision, clock) | `Length`, `Accepted`, `Blurb`, `Confirm` | `short`, `long`, `accepted`, `revise`, `checkFailed`, `expired` |
| (handler, join) | `Compose`, `Publish`, `Summaries` | `composed`, `published`, `summarised` (`Summaries`) |

## Goals

- `Talk`'s outcome "the talk has a slot" (`scheduled`): `Schedule`; "blurb.md names its level": `Blurb`; "declined, status naming who" (`decline`): the rows above; "did not confirm in time" (`expired`): `Confirm`; "the blurb failed" (`checkFailed`, `failed`, `timedOut`): `Blurb`.
- `Selection`'s outcome: `Chair`, `Length`, `Committee`, `Accepted`.
- `Programme`'s outcome "programme.md lists every talk with its summary" (`composed`): `Lineup` (the list), `Summaries` and `Notes` (each summary in shared data), `Compose` (the file); "a talk's summary failed" (`childFailed`): `Summaries`; "the organiser cancelled" (`cancelled`): `Lineup`.
