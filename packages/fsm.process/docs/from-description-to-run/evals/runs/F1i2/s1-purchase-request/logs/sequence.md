```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_purchaser as purchaser
  PurchaseRequest->>role_requester: FillRequest: asks fillRequest
  role_requester-->>PurchaseRequest: answers fillRequest
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: EditRequest: asks editRequest
  role_requester-->>PurchaseRequest: answers editRequest
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_purchaser: RecordOrder: asks recordOrder
  role_purchaser-->>PurchaseRequest: answers recordOrder
  Note over PurchaseRequest: again: EditRequest —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ RecordOrder
```
