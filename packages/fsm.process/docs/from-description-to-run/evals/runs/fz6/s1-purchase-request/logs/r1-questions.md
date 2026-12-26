┌─ root/OwnerForm/1/answers
▌ 2 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I18
  source: "whoever orders"
  question: Who orders an approved request and records the order number? The source only says "whoever orders".
  options: a separate purchaser role / the requester / the manager / the finance team
  if unanswered: assume a separate purchaser role
- id: states:decline-after:Order
  about: I17
  source: "Once approved, the request is ordered"
  question: How does a request end when it has every approval it needs, but whoever orders declines to order it?
  also asked as: gap:decline-after-approval:Order
  options: It ends as rejected, like a refusal by the manager or finance / It has an end of its own, notOrdered: approved but not ordered
  if unanswered: assume It ends as rejected, like a refusal by the manager or finance
answers*: []
