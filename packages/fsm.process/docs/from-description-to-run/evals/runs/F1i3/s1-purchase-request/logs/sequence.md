```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_purchasing_team as purchasing team
  PurchaseRequest->>role_requester: FillRequest: asks fillRequest
  role_requester-->>PurchaseRequest: answers fillRequest
  PurchaseRequest->>role_manager: ReviewRequest: asks reviewRequest
  role_manager-->>PurchaseRequest: answers reviewRequest
  PurchaseRequest->>role_requester: AnswerQuestion: asks answerQuestion
  role_requester-->>PurchaseRequest: answers answerQuestion
  PurchaseRequest->>role_finance_team: FinanceApproval: asks financeApproval
  role_finance_team-->>PurchaseRequest: answers financeApproval
  PurchaseRequest->>role_purchasing_team: PlaceOrder: asks placeOrder
  role_purchasing_team-->>PurchaseRequest: answers placeOrder
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ReviewRequest
  Note over PurchaseRequest: again: FinanceApproval —approved→ PlaceOrder
```
