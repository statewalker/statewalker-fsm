┌─ root/OwnerForm/1/answers
▌ 1 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: states:condition:GiveBrief
  about: I4,I6,I10
  source: (the source says nothing of it)
  question: The brief holds "up to eight questions", and the outline has one section per question. May a brief be given with no question at all, which leaves the report without sections?
  options: Up to eight questions, none included / At least one question, at most eight
  if unanswered: assume Up to eight questions, none included
answers*: []
