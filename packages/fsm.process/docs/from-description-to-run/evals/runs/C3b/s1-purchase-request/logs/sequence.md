%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: Request: asks request
  Person-->>PurchaseRequest: answers request
  Note over PurchaseRequest: ManagerApproval
  PurchaseRequest->>Person: ManagerReview: asks managerReview
  Person-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>Person: Revise: asks revise
  Person-->>PurchaseRequest: answers revise
  Note over PurchaseRequest: again: Revise —resubmitted→ ManagerReview
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
