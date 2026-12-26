┌─ root/OwnerForm/1/answers
▌ 6 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: outside:tracker-doc
  about: I30
  source: "the workflow in the tracker doc"
  question: Where does the run find the tracker doc, whose presence also shows that the issue tracker was provided?
  options: a path given by a parameter, defaulting to docs/agents/issue-tracker.md in the repository / only the fixed path docs/agents/issue-tracker.md in the repository / the tracker workflow is given to the run as text in its input
  if unanswered: assume a path given by a parameter, defaulting to docs/agents/issue-tracker.md in the repository
- id: states:next:TellSetup
  about: TellSetup
  source: "tell the user to run `/setup-matt-pocock-skills`"
  question: When the issue tracker was not provided, does the review stop after telling the user to run the setup, or does it go on without the tracker?
  options: Stop: end as setupNeeded, and the user starts the review again after the setup / Go on: tell the user, then review without fetching issue references
  if unanswered: assume Stop: end as setupNeeded, and the user starts the review again after the setup
- id: states:decline-after:AskSpec
  about: AskSpec
  source: "ask the user where the spec is" … "If they say there isn't one, the Spec sub-agent will skip and report "no spec available"."
  question: What happens when the user declines the question about the spec, saying neither where it is nor that there isn't one?
  options: End as notReviewed, the reason naming the declined question / Go on as if there were no spec: the Standards review runs and the report notes "no spec available" / End as an end of its own, cancelled
  if unanswered: assume End as notReviewed, the reason naming the declined question
- id: states:next:AskSpec
  about: AskSpec
  source: "ask the user where the spec is" … "If they say there isn't one, the Spec sub-agent will skip and report "no spec available"."
  question: When the user says where the spec is, is that place handed to the Spec sub-agent as given, or is the spec fetched and checked first?
  options: Hand it to the Spec sub-agent as given / Fetch it first, and ask the user again when it cannot be read
  if unanswered: assume Hand it to the Spec sub-agent as given
- id: gap:conflict:I35+I69
  about: I35, I69
  source: (the source says nothing of it)
  question: Which rule wins: Step 2 says the Spec sub-agent itself skips and reports "no spec available"; step 4 says to skip the Spec sub-agent and note it in the final report. Step 4, the more specific on starting the sub-agents, wins: the sub-agent is not started and the final report notes "no spec available".?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I1+I18
  about: I1, I18
  source: (the source says nothing of it)
  question: Which rule wins: The skill is offered for work-in-progress changes, but `git diff <fixed-point>...HEAD` leaves uncommitted changes out. The exact command wins: only committed changes are reviewed, and uncommitted changes alone give an empty diff, which ends notReviewed.?
  if unanswered: assume the more specific rule wins
answers*: []
