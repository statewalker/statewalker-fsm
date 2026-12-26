┌─ root/OwnerForm/1/answers
▌ 5 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:section-changes
  about: I31
  source: "The requester approves the report or asks for changes to named sections"
  question: When the requester asks for changes, what reaches the writer and reviewer of each named section?
  options: the requester's comment for each named section, with that section's current text to revise / the requester's comment for each named section, and the section is drafted anew / only the section names, and the section is drafted anew
  if unanswered: assume the requester's comment for each named section, with that section's current text to revise
- id: states:condition:Brief
  about: Brief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer." … "the subject, the audience, and up to eight questions the report must answer" … "up to eight questions"
  question: May the requester give a brief with no question at all? The outline has one section per question, so such a report would have no section.
  options: At least one question is needed / A brief with no question is accepted
  if unanswered: assume At least one question is needed
- id: states:decline:Brief
  about: Brief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer." … "the subject, the audience, and up to eight questions the report must answer" … "up to eight questions"
  question: How does the work end when the requester gives up at the brief, before any outline exists?
  options: It ends abandoned, as at the outline / It has an end of its own, notStarted
  if unanswered: assume It ends abandoned, as at the outline
- id: states:bound:Outline
  about: Outline
  source: "The assistant proposes an outline" … "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" … "the assistant revises it"
  question: When the assistant's outline or assembled report lacks a part the description asks for, how many tries may the assistant have before the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: states:bound:ReviewSection
  about: ReviewSection
  source: "then checked by a reviewer (another AI agent) against its bullet points and the audience" … "the reviewer either accepts it or lists what to fix" … "lists what to fix" … "After two rounds of fixes the section is accepted as it is" … "with the reviewer's remaining notes kept beside it"
  question: After the second round of fixes, does the reviewer check the section once more, so that the remaining notes are about its final text?
  options: Yes: one last check, whose notes are kept beside the section / No: it is accepted without another check, and the notes of the previous check are kept
  if unanswered: assume Yes: one last check, whose notes are kept beside the section
answers*: []
