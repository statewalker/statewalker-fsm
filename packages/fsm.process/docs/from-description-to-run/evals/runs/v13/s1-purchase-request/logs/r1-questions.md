┌─ root/OwnerForm/1/answers
▌ 3 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I18
  source: "whoever orders"
  question: Who orders an approved request and records the order number?
  options: a separate orderer role (for example, purchasing) / the requester / the finance team
  if unanswered: assume a separate orderer role (for example, purchasing)
- id: states:decline-after:Order
  about: Order
  source: "Once approved, the request is ordered" … "records the order number"
  question: When whoever orders declines to order a request that was already approved, how does the request end?
  options: rejected: the same end as a refusal by the manager or the finance team / notOrdered: an end of its own, approved but not ordered
  if unanswered: assume rejected: the same end as a refusal by the manager or the finance team
- id: states:condition:AnswerQuestion
  about: AnswerQuestion
  source: "who answers the question by editing the request"
  question: May the requester send the request back to the manager without having changed anything in it?
  options: Yes: whatever the requester resubmits goes back to the manager, who judges it / No: the request must differ from the one that was sent back
  if unanswered: assume Yes: whatever the requester resubmits goes back to the manager, who judges it
answers*: []
