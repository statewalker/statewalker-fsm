▌ 4 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: Q8
  about: I39, I123: when needs-triage is applied to an unlabeled item
  source: (the source says nothing of it)
  question: When an unlabeled issue or PR is triaged, is needs-triage applied on the tracker as soon as triage starts, or only the final state once the maintainer has directed it?
  if unanswered: assume the formalizer's own reading of the source
- id: Q9
  about: I111, I127: the closing comment of an override to wontfix without a reason
  source: (the source says nothing of it)
  question: When the maintainer overrides an item to wontfix without saying why, which closing comment applies?
  if unanswered: assume the formalizer's own reading of the source
- id: Q10
  about: I30, I127: the category role of an overridden item that has none
  source: (the source says nothing of it)
  question: When an override moves an item that has no category role, does triage also set bug or enhancement?
  if unanswered: assume the formalizer's own reading of the source
- id: Q11
  about: I48, I49: a request that fits none of the four routes
  source: (the source says nothing of it)
  question: What happens to a request that is none of the four examples (attention list, a specific item, a state override, the ready-for-agent list)?
  if unanswered: assume the formalizer's own reading of the source
answers*: []
