┌─ root/OwnerForm/1/answers
▌ 2 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I18
  source: "whoever orders"
  question: Who orders an approved request and records the order number? The source only says "whoever orders".
  options: the requester / the requester's manager / the finance team / a separate purchasing person / a system that orders on its own
  if unanswered: assume the requester
- id: states:decline-after:OrderRequest
  about: I17,I22
  source: (the source says nothing of it)
  question: The request has every approval it needs, but whoever orders declines to order it. How does the request end?
  also asked as: gap:decline-after-approval:OrderRequest
  options: rejected: the same end as a refusal by the manager or finance / notOrdered: an end of its own, for a request approved but not ordered
  if unanswered: assume rejected: the same end as a refusal by the manager or finance
answers*: []
