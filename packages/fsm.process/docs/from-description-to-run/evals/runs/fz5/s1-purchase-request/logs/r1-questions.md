┌─ root/OwnerForm/1/answers
▌ 2 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I18
  source: "whoever orders"
  question: Who places the order and records the order number? The source says only "whoever orders".
  options: the requester / the manager / the finance team / a separate purchasing person / an ordering system
  if unanswered: assume the requester
- id: states:decline-after:OrderRequest
  about: OrderRequest
  source: "Once approved, the request is ordered" … "records the order number"
  question: How does an approved request end when the person who orders declines to order it?
  also asked as: gap:decline-after-approval:OrderRequest
  options: rejected: the same end as a refusal by the manager or the finance team / notOrdered: an end of its own, for a request that was approved but not ordered
  if unanswered: assume rejected: the same end as a refusal by the manager or the finance team
answers*: []
