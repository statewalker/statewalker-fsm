┌─ root/OwnerForm/2/answers
▌ 1 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: states:unjoined:JoinPhases
  about: JoinPhases
  source: "join them into one chart and check that every event that leaves a phase is handled by its parent"
  question: What is delivered when the joins are used up and an event that leaves a phase is still not handled, since the library is only written after the join?
  options: The report and the design as far as it was joined; no library is written / The library is written from the last join and delivered without being proven
  if unanswered: assume The report and the design as far as it was joined; no library is written
answers*: []
