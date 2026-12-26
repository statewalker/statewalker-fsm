# RESULT: purchase requests

Process library `processes/PurchaseRequest` (one root, composite `Approval`). No agent states, no children, no outside systems, no waits.

## check.sh

`logs/check/summary.txt`:

```
PASS       blank-then-declined (rejected)
PASS       exactly-1000 (ordered)
PASS       large-ordered (ordered)
PASS       manager-rejects (rejected)
PASS       orderer-declines (rejected)
PASS       requester-withdraws (rejected)
PASS       sendback-twice-finance-rejects (rejected)
PASS       small-ordered (ordered)
```

8/8 PASS, no AMBIGUOUS, no MAPPING.md line. Runs: 2 `validate` by hand (plus 1 inside each check.sh), 2 full `check.sh`, 2 `check.sh --mapping`.

Real agent (5b): none: no agent states. `logs/check/summary-claude*.txt` does not exist for that reason.

## Outside resources

None. Ordering happens outside the run; the orderer reports back through a form (people.md: "a person acting in an outside system and reporting back: a form recording the result, no agent, no fake").

## Ambiguities and decisions

- **"above 1000 euros"**: strictly greater; exactly 1000 needs no finance (path `exactly-1000`).
- **"whoever orders"**: the source names no role; role `orderer` (assumed).
- **The requester** is whoever starts the request ("anyone on the team"); no start parameter.
- **Ends**: the source names two, `ordered` and "rejected". Every non-success route goes to `rejected`, `status` naming the cause:
  - `managerRejected`, `financeRejected`: a reject answer;
  - `declined`: the manager or finance declined the form (an approver declining rejects);
  - `withdrawn`: the requester declined the form (on the first ask or after a send-back); the source's non-success end, though nobody "rejected";
  - `cancelled`: the orderer declined after the approvals; the same end, since the source names no other.
- **Send-back loop** is unbounded (the source sets no limit); the requester can leave it by declining. After a send-back the request goes through the whole `Approval` again, so an edited amount is re-read: finance is asked when the edited amount is above 1000.
- **A send-back without a question** still goes back, reason "Say what to change.".
- **Blank answers**: item or reason of spaces, or an order number of spaces, re-ask the form with a note (schema `minLength` passes spaces).
- **Amount**: a number of at least 0.01 euros.
- **Finance's reject comment** is not kept: nothing in the source reads it.
