┌─ root/OwnerForm/1/answers
▌ 7 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-reports-no-spec
  about: I36
  source: "the Spec sub-agent will skip and report "no spec available""
  question: When there is no spec, who reports "no spec available": the review coordinator, without starting the Spec sub-agent, or a Spec sub-agent that is started only to report it?
  options: review coordinator, no Spec sub-agent started / Spec sub-agent
  if unanswered: assume review coordinator, no Spec sub-agent started
- id: outside:tracker-access
  about: I14
  source: "The issue tracker should have been provided to you."
  question: How is the issue tracker provided to the run, and how does the run fetch an issue from it?
  options: A tracker doc file whose path is a parameter: the agent follows its workflow with the command-line tool it names, and a missing doc means no tracker was provided / A fixed tracker CLI (for example gh or glab) for the repository's host, with no tracker doc / The caller fetches the issues beforehand and gives them to the run as files
  if unanswered: assume A tracker doc file whose path is a parameter: the agent follows its workflow with the command-line tool it names, and a missing doc means no tracker was provided
- id: states:next:TellSetup
  about: TellSetup
  source: "tell the user to run `/setup-matt-pocock-skills`"
  question: When the issue tracker was not provided, does the review stop after telling the user to run the setup, or go on without the tracker?
  options: Stop: the user runs the setup and starts the review again / Go on: tell the user, and look for the spec without the issue references
  if unanswered: assume Stop: the user runs the setup and starts the review again
- id: states:next:AskSpec
  about: AskSpec
  source: "ask the user where the spec is" … "If they say there isn't one"
  question: What happens when nothing can be read at the place the user names for the spec?
  options: Treat the spec as missing: skip the Spec review and note it in the report / Ask the user again where the spec is
  if unanswered: assume Treat the spec as missing: skip the Spec review and note it in the report
- id: states:bound:Review
  about: Review
  source: "Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes" … "Spawn both sub-agents in parallel" … "aggregate the reports they return"
  question: How many times in all may each sub-agent write its report when it does not meet its brief (for example, it is not under 400 words) before the work ends?
  options: 1 / 3 / 5
  if unanswered: assume 3
- id: gap:conflict:I36+I78+I79
  about: I36, I78, I79
  source: (the source says nothing of it)
  question: Which rule wins: With no spec, step 2 has the Spec sub-agent itself skip and report "no spec available"; step 4 does not start it and notes this in the final report. Step 4 wins, as the more specific on starting the sub-agents: it is not started, and the report's Spec part says "no spec available".?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I6+I21
  about: I6, I21
  source: (the source says nothing of it)
  question: Which rule wins: The description offers a review of work-in-progress changes, but `git diff <fixed-point>...HEAD` leaves out uncommitted changes. The exact command wins, as the more specific: only committed changes are reviewed, and a branch with uncommitted changes only gives an empty diff.?
  if unanswered: assume the more specific rule wins
answers*: []
