┌─ root/OwnerForm/1/answers
▌ 3 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I16
  source: "whoever orders"
  question: Who places the order and records the order number?
  options: a separate orderer (e.g. purchasing), a person / the requester / the finance team
  if unanswered: assume a separate orderer (e.g. purchasing), a person
- id: states:decline-after:Order
  about: Order
  source: "Once approved, the request is ordered" … "whoever orders records the order number."
  question: When a request has all its approvals but the person ordering declines to order it, how does the request end?
  options: rejected, the same end as a refusal by the manager or finance / notOrdered, an end of its own for an approved request that was not ordered
  if unanswered: assume rejected, the same end as a refusal by the manager or finance
- id: states:condition:AnswerQuestion
  about: AnswerQuestion
  source: "who answers the question by editing the request"
  question: May the requester give a sent-back request to the manager again without changing it?
  options: Yes, whatever the requester gives back goes to the manager / No, the request must differ from the one that was sent back
  if unanswered: assume Yes, whatever the requester gives back goes to the manager
answers*: []
