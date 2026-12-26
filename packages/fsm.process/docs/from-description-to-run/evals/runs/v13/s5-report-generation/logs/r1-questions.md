┌─ root/OwnerForm/1/answers
▌ 3 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:change-requests
  about: I30
  source: "The requester approves the report or asks for changes to named sections"
  question: When the requester asks for changes, do they also say what to change, for the writer and reviewer of each named section to work from?
  options: yes: comments for each named section, given to its writer and reviewer / no: only the section names; the section goes through step 3 again as before
  if unanswered: assume yes: comments for each named section, given to its writer and reviewer
- id: states:decline:Brief
  about: Brief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer."
  question: The source names cancelling only at the outline and at the final approval. How does the work end when the requester cancels while giving the brief?
  options: It ends abandoned, as at the outline / It has an end of its own, notBriefed
  if unanswered: assume It ends abandoned, as at the outline
- id: states:condition:Brief
  about: Brief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer."
  question: May the brief be given with no question at all, although the outline has one section per question?
  options: No: one to eight questions / Yes: zero to eight questions, as the source's words allow
  if unanswered: assume No: one to eight questions
answers*: []
