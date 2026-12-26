%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillRequest: asks fill
  Person-->>PurchaseRequest: answers fill
  Note over PurchaseRequest: Review
  PurchaseRequest->>Person: ReviewRequest: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: EditRequest: asks edit
  Person-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: EditRequest —resubmitted→ ReviewRequest
  PurchaseRequest->>Person: ApproveFinance: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: OrderRequest: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ApproveFinance —approved→ OrderRequest
