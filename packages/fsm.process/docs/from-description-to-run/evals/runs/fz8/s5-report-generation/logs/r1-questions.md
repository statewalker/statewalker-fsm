┌─ root/OwnerForm/1/answers
▌ 5 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:change-request-content
  about: I30
  source: "The requester approves the report or asks for changes to named sections"
  question: When the requester asks for changes, do they give only the section names, or also say what to change in each one?
  options: the section names and a comment on what to change in each / only the section names
  if unanswered: assume the section names and a comment on what to change in each
- id: states:condition:ReviewSection
  about: ReviewSection
  source: "a reviewer (another AI agent)" … "checked by a reviewer (another AI agent) against its bullet points and the audience" … "the reviewer either accepts it or lists what to fix" … "lists what to fix" … "After two rounds of fixes the section is accepted as it is" … "with the reviewer's remaining notes kept beside it"
  question: After the second round of fixes, does the reviewer check the section once more to say which notes remain, or is it accepted without another check, keeping the notes of the last review?
  options: The reviewer checks it once more; what they still list is kept as the remaining notes / No further check; the notes of the last review are kept as the remaining notes
  if unanswered: assume The reviewer checks it once more; what they still list is kept as the remaining notes
- id: states:bound:ProposeOutline
  about: ProposeOutline
  source: "The assistant proposes an outline" … "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" … "the assistant revises it"
  question: How many times in all may an AI agent try a step (the outline, a section, a review, the introduction and conclusion) when its result fails the automatic check of its form, before the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: gap:conflict:I21+I24
  about: I21, I24
  source: (the source says nothing of it)
  question: Which rule wins: When the reviewer still lists fixes after two rounds of fixes, I21 sends the section back to the writer and I24 accepts it as it is; I24 is the more specific and wins.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I14+I36
  about: I14, I36
  source: (the source says nothing of it)
  question: Which rule wins: I14 revises the outline until it is approved, I36 lets the requester cancel at the outline; I36 is the more specific and wins, so the loop ends on approval or on a cancel.?
  if unanswered: assume the more specific rule wins
answers*: []
