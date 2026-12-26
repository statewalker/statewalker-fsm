┌─ root/OwnerForm/1/answers
▌ 1 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-assembles
  about: I29
  source: "the sections are joined in outline order under the title"
  question: Who joins the sections under the title and lists the remaining reviewer notes in the appendix: the assistant, which writes the introduction and conclusion, or an automatic assembly service?
  options: assistant / assembler (automatic service)
  if unanswered: assume assistant
answers*: []
