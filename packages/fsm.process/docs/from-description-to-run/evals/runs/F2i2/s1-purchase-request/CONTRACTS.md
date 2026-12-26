# Contracts

Root `PurchaseRequest`: parameter `financeThreshold` (default 1000); ends `ordered`, `rejected`; outputs `status`, `orderNumber`.

## Level 1 (PurchaseRequest)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `PurchaseRequest/FillIn` | "The requester fills in what they want to buy, why, and how much it costs (in euros)"; "answers the question by editing the request" | `var:question` | `var:item`, `var:purpose`, `var:amount`, `var:status` | `submitted`, `rejected` | requester |
| `PurchaseRequest/ManagerReview` | "The manager approves it, rejects it, or sends it back to the requester with a question" | `var:item`, `var:purpose`, `var:amount` | `var:question`, `var:status` | `approved`, `sendBack`, `rejected` | manager |
| `PurchaseRequest/AmountCheck` | "When the amount is above 1000 euros" | `var:amount`, parameter `financeThreshold` | – | `large`, `small` | – |
| `PurchaseRequest/FinanceReview` | "Finance can approve or reject; they do not send requests back" | `var:item`, `var:purpose`, `var:amount` | `var:status` | `approved`, `rejected` | finance |
| `PurchaseRequest/Order` | "whoever orders records the order number" | `var:item`, `var:purpose`, `var:amount` | `var:orderNumber`, `var:status` | `ordered`, `rejected` | orderer |

## Owner's answers

| question | answer | effect |
| --- | --- | --- |
| the requester gives the request up (`questions-1.md`, 1) | it ends as rejected, no "withdrawn" end | none: `FillIn` keeps `rejected` |
| an approved request cannot be ordered (`questions-1.md`, 2) | it ends as rejected, no "cancelled" end | none: `Order` keeps `rejected` |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
