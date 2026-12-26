▌ 1 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume 
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: gap:idle-role:finance
  about: finance
  source: "the finance team" … "the finance team must also approve it"
  question: What does finance do in the run? No state names this role.
  if unanswered: assume the role takes no part in the run: drop it
answers*: []
