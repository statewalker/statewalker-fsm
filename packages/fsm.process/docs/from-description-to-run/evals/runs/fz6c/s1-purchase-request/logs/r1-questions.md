┌─ root/OwnerForm/1/answers
▌ 2 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I17
  source: "whoever orders"
  question: Who orders an approved request and records the order number?
  options: the requester / the requester's manager / the finance team / a separate purchasing role
  if unanswered: assume the requester
- id: states:decline-after:Order
  about: Order
  source: "Once approved, the request is ordered" … "whoever orders records the order number"
  question: When whoever orders declines to place the order after every approval was given, how does the request end?
  also asked as: gap:decline-after-approval:Order
  options: rejected: the same end as a refusal by the manager or finance / notOrdered: an end of its own for an approved request that was not ordered
  if unanswered: assume rejected: the same end as a refusal by the manager or finance
answers*: []
