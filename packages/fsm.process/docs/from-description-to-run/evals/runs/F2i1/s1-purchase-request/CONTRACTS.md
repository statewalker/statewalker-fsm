# CONTRACTS: purchase requests

## Level 0 (the root)

`PurchaseRequest`: parameter `financeLimit` (1000); ends `ordered`, `rejected`; outputs `status`, `orderNumber`, `rejectionReason`.

## Level 1 (PurchaseRequest)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `PurchaseRequest/FillIn` | "The requester fills in what they want to buy, why, and how much it costs"; "answers the question by editing the request"; owner answer 1 (withdrawal) | `var:question`, `var:request` | `var:rejectionReason`, `var:request`, `var:status` | `submitted`, `rejected` | requester |
| `PurchaseRequest/ManagerReview` | "The manager approves it, rejects it, or sends it back to the requester with a question"; owner answer 4 (reason) | `var:request` | `var:question`, `var:rejectionReason`, `var:status` | `approved`, `rejected`, `sentBack` | manager |
| `PurchaseRequest/AmountCheck` | "When the amount is above 1000 euros, the finance team must also approve it" | `var:request` (and the parameter `financeLimit`) | – | `aboveLimit`, `withinLimit` | (decision) |
| `PurchaseRequest/FinanceReview` | "Finance can approve or reject; they do not send requests back"; owner answer 4 (reason) | `var:request` | `var:rejectionReason`, `var:status` | `approved`, `rejected` | finance team |
| `PurchaseRequest/Order` | "the request is ordered: whoever orders records the order number"; owner answer 2 (cannot be ordered) | `var:request` | `var:orderNumber`, `var:rejectionReason`, `var:status` | `ordered`, `rejected` | orderer |

Every part is one act, so there is no level 2.

## Change log

The owner's answers (`questions-1.json`) changed the rough contracts before the first freeze; they are not restarts.

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | – | none: every part was refined inside its frozen contract | – | – |

Not covered by the code check: `$K` does not print `var:orderNumber` (one state uses it, so it is local to `Order`), nor `AmountCheck`'s read of the parameter `financeLimit`. Both rows above were compared with the chart by hand.
