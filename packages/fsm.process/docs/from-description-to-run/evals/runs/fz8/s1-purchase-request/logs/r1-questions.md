┌─ root/OwnerForm/1/answers
▌ 4 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I17
  source: "whoever orders"
  question: Who orders an approved request and records the order number?
  options: a separate purchaser role / the requester / the finance team / the manager
  if unanswered: assume a separate purchaser role
- id: cast:managers-own-request
  about: I5
  source: "Their manager"
  question: Anyone on the team can ask, so who reviews the request when the requester is a manager or has no manager?
  options: the requester's own manager, as for anyone else (everyone has one) / a named deputy or peer manager / the finance team in place of the manager
  if unanswered: assume the requester's own manager, as for anyone else (everyone has one)
- id: states:decline-after:Order
  about: Order
  source: "Once approved, the request is ordered" … "whoever orders records the order number"
  question: When whoever orders declines to order a request that was already approved, how does the request end?
  options: rejected: the same end as a refusal by the manager or finance / notOrdered: an end of its own, for a request approved but not ordered
  if unanswered: assume rejected: the same end as a refusal by the manager or finance
- id: gap:decline-after-approval:Order
  about: Order
  source: "Once approved, the request is ordered" … "whoever orders records the order number"
  question: A decline at "Order the approved request and record the order number." ends the work as rejected, the end of ManagerReview's refusal, though ManagerReview and every step after it let the work through. Is that rejected, or another end (the work stopped after its approvals)?
  options: rejected / another end: stopped after approval
  if unanswered: assume an end of its own for work stopped after its approvals
answers*: []
