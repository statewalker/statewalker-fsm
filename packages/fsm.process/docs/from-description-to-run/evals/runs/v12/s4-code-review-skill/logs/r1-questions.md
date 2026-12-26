┌─ root/OwnerForm/1/answers
▌ 9 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:tracker-doc
  about: I27
  source: "the tracker doc"
  question: How does the run receive the tracker doc, and what shows that no issue tracker was provided?
  options: a path given at start; empty or absent means no tracker was provided / the agent searches the repository for it; not finding it means no tracker was provided
  if unanswered: assume a path given at start; empty or absent means no tracker was provided
- id: data:standards-spec
  about: I57
  source: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk."
  question: The Standards prompt does not include the spec, yet one baseline smell is judged against it. Should the Standards sub-agent get the spec?
  options: no: it gets only what the prompt list names and judges this smell from the diff and commit list / yes: add the spec path or contents to the Standards prompt when there is a spec
  if unanswered: assume no: it gets only what the prompt list names and judges this smell from the diff and commit list
- id: outside:tracker-doc-location
  about: I27
  source: "the tracker doc"
  question: Where does the run find the tracker doc, whose presence would also show that the issue tracker has been provided?
  options: A file in the reviewed repository, at a path given by a run parameter (default docs/agents/issue-tracker.md) / Text or a file the caller passes to the run / The agent searches the repository's agent instructions and docs for it
  if unanswered: assume A file in the reviewed repository, at a path given by a run parameter (default docs/agents/issue-tracker.md)
- id: states:route:CheckTracker
  about: CheckTracker
  source: "If not, tell the user to run `/setup-matt-pocock-skills`."
  question: When the issue tracker was not provided, does the review stop after telling the user to run the setup, or go on without the tracker?
  options: Stop: the run ends setupNeeded with the message / Go on: tell the user, and look for the spec without the issue references
  if unanswered: assume Stop: the run ends setupNeeded with the message
- id: states:decline-after:AskSpec
  about: AskSpec
  source: "If nothing is found, ask the user where the spec is." … "If they say there isn't one, the Spec sub-agent will skip and report "no spec available"."
  question: What happens when the user declines to answer where the spec is, neither naming a place nor saying there isn't one?
  options: The run ends notReviewed, like a bad ref or an empty diff / The spec counts as missing: the review goes on with the Standards axis alone / The run ends with an end of its own, such as cancelled
  if unanswered: assume The run ends notReviewed, like a bad ref or an empty diff
- id: states:condition:AskSpec
  about: AskSpec
  source: "If nothing is found, ask the user where the spec is." … "If they say there isn't one, the Spec sub-agent will skip and report "no spec available"."
  question: When the user says where the spec is, must something be found at that place before the review goes on?
  options: No: the place is passed to the Spec sub-agent as the user gave it / Yes: when nothing can be read there, the user is asked again
  if unanswered: assume No: the place is passed to the Spec sub-agent as the user gave it
- id: states:bound:StandardsReview
  about: StandardsReview
  source: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk."
  question: How many times in all may a report (the Standards sub-agent's, the Spec sub-agent's or the final one) be written when it keeps failing its check, before the work ends?
  options: 3 / 2 / 5
  if unanswered: assume 3
- id: gap:conflict:I31+I62
  about: I31, I62
  source: (the source says nothing of it)
  question: Which rule wins: With no spec, I31 has the Spec sub-agent skip and report "no spec available"; I62 does not start the Spec sub-agent and notes the missing spec in the final report. I62 wins, as the more specific one about starting the sub-agents: none is started, and Aggregate writes "no spec available" under `## Spec`.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I1+I18
  about: I1, I18
  source: (the source says nothing of it)
  question: Which rule wins: I1 offers the review for work-in-progress changes; I18 compares the merge-base with HEAD, which leaves out uncommitted changes. I18 wins, as the more specific one: only committed changes are reviewed, and a branch with uncommitted changes alone has an empty diff and ends notReviewed.?
  if unanswered: assume the more specific rule wins
answers*: []
