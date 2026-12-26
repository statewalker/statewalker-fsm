┌─ root/OwnerForm/1/answers
▌ 5 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:change-comments
  about: I34
  source: "The requester approves the report or asks for changes to named sections"
  question: When the requester asks for changes, do they only name the sections, or also say what to change in each?
  options: name the sections and give a comment for each, which its writer and reviewer receive / only name the sections, which are written again from the outline
  if unanswered: assume name the sections and give a comment for each, which its writer and reviewer receive
- id: states:bound:ProposeOutline
  about: ProposeOutline
  source: "The assistant proposes an outline" … "a title and one section per question" … "each section with a heading and two or three bullet points of what it will say" … "the assistant revises it"
  question: How many times may the assistant write the outline when it does not have this form, before the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: states:bound:AssembleReport
  about: AssembleReport
  source: "the sections are joined in outline order under the title" … "in outline order under the title" … "with an introduction and a conclusion written by the assistant" … "Remaining reviewer notes are listed in an appendix." … "an appendix"
  question: How many times may the assistant assemble the report when a part is missing or out of order, before the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: states:condition:GiveBrief
  about: GiveBrief
  source: "asks for a technical report on a subject" … "The requester gives the subject, the audience, and up to eight questions the report must answer." … "the subject, the audience, and up to eight questions the report must answer" … "up to eight questions"
  question: May the requester give a brief with no question, which leaves the outline without any section?
  options: Yes, any number up to eight, none included / No, at least one question
  if unanswered: assume No, at least one question
- id: states:condition:ReviewSection
  about: ReviewSection
  source: "a reviewer (another AI agent)" … "then checked by a reviewer (another AI agent) against its bullet points and the audience" … "the reviewer either accepts it or lists what to fix" … "lists what to fix"
  question: When a section is written again because the requester asked for changes, what does the reviewer check it against?
  options: Its bullet points and the audience only / Its bullet points, the audience and the changes the requester asked for
  if unanswered: assume Its bullet points and the audience only
answers*: []
