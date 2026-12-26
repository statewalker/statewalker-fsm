```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: Submit: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: Review: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: Answer: asks edit
  Person-->>PurchaseRequest: answers edit
  PurchaseRequest->>Person: FinanceReview: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Answer —answered→ Review
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```
