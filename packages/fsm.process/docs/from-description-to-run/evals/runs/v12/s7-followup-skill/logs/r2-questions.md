┌─ root/OwnerForm/2/answers
▌ 1 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: states:next:AskBriefFiles
  about: AskBriefFiles
  source: "the lane brief from [LANE-BRIEF.md](LANE-BRIEF.md)" … "[REVIEWER-BRIEF.md](REVIEWER-BRIEF.md)"
  question: When a brief file is missing and the human does not provide it, what happens to the issues of the lanes?
  options: go straight to the hand-off: nothing is claimed or started, and the issues are listed as waiting on human for the missing file / go on without the missing brief
  if unanswered: assume go straight to the hand-off: nothing is claimed or started, and the issues are listed as waiting on human for the missing file
answers*: []
