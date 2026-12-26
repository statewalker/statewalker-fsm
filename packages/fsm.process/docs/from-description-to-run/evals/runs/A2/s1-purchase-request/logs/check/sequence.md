```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillRequest: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: PlaceOrder: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ FillRequest
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```
