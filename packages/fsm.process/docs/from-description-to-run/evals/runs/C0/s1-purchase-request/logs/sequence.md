%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: SubmitRequest: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ManagerReview: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: ReviseRequest: asks revision
  Person-->>PurchaseRequest: answers revision
  PurchaseRequest->>Person: FinanceReview: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: PlaceOrder: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ReviseRequest —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
