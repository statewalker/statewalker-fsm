%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillRequest: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ReviewRequest: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: AnswerQuestion: asks edit
  Person-->>PurchaseRequest: answers edit
  PurchaseRequest->>Person: ApproveFinance: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: PlaceOrder: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ReviewRequest
  Note over PurchaseRequest: again: ApproveFinance —approved→ PlaceOrder
