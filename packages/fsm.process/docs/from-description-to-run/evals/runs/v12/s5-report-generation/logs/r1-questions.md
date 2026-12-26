┌─ root/OwnerForm/1/answers
▌ 5 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:change-requests
  about: I35
  source: "The requester approves the report or asks for changes to named sections"
  question: When the requester asks for changes to named sections, do they say what to change, and who receives that text?
  options: A comment for each named section: the writer revises the existing section from it, and the reviewer also checks against it / A comment for each named section, given to the writer only; the reviewer checks against the bullet points and audience as before / Only the section names: each named section is drafted afresh from its bullet points
  if unanswered: assume A comment for each named section: the writer revises the existing section from it, and the reviewer also checks against it
- id: states:last-review:ReviewSection
  about: ReviewSection
  source: "checked by a reviewer (another AI agent) against its bullet points and the audience" … "the reviewer either accepts it or lists what to fix"
  question: After the second round of fixes, does the reviewer check the section once more to say which notes remain?
  options: Yes: the reviewer checks it once more, and the notes of that last check are kept beside the section / No: the section is accepted right after the second fix, and the notes of the second check are kept beside it
  if unanswered: assume Yes: the reviewer checks it once more, and the notes of that last check are kept beside the section
- id: states:condition:ReviewSection
  about: ReviewSection
  source: "checked by a reviewer (another AI agent) against its bullet points and the audience" … "the reviewer either accepts it or lists what to fix"
  question: When a section is redone because the requester asked for changes, does the reviewer also check that those changes were made?
  options: No: the reviewer checks it against its bullet points and the audience only, as step 3 says / Yes: the reviewer also checks it against the changes the requester asked for
  if unanswered: assume No: the reviewer checks it against its bullet points and the audience only, as step 3 says
- id: states:scope:ApproveReport
  about: ApproveReport
  source: "The requester approves the report or asks for changes to named sections" … "approves the report or asks for changes to named sections" … "when the requester cancels at the outline or at the final approval"
  question: At the final approval, may the requester also ask for changes to the introduction or the conclusion, which are not sections of the outline?
  options: No: only sections of the outline can be named; the introduction and the conclusion are written again at each assembly / Yes: the introduction and the conclusion can be named too, and the assistant rewrites them by the changes asked
  if unanswered: assume No: only sections of the outline can be named; the introduction and the conclusion are written again at each assembly
- id: states:bound:ProposeOutline
  about: ProposeOutline
  source: "The assistant proposes an outline" … "the assistant revises it"
  question: When an agent's work misses a required part (for example an outline section without its bullet points), how many attempts may that agent make in all before the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
answers*: []
