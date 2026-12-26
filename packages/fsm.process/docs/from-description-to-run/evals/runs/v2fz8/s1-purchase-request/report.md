# Report: PurchaseRequest

Verdict: verified

## Measures

- processes: 1
- states: 9
- rules: 21
- promptWords: 0
- paths: 8

## Paths

| Path | End | Result |
|---|---|---|
| decisions-wait.json | rejected | passed |
| order-waits-until-it-can-be-placed.json | ordered | passed |
| ordered-above-1000.json | ordered | passed |
| ordered-up-to-1000.json | ordered | passed |
| rejected-by-finance.json | rejected | passed |
| rejected-by-manager.json | rejected | passed |
| requester-answers-late.json | ordered | passed |
| sent-back-four-times.json | ordered | passed |

## Questions

- q1: A manager can send a request back to the requester with a question. How many times can this happen for one request, and once that number is reached, what happens?
  - Status: answered
  - Answer: No limit
- q2: Which person or team orders an approved request and records the order number?
  - Status: answered
  - Answer: A separate person or team responsible for ordering, not otherwise named
- q3: What happens to an approved request when the order cannot be placed, for example because the item is unavailable or its price has changed?
  - Status: answered
  - Answer: It stays approved and waiting to be ordered until it can be ordered
- q4: When a request has been sent back and the requester never answers, or no longer wants the purchase, how long does the request wait and what happens to it?
  - Status: answered
  - Answer: It waits with no time limit until the requester answers
- q5: Is there a time limit for the manager's decision and for the finance team's decision, and what happens when one runs out?
  - Status: answered
  - Answer: No time limit for either; the request waits until they decide

## Assumptions

- A person who declines a form (requester, manager, finance team or whoever orders) has not decided or answered: the form is asked again and the request keeps waiting, since the source and the owner name no withdrawal and only an explicit reject ends a request.
- An answer with a needed text left blank (what to buy, why, the manager's question on a send-back, the order number) is asked again.
- When a request was sent back, the requester answers by changing at least one of what to buy, why or the amount; a request submitted unchanged is asked again, since the source says the question is answered by editing the request.
- The amount may hold cents, so 1000.50 euros is above 1000 euros and needs the finance team, while exactly 1000 euros does not.

## Untested

`proofResults.unshown` is empty: a path shows each end (`ordered`, `rejected`), the loop (manager's question and requester's answer) and each owner answer (q1 to q5).

The library reached the stage `pathsPassed`. Send-backs used: design 0, writing 1, phases none. Joins made: 1. The recorded fault reads "No path shows: answer q2".

Reading the path files, none of them runs the cases below. The run data records no reason for leaving them out.

- A blank what to buy, why, manager's question or order number being asked again.
- The requester declining the first request form.
- A rejection, by the manager or by finance, after a send-back.
- More than four send-backs of one request. There is no limit, so not every count can be run.

The people's forms were answered by the answers written in the path files, not by real people. The library has no agent steps.

## Failing checks

none

## Notes

The check log in the work folder, `logs/check/summary.txt`, shows all eight paths as PASS. It also holds two lines that are not entries of `proofResults.failures`:

- `MAPPING.md: missing or empty`, followed by a line listing the chart items that `MAPPING.md` lacks.
- A line saying `PurchaseRequest` can end on `rejected`, `ordered`, which the Goals of `MAPPING.md` do not name.

The `mapping.md` of this report maps the source's steps to states and paths. It has no Goals section, and the check was not rerun against it.
