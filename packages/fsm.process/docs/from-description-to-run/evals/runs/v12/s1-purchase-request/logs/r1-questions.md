┌─ root/OwnerForm/1/answers
▌ 2 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I18
  source: "whoever orders"
  question: Who orders an approved request and records the order number?
  options: a separate orderer (purchasing / office staff) / the requester / the manager / the finance team
  if unanswered: assume a separate orderer (purchasing / office staff)
- id: states:decline-after:Order
  about: Order
  source: "Once approved, the request is ordered" … "records the order number"
  question: When whoever orders declines to order a request that was already approved, how does the request end?
  options: rejected: the same end as a refusal by the manager or finance / notOrdered: an end of its own, for a request approved but not ordered
  if unanswered: assume notOrdered: an end of its own, for a request approved but not ordered
answers*: []
