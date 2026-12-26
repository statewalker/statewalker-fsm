| Step | States | Paths |
|---|---|---|
| The requester fills in what they want to buy, why, and how much it costs (in euros). | FillIn | paths/ordered.json, paths/finance-rejects.json, paths/questions-repeated.json |
| Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question. | ManagerReview, ManagerReview/Review | paths/ordered.json, paths/finance-rejects.json (approve); paths/questions-repeated.json (send back, approve); manager rejects: none |
| A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager. | ManagerReview/AnswerQuestion, ManagerReview/Review | paths/questions-repeated.json |
| When the amount is above 1000 euros, the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back. | FinanceReview | paths/finance-rejects.json (reject); paths/questions-repeated.json (approve, 1000.5 euros); paths/ordered.json (1000 euros, no finance review) |
| Once approved, the request is ordered: whoever orders records the order number. | PlaceOrder | paths/ordered.json, paths/questions-repeated.json |
