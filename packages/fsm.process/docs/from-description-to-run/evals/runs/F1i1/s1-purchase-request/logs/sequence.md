```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_purchaser as purchaser
  PurchaseRequest->>role_requester: SubmitRequest: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: EditRequest: asks edit
  role_requester-->>PurchaseRequest: answers edit
  PurchaseRequest->>role_finance: FinanceReview: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_purchaser: RecordOrder: asks order
  role_purchaser-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: EditRequest —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ RecordOrder
```
