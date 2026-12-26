▌ 3 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-orders
  about: I19
  source: "whoever orders"
  question: Who orders an approved request and records the order number?
  options: a separate orderer / requester / manager / finance team
  if unanswered: assume a separate orderer
- id: Q1
  about: I9: the loop between ManagerReview and AnswerQuestion
  source: (the source says nothing of it)
  question: How many times may the manager send a request back, and what happens after the last time? The source gives no limit; 5 rounds are assumed, after which the manager can only approve or reject.
  if unanswered: assume the formalizer's own reading of the source
- id: Q2
  about: I18, I19, I20: the role doing Order
  source: (the source says nothing of it)
  question: Who orders an approved request and records the order number? The source only says "whoever orders"; a separate role, orderer, is assumed.
  if unanswered: assume the formalizer's own reading of the source
answers*: []
