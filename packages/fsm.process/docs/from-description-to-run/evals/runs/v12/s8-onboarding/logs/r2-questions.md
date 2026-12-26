┌─ root/OwnerForm/2/answers
▌ 1 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: states:after-move:DecideStartDate
  about: DecideStartDate
  source: "People Ops escalates to the Head of People" … "either moves the start date (and the process continues with the new date) or cancels the onboarding"
  question: When the Head of People moves the start date because a task was declined, not because it was late, what happens to the declined task?
  options: It is given again to whoever declined it, with the new start date / It is not given again: People Ops settles it with the team and records its confirmation
  if unanswered: assume It is given again to whoever declined it, with the new start date
answers*: []
