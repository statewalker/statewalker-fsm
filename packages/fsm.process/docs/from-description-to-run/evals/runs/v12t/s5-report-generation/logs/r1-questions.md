┌─ root/OwnerForm/1/answers
▌ 5 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:section-changes
  about: I32
  source: "changes to named sections"
  question: When a named section goes through step 3 again, what does its writer start from?
  options: the current section text and the requester's changes, which the reviewer also sees / the outline bullet points and the requester's changes, drafting anew / the outline bullet points only; the requester just names the sections
  if unanswered: assume the current section text and the requester's changes, which the reviewer also sees
- id: states:decline:GiveBrief
  about: GiveBrief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer." … "the subject, the audience, and up to eight questions the report must answer" … "up to eight questions"
  question: The source lets the requester cancel at the outline and at the final approval only. How does the work end when they decline to give the brief?
  options: abandoned, as for the other cancellations / an end of its own, notStarted
  if unanswered: assume abandoned, as for the other cancellations
- id: states:condition:GiveBrief
  about: GiveBrief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer." … "the subject, the audience, and up to eight questions the report must answer" … "up to eight questions"
  question: The outline has one section per question. May the requester give a brief with no question at all?
  options: yes, any number up to eight, none included / no, at least one question is needed
  if unanswered: assume no, at least one question is needed
- id: states:bound:WriteOutline
  about: WriteOutline
  source: "The assistant proposes an outline" … "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" … "the assistant revises it"
  question: How many tries does an AI agent get when what it wrote (the outline, a section, a review, the introduction and conclusion) fails the automatic check of its form, before the work stops as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: states:condition:ReviewSection
  about: ReviewSection
  source: "then checked by a reviewer (another AI agent) against its bullet points and the audience" … "the reviewer either accepts it or lists what to fix" … "lists what to fix" … "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." … "the reviewer's remaining notes"
  question: After the second round of fixes, does the reviewer check the section once more, so that the remaining notes are what is still wrong?
  options: yes, a last review gives the remaining notes / no, the notes of the second review are kept as they are
  if unanswered: assume yes, a last review gives the remaining notes
answers*: []
