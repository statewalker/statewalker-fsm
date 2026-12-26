%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillRequest: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ReviewRequest: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: ReviewFinance: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: OrderRequest: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ReviewRequest —sentBack→ FillRequest
  Note over PurchaseRequest: again: ReviewFinance —approved→ OrderRequest
