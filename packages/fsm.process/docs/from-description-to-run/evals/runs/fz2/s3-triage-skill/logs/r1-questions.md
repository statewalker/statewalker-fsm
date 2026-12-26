┌─ root/OwnerForm/1/answers
▌ 18 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-answers-grilling
  about: I95
  source: "grill it into shape a round of questions at a time"
  question: Who answers the rounds of grilling questions: the maintainer in the session, or the reporter on the issue tracker?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: cast:who-writes-override-brief
  about: I128
  source: "ask whether they want to write an agent brief"
  question: When the maintainer moves an issue to ready-for-agent without grilling and wants an agent brief, who writes it: the triage agent or the maintainer?
  also asked as: data:override-brief-content, states-brief-writer, gap:conflict:I99+I128
  options: triage agent / maintainer
  if unanswered: assume triage agent
- id: data:adr-location
  about: I70
  source: "ADRs"
  question: Where do the project's ADRs live: a fixed folder (which one?), or a path given at the start of the run?
  if unanswered: assume the formalizer's own reading of the source
- id: outside-tracker-access
  about: I2
  source: "the project issue tracker"
  question: Which issue tracker does the run work on, and with which command-line tool does an agent reach it?
  options: GitHub, with gh / GitLab, with glab / any tracker: the tracker config names the tool and the commands
  if unanswered: assume GitHub, with gh
- id: outside-config-location
  about: I4
  source: "the issue-tracker config"
  question: Where are the issue-tracker config and the role-to-label mapping kept, and in what form?
  options: files in the project's repository, at a path you give / files passed to the run as start parameters
  if unanswered: assume files in the project's repository, at a path you give
- id: outside-reference-docs
  about: I10
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: Can you supply AGENT-BRIEF.md and OUT-OF-SCOPE.md, so their rules become part of the process?
  options: yes, the files are supplied / no: the run reads them from a path given as a parameter / no: use a simple format written from what this source says
  if unanswered: assume yes, the files are supplied
- id: outside-grilling-skills
  about: I93
  source: ""grilling""
  question: Are the "grilling" and "domain-modeling" skills installed where the run's agents work, or should the process do the grilling with its own instructions?
  options: installed: the agent calls them / the process carries its own instructions for both
  if unanswered: assume installed: the agent calls them
- id: outside-repository-writes
  about: I13
  source: "the `.out-of-scope/` knowledge base"
  question: When the run changes .out-of-scope/, GLOSSARY.md or the ADRs, does it leave the change in the working tree, commit it, or commit and push it?
  options: commit and push to the default branch / commit on a branch and open a pull request / commit locally, the maintainer pushes / leave the change uncommitted in the working tree
  if unanswered: assume commit and push to the default branch
- id: outside-issue-creation
  about: I8
  source: "Every comment or issue posted to the issue tracker during triage must start with this disclaimer"
  question: Does triage ever create a new issue in the tracker, and if so, at which step?
  options: no, it only comments, labels and closes / yes, at a step you name
  if unanswered: assume no, it only comments, labels and closes
- id: states-unknown-request
  about: I48
  source: "Interpret the request and act"
  question: What should happen when the maintainer's request fits none of the four examples (show what needs attention, look at an item, move an item, list what is ready for agents)?
  options: Take the closest of the four routes / Ask the maintainer to rephrase / Stop and say what triage can do
  if unanswered: assume Take the closest of the four routes
- id: states-verify-enhancement
  about: I84
  source: "For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims"
  question: How is the claim of an enhancement issue with no attached code verified? The source only says how for a bug and for a PR.
  options: No verification: go on to the grilling check / Confirm in the codebase that the behavior is really missing
  if unanswered: assume No verification: go on to the grilling check
- id: states-claim-not-confirmed
  about: I89
  source: "confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)"
  question: What happens when verification fails or finds insufficient detail, after the maintainer has already given a direction?
  options: Show the result and ask the maintainer for the direction again / Insufficient detail goes to needs-info by itself; a failure is asked / Keep the original direction
  if unanswered: assume Show the result and ask the maintainer for the direction again
- id: states-final-outcome
  about: I98
  source: "Apply the outcome:"
  question: Who settles the final outcome once verification and grilling are done?
  options: The maintainer's direction stands unless they change it during verification or grilling / The agent recommends again and the maintainer confirms before anything is posted
  if unanswered: assume The maintainer's direction stands unless they change it during verification or grilling
- id: states-unusual-transition
  about: I43
  source: "transitions that look unusual"
  question: Which transitions count as unusual and must be asked about?
  also asked as: gap:conflict:I123+I43+I44
  options: Any move the source does not list, except from an unlabeled item / Any move the source does not list, including an unlabeled item skipping needs-triage / The agent judges case by case
  if unanswered: assume Any move the source does not list, except from an unlabeled item
- id: states-confirm-override
  about: I124
  source: "Confirm what you're about to do (role changes, comment, close)"
  question: In a quick override, does the agent wait for the maintainer's yes before acting, or only announce what it will do?
  also asked as: gap:conflict:I123+I124
  options: Wait for a yes / Announce and act at once
  if unanswered: assume Wait for a yes
- id: states-no-reply
  about: I19
  source: "waiting on reporter for more information"
  question: What happens to a needs-info item when the reporter never replies?
  options: It stays in needs-info until the maintainer overrides / It is closed as wontfix after a deadline / The maintainer is reminded after a deadline
  if unanswered: assume It stays in needs-info until the maintainer overrides
- id: gap:conflict:I75+I78+I81
  about: I75, I78, I81
  source: (the source says nothing of it)
  question: Which rule wins: An implementation that is found sends the item straight to wontfix in step 5, yet step 2 recommends to the maintainer, including whether it is already implemented, and waits. Step 2 names this very case, so it wins: the maintainer still directs, and only verification and grilling are skipped.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I41+I55
  about: I41, I55
  source: (the source says nothing of it)
  question: Which rule wins: needs-info returns to needs-triage once the reporter replies, yet the attention list looks for needs-info items the reporter has already replied to. The list is the more specific: the reply makes the item due for re-evaluation, and its label changes when it is next triaged.?
  if unanswered: assume the more specific rule wins
answers*: []
