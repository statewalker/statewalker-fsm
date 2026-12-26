# MAPPING (example)

The example's source, as its rows quote it: "An assistant drafts a purchase proposal for a request: what to buy, why, the cost, the risks. A reviewer approves it or sends it back with a reason. A purchase over the finance threshold goes to finance; others are ordered directly."

## Stages

| source | state | kind |
| --- | --- | --- |
| "An assistant drafts a purchase proposal … the cost, the risks" | `Proposal/Draft` | agent work, its table checking `## Risks` and the cost; bounded (`rounds`, `stuck`) |
| "A reviewer approves it or sends it back with a reason" | `Proposal/Approve` | a person's approval; `rejected` back to `Draft`, the comment as reason (loop through a person) |
| "over the finance threshold goes to finance; others are ordered directly" | `Proposal/Route` | a decision from data (`amount` against `financeThreshold`) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the proposal lacks its risks or cost | `revise` back to `Draft`; `stuck` after three rounds |
| the request cannot be proposed | `declined` end |
| the reviewer declines the form, or it expires | `withdrawn` end |
| the drafting agent fails | `failed` end |
| success | `finance`, `direct` (distinct ends: the caller's next act differs) |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `Proposal`) | | |
| assistant | `Draft` | `declined` |
| reviewer | `Approve` | `approved`, `rejected`, `withdrawn` |
| (check, decision) | `Draft`, `Route` | `drafted`, `revise`, `stuck` (`Draft`), `finance`, `direct` |

## Goals

- `Proposal`'s outcome "an approved proposal, sent to finance or ordered directly" (`finance`, `direct`): `Draft` (proposal.md, amount), `Approve` (the approval), `Route` (the branch); "the request cannot be proposed" (`declined`), "the proposal never passed its check" (`stuck`), "the drafting failed" (`failed`): `Draft`; "no review" (`withdrawn`): `Approve`.
